import {createRenderer} from './renderer.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width:740px)');
const stages = [
  {canvas:'#hero-glass', hero:true, material:0, refraction:.65, tilt:-.26,x:.15,y:.28},
  {canvas:'#story-glass', material:0, refraction:.25, tilt:-.18,x:-.30,y:.55},
  {canvas:'#lab-glass', material:0, refraction:.56, tilt:0,x:0,y:0}
].map(settings => {
  const render = createRenderer(document.querySelector(settings.canvas));
  const target = {...settings,sequence:0};
  return {render, element:render.canvas.parentElement,target,
    current:{...target}, visible:false, dirty:true};
});
const [hero, story, lab] = stages;
let frame = 0;

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(renderFrame);
}

function renderFrame(timestamp) {
  frame = 0;
  let keepDrawing = false;
  for (const stage of stages) {
    if (!stage.visible && !stage.dirty) continue;
    const {canvas,draw} = stage.render;
    const step = reduce.matches ? 1 : .16;
    let moving = false;
    for (const key of ['material','refraction','tilt','x','y','sequence']) {
      const delta = stage.target[key] - stage.current[key];
      if (Math.abs(delta) < .001) stage.current[key] = stage.target[key];
      else { stage.current[key] += delta * step; moving = step < 1; }
    }
    draw({
      ...stage.current,
      stage:stage.target.hero ? (narrow.matches ? .05 : .83) : 0,
      scale:stage.target.hero ? (narrow.matches ? .405 : .4) : .36,
      time:reduce.matches ? 0 : timestamp/1000
    });
    stage.dirty = false;
    keepDrawing ||= stage.visible && !reduce.matches && (moving || stage === hero || stage === story);
  }
  if (keepDrawing && !document.hidden) requestDraw();
}

const resize = new ResizeObserver(entries => {
  for (const entry of entries) {
    const stage=stages.find(item=>item.element===entry.target);
    const {canvas} = stage.render;
    const {width,height} = entry.contentRect;
    const density=Math.min(devicePixelRatio || 1,narrow.matches ? 1.1 : 1.4,1350/Math.max(width,height));
    canvas.width=Math.max(1,Math.round(width*density));
    canvas.height=Math.max(1,Math.round(height*density));
    stage.dirty=true;
  }
  requestDraw();
});

const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    stages.find(item => item.element === entry.target).visible=entry.isIntersecting;
  }
  if (stages.some(stage => stage.visible)) requestDraw();
});

function trackLight(stage, event) {
  const rect = stage.element.getBoundingClientRect();
  stage.target.x = ((event.clientX-rect.left)/rect.width-.5)*2;
  stage.target.y = (.5-(event.clientY-rect.top)/rect.height)*2;
  stage.dirty=true;
  requestDraw();
}
for (const stage of stages) {
  resize.observe(stage.element);
  visibility.observe(stage.element);
}
hero.element.addEventListener('pointermove',event=>{
  if (event.pointerType==='mouse' && !reduce.matches) trackLight(hero,event);
},{passive:true});
lab.element.addEventListener('pointerdown',event=>{
  if (event.pointerType==='touch') lab.element.setPointerCapture(event.pointerId);
  trackLight(lab,event);
});
lab.element.addEventListener('pointermove',event=>{
  if (event.pointerType==='mouse' || event.buttons===1) trackLight(lab,event);
},{passive:true});
lab.element.addEventListener('keydown',event=>{
  const vectors = {ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]};
  if (!vectors[event.key]) return;
  event.preventDefault();
  const [x,y] = vectors[event.key];
  const clamp = value=>Math.min(1,Math.max(-1,value));
  lab.target.x=clamp(lab.target.x+x);
  lab.target.y=clamp(lab.target.y+y);
  lab.dirty=true;
  requestDraw();
});

const sceneData = [
  {name:'Луч',material:0,refraction:.25,tilt:-.18,x:-.3,y:.55,sequence:0},
  {name:'Поверхность',material:1,refraction:.53,tilt:.48,x:.35,y:.14,sequence:1},
  {name:'Спектр',material:2,refraction:.93,tilt:-.32,x:.56,y:.5,sequence:2}
];
const sceneList = [...document.querySelectorAll('.story-step')];
function updateStory() {
  const targetLine = innerHeight*(narrow.matches ? .70 : .53);
  const active = sceneList.reduce((current,step,index) => (
    step.getBoundingClientRect().top <= targetLine ? index : current
  ),0);
  const scene = sceneData[active];
  if (scene.sequence !== story.target.sequence) {
    Object.assign(story.target,scene);
    document.querySelector('#story-name').textContent = scene.name;
    sceneList.forEach((step,index)=>step.classList.toggle('active',index===active));
    story.dirty=true;
    requestDraw();
  }
}
let scrollFrame = 0;
addEventListener('scroll',()=>{
  if (!scrollFrame) scrollFrame = requestAnimationFrame(()=>{
    scrollFrame=0;
    updateStory();
  });
},{passive:true});
addEventListener('resize',updateStory,{passive:true});
updateStory();

const controls = document.querySelector('.control-panel');
const power = controls.elements.power;
const angle = controls.elements.angle;
const status = document.querySelector('#capture-status');
function readControls() {
  lab.target.material=Number(controls.elements.material.value);
  lab.target.refraction=power.valueAsNumber*.01;
  lab.target.tilt=angle.valueAsNumber*Math.PI/180;
  document.querySelector('#power-value').textContent=power.value+'%';
  document.querySelector('#angle-value').textContent=angle.value+'°';
  lab.dirty=true;
  requestDraw();
}
controls.addEventListener('input',readControls);
controls.addEventListener('submit',event=>event.preventDefault());
controls.addEventListener('reset',()=>{
  lab.target.x=0;
  lab.target.y=0;
  status.textContent='';
  requestAnimationFrame(readControls);
});
document.querySelectorAll('.preset-card').forEach(card=>{
  card.addEventListener('click',()=>{
    controls.elements.material.value=card.dataset.material;
    power.value=card.dataset.power;
    angle.value=card.dataset.angle;
    readControls();
  });
});
let captureUrl;
document.querySelector('#capture').addEventListener('click',()=>{
  const canvas = lab.render.canvas;
  Object.assign(lab.current,lab.target);
  lab.render.draw({...lab.current,stage:0,scale:.36,time:0});
  canvas.toBlob(blob=>{
    if (!blob) { status.textContent='Не удалось сохранить кадр. Попробуйте ещё раз.'; return; }
    if (captureUrl) URL.revokeObjectURL(captureUrl);
    captureUrl=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=captureUrl;
    link.download='verloen-lens.png';
    link.textContent='Скачать кадр PNG';
    status.replaceChildren(link);
    link.click();
  },'image/png');
});
function refresh() {
  for (const stage of stages) stage.dirty=true;
  requestDraw();
}
reduce.addEventListener('change',refresh);
narrow.addEventListener('change',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh()});
