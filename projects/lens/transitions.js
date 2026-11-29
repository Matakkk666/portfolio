const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = t => Math.min(1, Math.max(0, t));
const smooth = t => { const u = clamp(t); return u*u*(3-2*u); };
const mix = (a,b,t) => a+(b-a)*t;
const spectrum = ['#81c9ff','#8a93ff','#c4a1ff','#ffb1da','#ffbd91','#e9e7a7'];

// Surface meshes are made from rings so their profile can change continuously.
const sides = 24;
const rings = Array.from({length:sides},(_,i)=>i*2*Math.PI/sides);
const profile = [0.06,.28,.54,.79,1,1,.79,.54,.28,.06];
const depth = [-.29,-.27,-.23,-.15,-.04,.04,.15,.23,.27,.29];
function mesh(morph,separation) {
  const vertices = [];
  for (let slice=0;slice<profile.length;slice++) {
    for (const angle of rings) {
      const sector = ((angle+Math.PI/3)%(2*Math.PI/3))-Math.PI/3;
      const triangle = .57/Math.cos(sector);
      const radius = mix(profile[slice],triangle,morph);
      const gap = (slice<5?-1:1)*separation;
      vertices.push([Math.cos(angle)*radius,Math.sin(angle)*radius,mix(depth[slice],(slice<5?-.43:.43),morph)+gap]);
    }
  }
  return vertices;
}

function rotate([x,y,z], pitch,yaw,roll) {
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch), cr=Math.cos(roll), sr=Math.sin(roll);
  const turnedX=x*cy+z*sy, turnedZ=z*cy-x*sy;
  const turnedY=y*cp-turnedZ*sp;
  return [turnedX*cr-turnedY*sr,turnedX*sr+turnedY*cr,y*sp+turnedZ*cp];
}

function edges(ctx,points,closed=false) {
  ctx.beginPath();
  ctx.moveTo(points[0][0],points[0][1]);
  for (const [x,y] of points.slice(1)) ctx.lineTo(x,y);
  if (closed) ctx.closePath();
}

function glass(ctx,config) {
  const {morph,spread,pitch,yaw,roll,size,x,y,opacity,tint} = config;
  const vertices=mesh(morph,spread).map(point=>rotate(point,pitch,yaw,roll)).map(([a,b,z])=>{
    const k=size*3.7/(3.7-z);
    return [x+a*k,y+b*k,z];
  });
  const faces=[];
  for (let level=0;level<profile.length-1;level++) {
    if (level===4 && spread>.06) continue;
    for (let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      const face=[vertices[level*sides+i],vertices[level*sides+j],vertices[(level+1)*sides+j],vertices[(level+1)*sides+i]];
      faces.push({face,z:face.reduce((sum,p)=>sum+p[2],0)/4});
    }
  }
  const caps = spread>.06 ? [0,4,5,9] : [0,9];
  for (const level of caps) {
    const face = vertices.slice(level*sides,(level+1)*sides);
    faces.push({face,z:face.reduce((sum,point)=>sum+point[2],0)/sides});
  }
  faces.sort((a,b)=>a.z-b.z);
  ctx.save();
  ctx.globalAlpha=opacity;
  for (const {face,z} of faces) {
    edges(ctx,face,true);
    ctx.fillStyle=z>.18?'#eadbff28':tint+'16';
    ctx.fill();
    ctx.strokeStyle=z>.32?'#e9d9ff45':tint+'28';
    ctx.lineWidth=.55;
    ctx.stroke();
  }
  [0,3,4,5,6,9].forEach((level,index)=>{
    edges(ctx,vertices.slice(level*sides,(level+1)*sides),true);
    ctx.strokeStyle=index===2||index===3?'#efe5ffbc':tint+'a5';
    ctx.lineWidth=index===2||index===3?1.5:.85;
    ctx.shadowColor=tint;
    ctx.shadowBlur=9;
    ctx.stroke();
  });
  ctx.restore();
}

