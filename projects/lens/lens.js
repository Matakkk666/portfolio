import {createRenderer} from './renderer.js?v=motion2';
import {createBench,experiment} from './bench.js?v=physics1';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const pinned = document.documentElement.classList.contains('lens-pinned');
const narrow = matchMedia('(max-width:740px)');
const hero = document.querySelector('.hero');
const heroLens = createRenderer(document.querySelector('#hero-glass'));
const storyCanvas = document.querySelector('#story-glass');
const labCanvas = document.querySelector('#lab-glass');
const story = createBench(storyCanvas);
const lab = createBench(labCanvas);
const labStage = document.querySelector('.lab-stage');
const steps = [...document.querySelectorAll('.story-step')];
const nav = [...document.querySelectorAll('.scene-nav a')];
const study = [
  {name:'Фокус',geometry:'lens',material:'bk7',angle:0,height:0},
  {name:'Граница',geometry:'lens',material:'bk7',angle:8,height:-33},
  {name:'Спектр',geometry:'prism',material:'bk7',angle:0,height:0}
];

const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const visible = new Set();
const light={x:.15,y:.28,targetX:.15,targetY:.28};
let active=-1;
let storyStart=0;
let labStart=0;
let started;
let lastDraw;
let webFrame=0;
let needsLayout=true;
let heroProgress=0;
let storyModel;
let labModel;

function schedule() {
  if (!webFrame && !document.hidden) webFrame=requestAnimationFrame(draw);
}

function activateStudy(index) {
  if (index===active) return;
  active=index;
  const scene=study[active];
  storyModel=experiment(scene);
  story.setModel(storyModel);
  storyStart=performance.now();
  document.querySelector('#story-name').textContent=scene.name;
  document.querySelector('.story-mark').style.setProperty('--story-progress',((index+1)/study.length).toString());
  steps.forEach((node,i)=>node.classList.toggle('active',i===index));
  nav.forEach((link,i)=>{
    if (i===index) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
}

function updateLayout() {
  if (pinned) return;
  heroProgress=clamp(-hero.getBoundingClientRect().top / hero.offsetHeight,0,1);
  const readingLine=innerHeight*(narrow.matches ? .68 : .51);
  const index=steps.reduce((value,node,i)=>node.getBoundingClientRect().top<=readingLine ? i : value,0);
  activateStudy(index);
}

function switchPanel(panel,studyIndex) {
  const storyActive=visible.has(storyCanvas);
  visible.clear();
  if (panel===hero) visible.add(hero);
  if (panel?.contains(storyCanvas)) {
    visible.add(storyCanvas);
    if (!storyActive) storyStart=performance.now();
    activateStudy(studyIndex);
  }
  if (panel?.contains(labCanvas)) visible.add(labCanvas);
  schedule();
}

function drawHero(now,clock) {
  const elapsed=clamp(now-(lastDraw??now-16.7),0,40);
  const blend=1-Math.exp(-elapsed/95);
  light.x+=(light.targetX-light.x)*blend;
  light.y+=(light.targetY-light.y)*blend;
  lastDraw=now;
  const launch=1-(1-clamp((now-started)/1300,0,1))**4;
  const lift=reduce.matches ? 0 : (1-launch)*-.29+Math.sin(clock*1.3)*.035+heroProgress*.2;
  const yaw=reduce.matches ? .2 : clock*.53+heroProgress*2.25;
  const roll=reduce.matches ? 0 : clock*.33+heroProgress*1.2;
  heroLens.draw({
    x:light.x,y:light.y,stage:narrow.matches?.04:.86,material:0,refraction:.65,sequence:0,
    tilt:-.26,scale:(narrow.matches?.408:.407)*(reduce.matches?1:.68+.32*launch+heroProgress*.17),
    energy:reduce.matches?.22:.42+(1-launch)*.48+heroProgress*.42,
    time:clock,lift,yaw,roll
  });
  hero.style.setProperty('--orbit-angle',(roll*48)+'deg');
  hero.style.setProperty('--orbit-tilt',(58+Math.sin(yaw)*16)+'deg');
  hero.style.setProperty('--lift',(-lift*95)+'%');
}

function draw(now) {
  webFrame=0;
  started??=now;
  const clock=reduce.matches?0:(now-started)/1000;
  if (needsLayout) { updateLayout(); needsLayout=false; }
  if (visible.has(hero) || now===started) drawHero(now,clock);
  for (const [canvas,bench,start] of [[storyCanvas,story,storyStart],[labCanvas,lab,labStart]]) {
    if (!visible.has(canvas) && now!==started) continue;
    const progress=reduce.matches?1:clamp((now-start)/820,0,1);
    bench.draw(progress,clock);
  }
  if (visible.size && !reduce.matches) schedule();
}

const resize = new ResizeObserver(entries=>{
  for (const {target,contentRect} of entries) {
    if (target===hero) {
      const {width,height}=contentRect;
      const density=Math.min(devicePixelRatio||1,1.25,1152/Math.max(width,height));
      heroLens.canvas.width=Math.max(1,Math.round(width*density));
      heroLens.canvas.height=Math.max(1,Math.round(height*density));
    } else if (target===storyCanvas) story.resize();
    else lab.resize();
  }
  needsLayout=true;
  schedule();
});
const observer=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (isIntersecting) visible.add(target);
    else visible.delete(target);
  }
  schedule();
});
for (const element of [hero,storyCanvas,labCanvas]) {
  resize.observe(element);
  if (!pinned) observer.observe(element);
}
hero.addEventListener('pointermove',event=>{
  if (event.pointerType!=='mouse' || reduce.matches) return;
  const rect=hero.getBoundingClientRect();
  light.targetX=(event.clientX-rect.left)/rect.width*2-1;
  light.targetY=1-(event.clientY-rect.top)/rect.height*2;
  schedule();
},{passive:true});
function moved() {
  needsLayout=true;
  schedule();
}
if (pinned) {
  activateStudy(0);
  switchPanel(document.querySelector('[data-panel]:not([inert])'),Math.max(0,steps.findIndex(step=>!step.hidden)));
  document.addEventListener('lenschapter',event=>switchPanel(event.detail.panel,event.detail.study));
  document.addEventListener('lensprogress',event=>{
    if (event.detail===null) {
      visible.delete(hero);
      return;
    }
    heroProgress=event.detail;
    visible.add(hero);
    schedule();
  });
} else {
  addEventListener('scroll',moved,{passive:true});
}
addEventListener('resize',moved,{passive:true});
reduce.addEventListener('change',moved);
document.addEventListener('visibilitychange',moved);

