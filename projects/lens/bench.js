import {degrees,trace,outline,focus,wavelengths} from './optics.js?v=physics1';

const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const angleOf = vector => Math.atan2(vector[1],vector[0]);
const beamColors = ['#b39dff','#d2c6ff','#fff2e9','#d2c6ff','#b39dff'];
const figures = {lens:outline('lens'),prism:outline('prism')};

export function experiment(settings) {
  const {geometry,material,angle,height} = settings;
  const rays = geometry==='lens'
    ? [-28,-14,0,14,28].map((offset,index)=>({
        ...trace(geometry,material,530,angle,height+offset),color:beamColors[index]
      }))
    : wavelengths.map(({nm,color})=>({...trace(geometry,material,nm,angle,height),color}));
  const reference = rays[geometry==='lens'?2:1];
  const exitAngles = rays.map(ray=>angleOf(ray.output.direction));
  const spread = geometry==='prism' && rays.every(ray=>ray.emerged)
    ? degrees(Math.max(...exitAngles)-Math.min(...exitAngles)) : null;
  return {geometry,rays,reference,spread,exitAngles,focus:focus(geometry,material,angle,height)};
}

function line(ctx,from,to,color,width=1) {
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
}

function label(ctx,value,x,y,color='#c3b6d7',size=11) {
  ctx.font='500 '+size+'px Golos, system-ui, sans-serif';
  ctx.fillStyle=color;
  ctx.fillText(value,x,y);
}

export function createBench(canvas) {
  const ctx=canvas.getContext('2d');
  let size={width:1,height:1,ratio:1,scale:1};
  let model;
  function resize() {
    const width=canvas.clientWidth;
    const height=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,1.75);
    const scale=Math.min(width/448,height/334);
    size={width,height,ratio,scale};
    canvas.width=Math.max(1,Math.round(width*ratio));
    canvas.height=Math.max(1,Math.round(height*ratio));
  }
  function position(clientY) {
    return (clientY-canvas.getBoundingClientRect().top-size.height*.5)/size.scale;
  }
  function draw(progress=1,phase=0) {
    if (!model) return;
    const {width,height,ratio,scale}=size;
    const {geometry,rays,reference,spread,exitAngles}=model;
    const compact=width<500;
    const margin=compact?11:18;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const bg=ctx.createRadialGradient(width*.49,height*.50,0,width*.49,height*.5,width*.70);
    bg.addColorStop(0,geometry==='lens'?'#211c37':'#271d37');
    bg.addColorStop(1,'#10101d');
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.translate(width*.5,height*.5);
    ctx.scale(scale,scale);
    const left=-width*.5/scale;
    const right=-left;
    const top=-height*.5/scale;
    const bottom=-top;
    for (let x=Math.ceil(left/20)*20;x<right;x+=20) line(ctx,[x,top],[x,bottom],'#a594ca18',.7/scale);
    for (let y=Math.ceil(top/20)*20;y<bottom;y+=20) line(ctx,[left,y],[right,y],'#a594ca18',.7/scale);
    ctx.setLineDash([3/scale,6/scale]);
    line(ctx,[left,0],[right,0],'#cabcfe64',1/scale);
    ctx.setLineDash([]);

    const points=figures[geometry];
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    const glass=ctx.createLinearGradient(-63,-86,70,94);
    glass.addColorStop(0,'#c6a3ff76');
    glass.addColorStop(.53,'#6e65b528');
    glass.addColorStop(1,'#b9a0ff5a');
    ctx.fillStyle=glass;
    ctx.strokeStyle='#decafa';
    ctx.lineWidth=1.6/scale;
    ctx.fill();
    ctx.stroke();
    for (const ray of rays) {
      let drawn=0;
      for (const {a,b,inside} of ray.segments) {
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const fraction=clamp((progress*840-drawn)/length,0,1);
        if (fraction>0) {
          const end=a.map((value,index)=>value+(b[index]-value)*fraction);
          line(ctx,a,end,ray.color+'38',(inside?5.1:4.1)/scale);
          line(ctx,a,end,ray.color,(inside?1.55:1.13)/scale);
        }
        const moving=(phase*98+85)%520-drawn;
        if (progress>=1 && moving>0 && moving<length) {
          const point=a.map((value,index)=>value+(b[index]-value)*moving/length);
          ctx.fillStyle=ray.color;
          ctx.beginPath();ctx.arc(...point,2.05/scale,0,Math.PI*2);ctx.fill();
        }
        drawn+=length;
      }
    }
    if (progress>.40) {
      for (const {point,normal,reflection} of reference.interfaces) {
        const end=normal.map((n,index)=>point[index]+n*23);
        const start=normal.map((n,index)=>point[index]-n*23);
        ctx.setLineDash([2/scale,3/scale]);
        line(ctx,start,end,'#f4e2ffae',1/scale);
        ctx.setLineDash([]);
        ctx.fillStyle=reflection?'#ffb48d':'#fff0db';
        ctx.beginPath();ctx.arc(...point,2.45/scale,0,Math.PI*2);ctx.fill();
      }
    }
    if (model.focus && progress>.51) {
      const [x,y]=model.focus;
      line(ctx,[x-7,y],[x+7,y],'#ffdf9a',1.8/scale);
      line(ctx,[x,y-7],[x,y+7],'#ffdf9a',1.8/scale);
    }
    ctx.restore();

    label(ctx,'ВОЗДУХ',margin,25,'#d4c5e8',compact?10:11);
    label(ctx,geometry==='lens'?'ВЫПУКЛАЯ ЛИНЗА':'ТРЕУГОЛЬНАЯ ПРИЗМА',width*.5-(compact?46:63),25,'#eddeff',compact?9:11);
    if (model.focus && progress>.51) label(ctx,'Фокус',width*.5+model.focus[0]*scale+8,height*.5-10,'#ffdf9a',12);
    if (spread!==null && progress>.56) {
      const insetWidth=compact?111:156;
      const insetHeight=compact?61:75;
      const x=margin,y=height-insetHeight-margin;
      ctx.fillStyle='#100e20e8';
      ctx.fillRect(x,y,insetWidth,insetHeight);
      ctx.strokeStyle='#5d5072';
      ctx.strokeRect(x+.5,y+.5,insetWidth-1,insetHeight-1);
      label(ctx,'Разнос ×12',x+8,y+15,'#cfc2e1',compact?9:11);
      for (let i=0;i<exitAngles.length;i++) {
        const deviation=(exitAngles[i]-exitAngles[1])*12;
        line(ctx,[x+12,y+insetHeight*.69],[x+insetWidth-12,y+insetHeight*.69+Math.tan(deviation)*(insetWidth-24)],rays[i].color,1.45);
      }
    }
  }
  return {resize,position,draw,setModel:value=>{model=value}};
}