function makePanel(element) {
  const canvas=element.querySelector('canvas');
  const context=canvas.getContext('2d');
  const kind=element.dataset.transition;
  let width=1,height=1,ratio=1,progress=.5;
  function resize() {
    const box=canvas.getBoundingClientRect();
    width=box.width;
    height=box.height;
    ratio=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.max(1,Math.round(width*ratio));
    canvas.height=Math.max(1,Math.round(height*ratio));
  }
  function draw(time) {
    if (!context) return;
    const rect=element.getBoundingClientRect();
    const position=clamp((innerHeight-rect.top)/(innerHeight+rect.height));
    progress = reduced.matches ? .62 : mix(progress,position,.17);
    const travel=smooth((progress-.095)*1.25);
    element.style.setProperty('--travel',travel.toFixed(4));
    const compact=width<590;
    const cx=width*(compact?.53:.68),cy=height*(compact?.41:.45);
    const size=Math.min(width*(compact?.24:.153),height*.32);
    const ctx=context;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,size*2.35);
    glow.addColorStop(0,'#a877e246');
    glow.addColorStop(.54,'#7b4ca926');
    glow.addColorStop(1,'#8356c000');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,width,height);

    const pitch=.38+travel*1.5;
    const yaw=-.85+travel*4.35+time*.21;
    const roll=-.44+travel*1.66+time*.09;
    const prism=kind==='prism'||kind==='spectrum';
    const morph=prism?smooth((travel-.1)*2.3):0;
    const separation=kind==='layers'?.45*Math.sin(travel*Math.PI):.02;

    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(roll*.65);
    for(let i=0;i<3;i++){
      ctx.beginPath();
      ctx.ellipse(0,0,size*(1.25+i*.28),size*(.36+i*.12),i*.42,0,Math.PI*2);
      ctx.lineWidth=i===0?1.15:.65;
      ctx.strokeStyle=spectrum[i+1]+(i===0?'78':'33');
      ctx.setLineDash(i===2?[3,6]:[]);
      ctx.lineDashOffset=travel*-140;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for(let i=0;i<21;i++){
      const angle=i*2.399+time*(.14+(i%4)*.022)+travel*2;
      const radius=size*(1.26+(i%5)*.19);
      const px=Math.cos(angle)*radius,py=Math.sin(angle)*radius*.62;
      ctx.fillStyle=spectrum[i%6]+(i%3===0?'bc':'66');
      ctx.beginPath();
      ctx.arc(px,py,i%4===0?2:1,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();

    if (kind==='spectrum') {
      for (let i=0;i<spectrum.length;i++) {
        const offset=(i-2.5)*size*.28*travel;
        const ray=ctx.createLinearGradient(cx,cy,width,cy+offset);
        ray.addColorStop(0,spectrum[i]+'15');
        ray.addColorStop(.49,spectrum[i]+'b0');
        ray.addColorStop(1,spectrum[i]+'0e');
        edges(ctx,[[cx,cy],[width,cy+offset+size*.37]]);
        ctx.strokeStyle=ray;
        ctx.lineWidth=1.5;
        ctx.stroke();
      }
    }
    const reveal=reduced.matches?1:smooth(travel*2.4+.16);
    glass(ctx,{morph,spread:separation,pitch,yaw,roll,size:size*(.72+reveal*.28),x:cx,y:cy+(1-reveal)*size*.82,opacity:.35+.65*reveal,tint:kind==='layers'?'#91caff':'#bba3ff'});
  }
  return {resize,draw,element};
}

const panels=[...document.querySelectorAll('[data-transition]')].map(makePanel);
const active=new Set();
let frame=0;
function queue() {
  if(!frame&&!document.hidden) frame=requestAnimationFrame(render);
}
function render(now) {
  frame=0;
  for (const panel of active) panel.draw(reduced.matches?0:now/1000);
  if(active.size&&!reduced.matches) queue();
}
const observer=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    const panel=panels.find(panel=>panel.element===target);
    if(isIntersecting) active.add(panel);
    else active.delete(panel);
  }
  queue();
});
const resize=new ResizeObserver(entries=>{
  for (const {target} of entries) panels.find(panel=>panel.element===target).resize();
  queue();
});
for (const panel of panels) {
  panel.resize();
  panel.draw(0);
  observer.observe(panel.element);
  resize.observe(panel.element);
}
reduced.addEventListener('change',queue);
document.addEventListener('visibilitychange',queue);
