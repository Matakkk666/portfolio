(() => {
  const clamp=n=>Math.min(1,Math.max(0,n)), mix=(a,b,t)=>a+(b-a)*t;
  const palette={red:[184,47,27],blue:[47,68,153],black:[40,43,39]};
  const rgb=(a,f=1)=>'rgb('+a.map(v=>Math.max(0,Math.min(255,Math.round(v*f)))).join(',')+')';
  const outlines=window.pressOutlines,letters=[...'verloen.'];
  function draw(canvas, options={}) {
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const a=clamp(options.assembly||0),k=a*a*(3-2*a),roll=clamp(options.roll||0),press=clamp(options.press||0);
    const ink=palette[options.ink]||palette.red;
    const yaw=mix(-.43,-.13,k)+(options.yaw||0), tilt=mix(.72,.96,k)+(options.pitch||0);
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(tilt),sp=Math.sin(tilt);
    const widths=letters.map(l=>Math.max(.35,outlines[l].w*.95+.15)),lineWidth=widths.reduce((p,v)=>p+v,0);
    const bw=mix(4.98,lineWidth+.45,k),bd=mix(3.02,2.16,k);
    const scale=Math.min(w/(Math.abs(c)*bw+Math.abs(s)*bd+.5),h/(Math.abs(s)*bw*sp+Math.abs(c)*bd*sp+1.25*cp+.55));
    const point=([x,y,z])=>[w*.5+(x*c-y*s)*scale,h*.54+((x*s+y*c)*sp-z*cp)*scale];
    const depth=([x,y,z])=>(x*s+y*c)*cp+z*sp;
    function path(vertices,close=true) {vertices.forEach((v,i)=>{const p=point(v);if(i)ctx.lineTo(...p);else ctx.moveTo(...p);});if(close)ctx.closePath();}
    function poly(vertices,fill,edge) {ctx.beginPath();path(vertices);if(fill){ctx.fillStyle=fill;ctx.fill();}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=Math.max(.45,scale*.004);ctx.stroke();}}
    function line(a,b,tint,thick=.006) {ctx.beginPath();path([a,b],false);ctx.strokeStyle=tint;ctx.lineWidth=Math.max(.45,scale*thick);ctx.stroke();}
    const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#ebe7db');bg.addColorStop(1,'#d5d1c4');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    function shadow(y,rx,ry,strength) {
      ctx.save();ctx.translate(...point([.05,y,-.13]));ctx.scale(rx*scale,ry*scale);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(23,21,16,'+strength+')');g.addColorStop(.63,'rgba(23,21,16,'+(strength*.7)+')');g.addColorStop(1,'rgba(23,21,16,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    shadow(.3,bw*.61,bd*.59,.37);shadow(.06,bw*.52,bd*.52,.42);
    function box(x,y,base,W,D,H,color,angle=0,grooves=false) {
      const co=Math.cos(angle),si=Math.sin(angle);
      const loc=(u,v,z)=>[x+u*co-v*si,y+u*si+v*co,z];
      const corners=[[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2]];
      const lo=corners.map(t=>loc(...t,base)),hi=corners.map(t=>loc(...t,base+H));
      for(let i=0;i<4;i++) {
        const j=(i+1)%4,dx=lo[j][0]-lo[i][0],dy=lo[j][1]-lo[i][1],len=Math.hypot(dx,dy);
        if((dy*s-dx*c)/len<0) continue;
        const shade=.44+.16*dy/len;
        const g=ctx.createLinearGradient(...point(hi[i]),...point(lo[i]));g.addColorStop(0,rgb(color,shade*1.34));g.addColorStop(1,rgb(color,shade*.85));poly([lo[i],lo[j],hi[j],hi[i]],g);
        if(grooves) {
          const n=Math.ceil(len*24);
          for(let t=1;t<n;t++){const x0=lo[i][0]+dx*t/n,y0=lo[i][1]+dy*t/n;line([x0,y0,base+.04],[x0,y0,base+H-.04],t%3?'rgba(226,221,194,.07)':'rgba(17,17,13,.19)',.004);}
          line([lo[i][0],lo[i][1],base+.08],[lo[j][0],lo[j][1],base+.08],'rgba(16,16,12,.5)',.015);
        }
      }
      poly(hi,rgb(color),'rgba(246,237,201,.43)');return loc;
    }
    box(0,0,-.10,bw,bd,.15,[73,73,62],0,true);
    for(const y of [-bd/2+.105,bd/2-.105]){
      box(0,y,.052,bw-.075,.16,.105,[141,136,113]);
      for(let x=-bw/2+.15,i=0;x<bw/2-.14;x+=.11,i++)line([x,y-.07,.159],[x,y+(i%5?-.002:.058),.159],'#48473b',.007);
    }
    for(const x of [-bw/2+.10,bw/2-.10])box(x,0,.052,.14,bd-.4,.092,[119,115,98]);
    let cursor=lineWidth/2;
    const blocks=letters.map((l,i)=>{
      const b={l,i,x:mix((i%4-1.5)*1.1,cursor-widths[i]/2,k),y:mix((i<4?-.69:.67),0,k),W:mix(1.04,widths[i]-.02,k),H:mix([.72,.84,.78,1.02,.73,.83,.74,.72][i],.76,k),angle:mix([-.042,.012,-.037,-.065,.04,-.022,.014,.033][i],0,k)};cursor-=widths[i];return b;
    });
    const rollerX=mix(-lineWidth/2-.52,lineWidth/2+.52,roll);
    for(const b of blocks.sort((a,b)=>depth([a.x,a.y,0])-depth([b.x,b.y,0]))) {
      const base=.06, low=base+b.H+.005,top=low+.145;
      const loc=box(b.x,b.y,base,b.W,1.25,b.H,[116+b.i%3*3,114+b.i%3*3,98+b.i%3*3],b.angle,true);
      const glyph=outlines[b.l],size=Math.min(.99,(b.W-.10)/glyph.w);
      const rings=glyph.r.map(r=>r.map(([x,y])=>loc(-x*size,.37+y*size,top)));
      const sides=[];rings.forEach(r=>r.forEach((v,i)=>{
        const next=r[(i+1)%r.length],dx=next[0]-v[0],dy=next[1]-v[1],len=Math.hypot(dx,dy);if(len<.0001)return;
        sides.push({v:[v,next,[next[0],next[1],low],[v[0],v[1],low]],d:depth([(v[0]+next[0])/2,(v[1]+next[1])/2,top]),shade:.36+.23*Math.abs(dx/len)+.18*Math.max(0,-dy/len)});
      }));
      sides.sort((a,b)=>a.d-b.d).forEach(f=>poly(f.v,rgb([166,166,150],f.shade)));
      ctx.beginPath();rings.forEach(r=>path(r));
      const amount=roll?clamp((rollerX-b.x+.26)*3):0;
      const mat=[226,220,194].map((v,i)=>mix(v,ink[i],amount));
      const g=ctx.createLinearGradient(...point([b.x-.36,b.y-.34,top]),...point([b.x+.45,b.y+.45,top]));g.addColorStop(0,rgb(mat,1.08));g.addColorStop(.53,rgb(mat,.96));g.addColorStop(.67,rgb(mat,1.035));g.addColorStop(1,rgb(mat,.83));
      ctx.fillStyle=g;ctx.fill('evenodd');ctx.lineWidth=Math.max(.45,scale*.004);ctx.strokeStyle=amount>.5?rgb(ink,.85):'#f1ebd2';ctx.stroke();
      ctx.save();ctx.clip('evenodd');for(let n=0;n<22;n++){const x=b.x+((n*19%43)/43-.5)*b.W,y=b.y+((n*37%47)/47-.5);line([x,y,top],[x+.15+(n%5)*.05,y+.012,top],n%2?'rgba(33,31,22,.16)':'rgba(254,248,224,.28)',.003);}ctx.restore();
    }
    if(k>.34 && !options.hideRoller){
      const x=rollerX, z=1.18+Math.max(0,.84-k)*1.6;
      function cylinder(rad,len,base){
        const faces=[];
        for(let i=0;i<40;i++){
          const ang=i*Math.PI/20,mid=ang+Math.PI/40;
          if(Math.cos(mid)*s*cp+Math.sin(mid)*sp<-.15)continue;
          const v=(t,y)=>[x+Math.cos(t)*rad,y,z+Math.sin(t)*rad];
          faces.push({v:[v(ang,-len/2),v(ang+Math.PI/20,-len/2),v(ang+Math.PI/20,len/2),v(ang,len/2)],d:depth(v(mid,0)),shade:.45+.55*Math.max(0,Math.sin(mid+.8))});
        }
        faces.sort((a,b)=>a.d-b.d).forEach(f=>poly(f.v,rgb(base,f.shade)));
        poly(Array.from({length:40},(_,i)=>[x+Math.cos(i*Math.PI/20)*rad,len/2,z+Math.sin(i*Math.PI/20)*rad]),rgb(base,.65),'rgba(237,227,192,.6)');
      }
      ctx.save();ctx.globalAlpha=clamp((k-.34)*3);cylinder(.066,1.76,[170,168,145]);cylinder(.232,1.4,ink);
      for(const y of [-.85,.85])line([x,y,z],[x-.28,y,z+.31],'#747265',.052);
      line([x-.28,-.85,z+.31],[x-.28,.85,z+.31],'#868373',.053);ctx.restore();
    }
    if(press>0){ctx.save();ctx.globalAlpha=Math.min(1,press*4);box(0,0,mix(1.9,.99,press),lineWidth+.13,1.49,.13,[188,183,160]);ctx.restore();}
  }
  window.LiteryPress={draw,palette};
})();
