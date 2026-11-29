import {createRenderer} from './renderer.js?v=motion2';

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
let firstFrame;
let storyPosition = 0;
let heroProgress = 0;
const limit = value => Math.max(0,Math.min(1,value));
const mix = (a,b,t) => a+(b-a)*t;
const soften = t => t*t*(3-2*t);

function optics(stage, clock) {
  if (stage === hero) {
    const launch = 1 - Math.pow(1-limit(clock/1.3),4);
    const lift = reduce.matches ? 0 : (1-launch)*-.29 + Math.sin(clock*1.3)*.035 + heroProgress*.2;
    return {
      stage:narrow.matches ? .04 : .86,
      scale:(narrow.matches ? .408 : .407)*(reduce.matches ? 1 : mix(.68,1,launch)+heroProgress*.17),
      yaw:reduce.matches ? .2 : clock*.53 + heroProgress*2.25,
      roll:reduce.matches ? 0 : clock*.33 + heroProgress*1.2,
      lift,
      energy:reduce.matches ? .22 : mix(.9,.42,launch)+heroProgress*.42
    };
  }
  if (stage === story) {
    return {
      stage:0,scale:reduce.matches ? .36 : .33+Math.sin(storyPosition*.9)*.05,
      yaw:reduce.matches ? .25 : storyPosition*2.8+Math.sin(clock*.9)*.44,
      roll:reduce.matches ? 0 : storyPosition*1.06+Math.sin(clock*.62)*.21,
      lift:reduce.matches ? 0 : Math.sin(storyPosition*1.8)*.079,
      energy:reduce.matches ? .24 : .26 + storyPosition*.26
    };
  }
  return {
    stage:0,scale:.355,
    yaw:stage.current.tilt*1.25+stage.current.x*.54,
    roll:stage.current.tilt*.36,
    lift:stage.current.y*.035,
    energy:.22+stage.current.refraction*.56
  };
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(renderFrame);
}

function renderFrame(timestamp) {
  frame = 0;
  firstFrame ??= timestamp;
  const clock = reduce.matches ? 0 : (timestamp-firstFrame)/1000;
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
    const view = optics(stage,clock);
    draw({...stage.current,...view,time:clock});
    if (stage !== lab) {
      stage.element.style.setProperty('--orbit-angle', (view.roll*48)+'deg');
      stage.element.style.setProperty('--orbit-tilt', (58 + Math.sin(view.yaw)*16)+'deg');
      stage.element.style.setProperty('--lift', (-view.lift*95)+'%');
    }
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
    const density=Math.min(devicePixelRatio || 1,narrow.matches ? 1.1 : 1.4,1280/Math.max(width,height));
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
const sceneNav = [...document.querySelectorAll('.scene-nav a')];
const storyMark = document.querySelector('.story-mark');
const storyName = document.querySelector('#story-name');
let activeScene = -1;
function updateStory() {
  const readingLine = innerHeight*(narrow.matches ? .77 : .62);
  const positions = sceneList.map(element => element.getBoundingClientRect().top);
  const passed = positions.reduce((index,top,i)=>top <= readingLine ? i : index,0);
  const next = positions[passed+1];
  storyPosition = passed + (next === undefined ? 0 : limit((readingLine-positions[passed])/(next-positions[passed])));
  const left = Math.floor(storyPosition);
  const right = Math.min(sceneData.length-1,left+1);
  const blend = reduce.matches ? 0 : soften(storyPosition-left);
  for (const key of ['material','refraction','tilt','x','y','sequence']) {
    story.target[key] = mix(sceneData[left][key],sceneData[right][key],blend);
  }
  if (activeScene !== passed) {
    activeScene = passed;
    storyName.textContent = sceneData[passed].name;
    sceneList.forEach((step,index)=>step.classList.toggle('active',index===passed));
    sceneNav.forEach((link,index)=>{
      if (index === passed) link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    });
  }
  storyMark.style.setProperty('--story-progress', (storyPosition/(sceneData.length-1)).toFixed(3));
  heroProgress = limit(-hero.element.getBoundingClientRect().top / hero.element.offsetHeight);
  hero.dirty ||= hero.visible;
  story.dirty = true;
  requestDraw();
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
  lab.render.draw({...lab.current,...optics(lab,0),time:0});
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
reduce.addEventListener('change',()=>{
  updateStory();
  refresh();
});
narrow.addEventListener('change',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh()});

const entrances = document.querySelectorAll('.intro, .story-step, .lab-head, .control-panel, .presets h2, .preset-card, .site-footer');
const entranceObserver = new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue;
    entranceObserver.unobserve(target);
    if (reduce.matches) continue;
    const cardIndex = target.matches('.preset-card') ? Array.from(target.parentElement.children).indexOf(target) : 0;
    target.animate([
      {transform:'translateY(38px) rotateX(11deg) scale(.965)',opacity:.26},
      {transform:'translateY(0) rotateX(0deg) scale(1)',opacity:1}
    ],{duration:830,delay:cardIndex*75,fill:'backwards',easing:'cubic-bezier(.13,.82,.19,1)'});
  }
},{threshold:.16});
entrances.forEach(element=>entranceObserver.observe(element));

for (const card of document.querySelectorAll('.preset-card')) {
  card.addEventListener('pointermove',event=>{
    if (reduce.matches || event.pointerType !== 'mouse') return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--card-x',((event.clientX-box.left)/box.width*100)+'%');
    card.style.setProperty('--card-y',((event.clientY-box.top)/box.height*100)+'%');
  });
}
