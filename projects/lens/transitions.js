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
  const cameraVertices=mesh(morph,spread).map(point=>rotate(point,pitch,yaw,roll));
  const vertices=cameraVertices.map(([a,b,z])=>{
    const k=size*3.7/(3.7-z);
    return [x+a*k,y+b*k,z];
  });
  const faces=[];
  for (let level=0;level<profile.length-1;level++) {
    if (level===4 && spread>.06) continue;
    for (let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      const face=[vertices[level*sides+i],vertices[level*sides+j],vertices[(level+1)*sides+j],vertices[(level+1)*sides+i]];
      const a=cameraVertices[level*sides+i],b=cameraVertices[level*sides+j],c=cameraVertices[(level+1)*sides+i];
      const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=c[0]-a[0],y2=c[1]-a[1],z2=c[2]-a[2];
      const nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;
      const light=Math.abs(-nx*.43-ny*.55+nz*.72)/(Math.hypot(nx,ny,nz)||1);
      faces.push({face,light,z:face.reduce((sum,p)=>sum+p[2],0)/4});
    }
  }
  const caps = spread>.06 ? [0,4,5,9] : [0,9];
  for (const level of caps) {
    const face = vertices.slice(level*sides,(level+1)*sides);
    faces.push({face,light:.45,z:face.reduce((sum,point)=>sum+point[2],0)/sides});
  }
  faces.sort((a,b)=>a.z-b.z);
  ctx.save();
  ctx.globalAlpha=opacity;
  for (const {face,z,light} of faces) {
    edges(ctx,face,true);
    const alpha=Math.round(16+light**2*49).toString(16).padStart(2,'0');
    ctx.fillStyle=(z>.14?'#e4d2ff':tint)+alpha;
    ctx.fill();
    ctx.strokeStyle=z>.14?'#efe3ff50':tint+'32';
    ctx.lineWidth=.72;
    ctx.stroke();
  }
  [0,3,4,5,6,9].forEach((level,index)=>{
    edges(ctx,vertices.slice(level*sides,(level+1)*sides),true);
    ctx.strokeStyle=index===2||index===3?'#efe5ffbc':tint+'a5';
    ctx.lineWidth=index===2||index===3?2.2:1;
    ctx.shadowColor=tint;
    ctx.shadowBlur=9;
    ctx.stroke();
  });
  ctx.restore();
}


// Timecode, position relative to the stage, size, orientation and expansion.
const tracks = {
  surface: [
    [0, .69,-.55,.12, .3,0,0,0,0,0],
    [.24,.38,.35,1.18, .55,2.3,1.04,0,0,0],
    [.49,.69,.49,1.37, .22,5.36,-.41,0,0,.13],
    [.73,.67,.45,1.01, .5,6.62,.18,0,0,.36],
    [1,.67,.45,1.04, .42,6.78,.15,0,0,.26]
  ],
  layers: [
    [0,.67,1.41,.36, .2,-.5,-1.7,0,0,0],
    [.26,.67,.44,1.04, .48,.88,-.4,0,.06,.06],
    [.58,.66,.44,.93, .45,1.04,-.26,0,1.24,.56],
    [.8,.69,.43,.97, .68,1.77,.21,0,.82,.43],
    [1,.67,.45,.88, .55,1.04,.46,0,.62,.21]
  ],
  prism: [
    [0,.67,-.32,.65, .2,1.8,2.6,0,.14,0],
    [.25,.66,.42,1.05, .6,5.25,.55,0,.24,.10],
    [.53,.65,.43,1.23, .42,7.0,-.16,.76,.05,.52],
    [.8,.68,.46,1.24, .25,8.4,-.26,1,0,.35],
    [1,.68,.46,1.07, .36,8.17,-.18,1,0,.23]
  ],
  spectrum: [
    [0,.68,.39,.59, .6,1.4,.35,1,0,0],
    [.27,.61,.42,.93, .34,2.57,-.2,1,0,.04],
    [.55,.61,.43,1.17, .35,3.02,-.29,1,0,.55],
    [.78,.62,.44,1.04, .29,3.40,-.18,1,0,1],
    [1,.62,.44,1.02, .29,3.4,-.13,1,0,1]
  ]
};
const duration = 3400;
function sample(track,t) {
  const after = track.findIndex(row=>row[0]>=t);
  if (after<=0) return track[after===0?0:track.length-1].slice(1);
  const before=track[after-1],next=track[after];
  const weight=smooth((t-before[0])/(next[0]-before[0]));
  return before.slice(1).map((value,i)=>mix(value,next[i+1],weight));
}

function field(ctx,x,y,extent,k,kind,width) {
  if (k<=0) return;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const rays=kind==='spectrum'?spectrum:['#a582ff','#c1eeff','#f5e5ff'];
  for(const [index,color] of rays.entries()){
    const deviation=(index-(rays.length-1)*.5)*extent*(kind==='spectrum'?.31:.19);
    const endX=x+(width-x)*k;
    const endY=y+(deviation+extent*.28)*k;
    const beam=ctx.createLinearGradient(x,y,endX,endY);
    beam.addColorStop(0,color+'c2');
    beam.addColorStop(.65,color+'90');
    beam.addColorStop(1,color+'03');
    ctx.strokeStyle=beam;
    ctx.lineWidth=kind==='spectrum'?3.3:1.4;
    ctx.shadowColor=color;
    ctx.shadowBlur=16;
    edges(ctx,[[x,y],[endX,endY]]);
    ctx.stroke();
  }
  if (kind==='spectrum') {
    const input=ctx.createLinearGradient(0,y,x,y);
    input.addColorStop(0,'#f3dcff00');
    input.addColorStop(.6,'#f3dcff91');
    input.addColorStop(1,'#fff8ff');
    ctx.strokeStyle=input;
    ctx.lineWidth=2.5;
    edges(ctx,[[0,y],[x,y]]);
    ctx.stroke();
  }
  ctx.restore();
}