const controls=document.querySelector('.control-panel');
const {height,angle,material,geometry}=controls.elements;
const refraction=document.querySelector('#refraction');
const incidence=document.querySelector('#incidence');
const measureLabel=document.querySelector('#measure-label');
const measureValue=document.querySelector('#measure-value');
const hint=document.querySelector('#bench-hint');
const legend=document.querySelector('#spectrum-legend');
const status=document.querySelector('#capture-status');
const decimal=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1});

function updateExperiment(replay=false) {
  const params={height:-height.valueAsNumber,angle:-angle.valueAsNumber,material:material.value,geometry:geometry.value};
  labModel=experiment(params);
  lab.setModel(labModel);
  if (replay) labStart=performance.now();
  document.querySelector('#height-value').textContent=height.value+' мм';
  document.querySelector('#angle-value').textContent=angle.value+'°';
  legend.hidden=geometry.value!=='prism';
  const {interfaces}=labModel.reference;
  incidence.textContent=interfaces.length?decimal.format(interfaces[0].incidence)+'°':'—';
  refraction.textContent=interfaces.length?decimal.format(interfaces[0].emergence)+'°':'—';
  measureLabel.textContent=geometry.value==='prism'?'Разнос лучей':'Фокус от центра';
  measureValue.textContent=geometry.value==='prism'
    ? (labModel.spread===null?'—':decimal.format(labModel.spread)+'°')
    : (labModel.focus?Math.round(labModel.focus[0])+' мм':'—');
  if (labModel.rays.some(ray=>ray.interfaces.some(surface=>surface.reflection))) {
    hint.textContent='Наклон привёл к полному внутреннему отражению: на этой границе луч остаётся в стекле.';
  } else if (!interfaces.length) {
    hint.textContent='Центральный луч проходит мимо стекла. Измените высоту или наклон.';
  } else if (geometry.value==='prism') {
    hint.textContent='Углы измерены у зелёного луча. Вставка увеличивает разницу направлений в 12 раз.';
  } else if (!labModel.focus) {
    hint.textContent='Углы центрального луча измерены от пунктирной нормали. Верните наклон и высоту к нулю, чтобы показать фокус.';
  } else {
    hint.textContent='Золотая метка показывает фокус лучей вблизи оси. Углы измерены от пунктирной нормали.';
  }
  lab.draw(1,0);
  schedule();
}
controls.addEventListener('input',event=>updateExperiment(event.target.type==='radio'));
controls.addEventListener('submit',event=>event.preventDefault());
controls.addEventListener('reset',()=>requestAnimationFrame(()=>updateExperiment(true)));
function moveBeam(event) {
  height.value=String(clamp(Math.round(-lab.position(event.clientY)),Number(height.min),Number(height.max)));
  updateExperiment();
}
labStage.addEventListener('pointerdown',event=>{
  if (event.button!==0) return;
  labStage.setPointerCapture(event.pointerId);
  moveBeam(event);
});
labStage.addEventListener('pointermove',event=>{
  if (labStage.hasPointerCapture(event.pointerId)) moveBeam(event);
});
labStage.addEventListener('keydown',event=>{
  const key=event.key;
  const direction={ArrowUp:1,ArrowDown:-1,ArrowLeft:-1,ArrowRight:1}[key];
  if (!direction) return;
  event.preventDefault();
  const field=key==='ArrowUp'||key==='ArrowDown'?height:angle;
  field.value=String(clamp(field.valueAsNumber+direction,Number(field.min),Number(field.max)));
  updateExperiment();
});
for (const card of document.querySelectorAll('.preset-card')) {
  card.addEventListener('click',()=>{
    for (const key of ['geometry','material','height','angle']) controls.elements[key].value=card.dataset[key];
    updateExperiment(true);
  });
}
let captureUrl;
document.querySelector('#capture').addEventListener('click',()=>{
  lab.draw(1,0);
  labCanvas.toBlob(blob=>{
    if (!blob) { status.textContent='Схему не удалось сохранить. Попробуйте ещё раз.'; return; }
    if (captureUrl) URL.revokeObjectURL(captureUrl);
    captureUrl=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=captureUrl;
    link.download='verloen-lens.png';
    link.textContent='Скачать схему PNG';
    status.replaceChildren(link);
    link.click();
  },'image/png');
});
updateExperiment();

const entrances=document.querySelectorAll('.intro,.story-step,.lab-head,.control-panel,.presets h2,.preset-card,.site-footer');
const entranceObserver=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue;
    entranceObserver.unobserve(target);
    if (!reduce.matches) target.animate([
      {transform:'translateY(25px) rotateX(8deg)',opacity:.42},
      {transform:'translateY(0) rotateX(0)',opacity:1}
    ],{duration:660,easing:'cubic-bezier(.13,.82,.19,1)'});
  }
},{threshold:.16});
entrances.forEach(element=>entranceObserver.observe(element));
