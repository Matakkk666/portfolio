// Coordinates are in millimetres. Directions and interface normals are unit vectors.
export const degrees = radians => radians * 180 / Math.PI;
export const radians = angle => angle * Math.PI / 180;

const add = (a,b) => [a[0]+b[0],a[1]+b[1]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
const mul = (a,scale) => [a[0]*scale,a[1]*scale];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
const unit = v => mul(v,1/Math.hypot(...v));
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

export const wavelengths = [
  {nm:450,color:'#8ab1ff',name:'Синий'},
  {nm:530,color:'#89ffb4',name:'Зелёный'},
  {nm:650,color:'#ff977f',name:'Красный'}
];

// Sellmeier coefficients for N-BK7 optical glass and fused silica.
const glasses = {
  bk7: [[1.03961212,.231792344,1.01046945],[.00600069867,.0200179144,103.560653]],
  silica: [[.6961663,.4079426,.8974794],[.00467914825849,.01351206307396,97.934002537921]]
};
export function refractiveIndex(material,nm) {
  const [b,c] = glasses[material];
  const square = (nm / 1000)**2;
  return Math.sqrt(1+b.reduce((sum,coefficient,i)=>sum+coefficient*square/(square-c[i]),0));
}

const R=112;
const C=87;
const aperture=Math.sqrt(R*R-C*C);
const prism = [[0,-78],[68,63],[-68,63]];
const lensCentres = [[C,0],[-C,0]];
export function outline(geometry) {
  if (geometry==='prism') return prism;
  const points=[];
  for (const side of [-1,1]) {
    for (let i=0;i<=48;i++) {
      const y=(i/48*2-1)*aperture*side;
      points.push([side*(Math.sqrt(R*R-y*y)-C),y]);
    }
  }
  return points;
}

function lensHits(origin,direction) {
  return lensCentres.flatMap((centre,index) => {
    const offset=sub(origin,centre);
    const projection=dot(offset,direction);
    const discriminant=projection**2-dot(offset,offset)+R*R;
    if (discriminant<0) return [];
    const root=Math.sqrt(discriminant);
    return [-projection-root,-projection+root].flatMap(distance=>{
      if (distance<=1e-4) return [];
      const point=add(origin,mul(direction,distance));
      const other=sub(point,lensCentres[1-index]);
      if (dot(other,other)>R*R+.001) return [];
      return [{distance,point,normal:unit(sub(point,centre))}];
    });
  });
}

function prismHits(origin,direction) {
  return prism.flatMap((a,index)=>{
    const edge=sub(prism[(index+1)%prism.length],a);
    const denominator=cross(direction,edge);
    if (Math.abs(denominator)<1e-8) return [];
    const delta=sub(a,origin);
    const distance=cross(delta,edge)/denominator;
    const fraction=cross(delta,direction)/denominator;
    if (distance<=1e-4 || fraction<0 || fraction>1) return [];
    return [{distance,point:add(origin,mul(direction,distance)),normal:unit([edge[1],-edge[0]])}];
  });
}

// Snell's law in vector form. A negative radicand means total internal reflection.
function refract(direction,normal,from,to) {
  const ratio=from/to;
  const inward=dot(direction,normal)>0 ? mul(normal,-1) : normal;
  const cos=-dot(direction,inward);
  const k=1-ratio**2*(1-cos**2);
  if (k<0) return {direction:unit(add(direction,mul(inward,2*cos))),reflection:true};
  return {direction:unit(add(mul(direction,ratio),mul(inward,ratio*cos-Math.sqrt(k)))),reflection:false};
}

export function trace(geometry,material,nm,angle,height) {
  const n=refractiveIndex(material,nm);
  const hits=geometry==='prism' ? prismHits : lensHits;
  const tilt=radians(angle);
  let direction=[Math.cos(tilt),Math.sin(tilt)];
  let point=[-220,height-220*Math.tan(tilt)];
  let inside=false;
  const segments=[];
  const interfaces=[];
  for (let reflection=0;reflection<8;reflection++) {
    const nearest=hits(point,direction).sort((a,b)=>a.distance-b.distance)[0];
    if (!nearest) break;
    segments.push({a:point,b:nearest.point,inside,direction});
    const result=refract(direction,nearest.normal,inside?n:1,inside?1:n);
    const incidence=degrees(Math.acos(clamp(Math.abs(dot(direction,nearest.normal)),0,1)));
    const emergence=degrees(Math.acos(clamp(Math.abs(dot(result.direction,nearest.normal)),0,1)));
    interfaces.push({...nearest,incidence,emergence,reflection:result.reflection});
    if (!result.reflection) inside=!inside;
    direction=result.direction;
    point=add(nearest.point,mul(direction,.001));
    if (!inside) break;
  }
  const output={a:point,b:add(point,mul(direction,700)),inside,direction};
  segments.push(output);
  return {segments,interfaces,output,emerged:interfaces.length>0&&!inside,n};
}

export function focus(geometry,material,angle,height) {
  if (geometry!=='lens' || Math.abs(angle)>.1 || Math.abs(height)>.1) return null;
  const ray=trace(geometry,material,530,0,10).output;
  if (Math.abs(ray.direction[1])<1e-8) return null;
  const distance=-ray.a[1]/ray.direction[1];
  return distance>0 ? add(ray.a,mul(ray.direction,distance)) : null;
}
