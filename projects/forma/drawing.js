// An exploded axonometric study of the roof, glazing and ground slab.
(() => {
  const canvas = document.querySelector('.atlas-drawing');
  const context = canvas.getContext('2d');
  if (!context) return;
  const lines = [];
  const project = ([x,y,z]) => [180 + 1.22 * (x-y), 118 + .52 * (x+y) - z];
  function stroke(points, color, width = 1.3) {
    lines.push({ points:points.map(project), color, width });
  }
  function slab(z, depth, color) {
    const corners = [[-50,-38], [50,-38], [50,38], [-50,38], [-50,-38]];
    for (const level of [z,z-depth]) stroke(corners.map(([x,y])=>[x,y,level]),color);
    corners.slice(0,4).forEach(([x,y]) => stroke([[x,y,z],[x,y,z-depth]],color));
  }
  for(let x=-65;x<=75;x+=10) stroke([[x,-54,-24],[x,54,-24]],'#6389bb',.6);
  for(let y=-54;y<=54;y+=9) stroke([[-65,y,-24],[75,y,-24]],'#6389bb',.6);
  slab(-9,5,'#e0edff'); slab(22,2,'#bdd9ff');
  for(let x=-45;x<=46;x+=15) stroke([[x,32,-7],[x,32,21]],'#deebff');
  for(let y=-32;y<=33;y+=13) stroke([[45,y,-7],[45,y,21]],'#deebff');
  slab(53,5,'#ffc272');
  for(let x=-45;x<=45;x+=9) stroke([[x,-35,53],[x,35,53]],'#dba970',.7);
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(progress) {
    context.clearRect(0,0,canvas.width,canvas.height);
    context.save();context.scale(2,2);
    for(const [index,line] of lines.entries()) {
      const fraction=Math.min(1,Math.max(0,progress*2-index/lines.length));
      context.strokeStyle=line.color;context.lineWidth=line.width;context.beginPath();
      const [first,...rest]=line.points;context.moveTo(...first);
      const length=fraction*rest.length;
      for(let i=0;i<length;i++){const a=line.points[i],b=rest[i],t=Math.min(1,length-i);context.lineTo(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);}
      context.stroke();
    }
    context.restore();
  }
  const start=performance.now();
  function frame(now){const progress=media.matches?1:Math.min(1,(now-start)/1250);draw(progress);if(progress<1)requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
})();