function makePanel(element) {
  const canvas=element.querySelector('canvas');
  const context=canvas.getContext('2d');
  const replay=element.querySelector('button');
  const kind=element.dataset.transition;
  let width=1,height=1,ratio=1,start=null,last=-1,scrub;
  function resize() {
    width=Math.max(1,canvas.clientWidth);
    height=Math.max(1,canvas.clientHeight);
    ratio=Math.min(devicePixelRatio||1,1.4,1400/Math.max(width,height));
    canvas.width=Math.max(1,Math.round(width*ratio));
    canvas.height=Math.max(1,Math.round(height*ratio));
    last=-1;
  }
  function draw(now) {
    if (!context) return false;
    const time=reduced.matches?1:scrub??(start===null?1:clamp((now-start)/duration));
    if (time===last) return time<1;
    last=time;
    const [px,py,scale,pitch,yaw,roll,morph,spread,energy]=sample(tracks[kind],time);
    element.style.setProperty('--travel',time.toFixed(3));
    const compact=width<590;
    const cx=width*(compact?.49+(px-.65)*.55:px);
    const cy=height*(compact?py-.06:py);
    const size=Math.min(width*(compact?.30:.215),height*(compact?.29:.33));
    const ctx=context;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);

    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,size*2.4);
    glow.addColorStop(0,kind==='layers'?'#668ed172':'#9c69ee74');
    glow.addColorStop(.64,'#7055af25');
    glow.addColorStop(1,'#8356c000');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,width,height);

    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(roll*.56);
    for(let ring=0;ring<3;ring++){
      ctx.beginPath();
      ctx.ellipse(0,0,size*(1.26+ring*.275),size*(.43+ring*.12),ring*.48,0,Math.PI*2);
      ctx.lineWidth=ring===0?1.4:.75;
      ctx.strokeStyle=spectrum[ring+1]+(ring===0?'a3':'53');
      ctx.setLineDash(ring===2?[3,7]:[]);
      ctx.lineDashOffset=time*-165;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for(let i=0;i<40;i++){
      const angle=i*2.399+time*(3+(i%4)*.48);
      const reach=size*(.86+(i%7)*.18+energy*1.23);
      const x=Math.cos(angle)*reach,y=Math.sin(angle)*reach*.72;
      const swell=i%3===0?2.05:.9;
      ctx.strokeStyle=spectrum[i%6]+'ac';
      ctx.lineWidth=swell;
      edges(ctx,[[x,y],[x-Math.cos(angle)*energy*size*.24,y-Math.sin(angle)*energy*size*.24]]);
      ctx.stroke();
    }
    ctx.restore();
    field(ctx,cx,cy,size,energy,kind,width);
    const tint=kind==='layers'?'#91caff':kind==='spectrum'?'#c729f4':'#bba3ff';
    glass(ctx,{morph,spread,pitch,yaw,roll,size:size*scale,x:cx,y:cy,opacity:mix(.25,1,smooth(time*4.4)),tint});
    if (kind==='layers') {
      glass(ctx,{morph:0,spread:0,pitch,yaw,roll,size:size*scale*.64,x:cx,y:cy,opacity:.68,tint:'#ecd7ff'});
    }
    return time<1;
  }
  function play(now) {
    start=now;
    last=-1;
    element.classList.remove('scene-playing');
    if (!reduced.matches) {
      // Replaying restarts the letter-level animation as well as the mesh.
      element.getBoundingClientRect();
      element.classList.add('scene-playing');
    }
    queue();
  }
  element.addEventListener('lensscrub',event=>{
    scrub=event.detail;
    draw(performance.now());
  });
  replay.hidden=false;
  replay.addEventListener('click',()=>play(performance.now()));
  return {resize,draw,play,element};
}

const panels=new Map([...document.querySelectorAll('[data-transition]')].map(element=>[element,makePanel(element)]));
const active=new Set();
const played=new WeakSet();
let frame=0;
function queue() {
  if(!frame&&!document.hidden) frame=requestAnimationFrame(render);
}
function render(now) {
  frame=0;
  let running=false;
  for (const panel of active) if (panel.draw(now)) running=true;
  if(running) queue();
}
const observer=new IntersectionObserver(entries=>{
  if (document.documentElement.classList.contains('lens-pinned')) return;
  for (const {target,isIntersecting,intersectionRatio} of entries) {
    const panel=panels.get(target);
    if(!isIntersecting) {
      active.delete(panel);
      continue;
    }
    active.add(panel);
    if (intersectionRatio>=.28&&!played.has(target)) {
      played.add(target);
      panel.play(performance.now());
    }
  }
  queue();
},{threshold:[0,.28]});
const resize=new ResizeObserver(entries=>{
  for (const {target} of entries) {
    const panel=panels.get(target);
    panel.resize();
    panel.draw(performance.now());
  }
  queue();
});
for (const panel of panels.values()) {
  panel.resize();
  panel.draw(performance.now());
  observer.observe(panel.element);
  resize.observe(panel.element);
}
reduced.addEventListener('change',queue);
document.addEventListener('visibilitychange',queue);
