const strip = document.querySelector('.lens-scroll');
const screen = strip.querySelector('.lens-screen');
const main = strip.querySelector('main');
const panels = [...strip.querySelectorAll('[data-panel]')];
const detailPanel = strip.querySelector('#optics');
const studies = [...detailPanel.querySelectorAll('.story-step')];
const transitionPanels = new Set(strip.querySelectorAll('[data-transition]'));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const scenes = panels.flatMap(panel => panel === detailPanel
  ? studies.map(({id},index)=>({panel,index,anchor:id}))
  : [{panel,anchor:panel.id}]);

const clamp = (n,min=0,max=1) => Math.min(max,Math.max(min,n));
const ease = t => t*t*t*(10+t*(6*t-15));
const lastScene = scenes.length-1;
const settle = 0.00035;
let step = 1;
let frame = 0;
let current = -1;
let position = 0;
let target = 0;
let previousTime;
let wasStudying = false;

function show(panel,state,value) {
  const entering = state==='in';
  const amount = entering ? 1-value : value;
  const offset = amount * (entering ? 1 : -1);
  if (panel.dataset.position!==state) panel.dataset.position=state;
  panel.style.setProperty('--pose',`translate3d(${offset*16}vw,${offset*13}vh,0) rotateY(${offset*13}deg) scale(${1-amount*.18})`);
  panel.style.setProperty('--fade',1-amount);
}

function scrub(panel,index) {
  if (!transitionPanels.has(panel)) return;
  const start = index-.70;
  const end = Math.min(lastScene,index+.70);
  panel.dispatchEvent(new CustomEvent('lensscrub',{detail:clamp((position-start)/(end-start))}));
}

function paint(now) {
  frame = 0;
  // Continue between wheel events, using elapsed time to keep the response consistent.
  const elapsed = Math.max(0,now-(previousTime ?? now-16.7));
  previousTime = now;
  const remaining = target-position;
  position = reduce.matches || Math.abs(remaining)<settle
    ? target
    : position+remaining*(1-Math.exp(-elapsed/78));

  const start = Math.floor(position);
  const end = Math.min(lastScene,start+1);
  const fraction = position-start;
  const cross = ease(clamp((fraction-.06)/.88));
  const index = fraction<.5?start:end;
  const selected = scenes[index];
  const a = scenes[start].panel;
  const b = scenes[end].panel;
  const single = reduce.matches || a===b;

  for (const panel of panels) {
    const enabled = panel===selected.panel;
    if (panel.inert===enabled) panel.inert=!enabled;
    if (single && enabled) {
      if (panel.dataset.position!=='center') show(panel,'center',0);
      scrub(panel,index);
    } else if (!single && panel===a && cross<1) {
      show(panel,'out',cross);
      scrub(panel,start);
    } else if (!single && panel===b && cross>0) {
      show(panel,'in',cross);
      scrub(panel,end);
    } else if (panel.dataset.position!=='hidden') {
      panel.dataset.position='hidden';
    }
  }

  if (index!==current) {
    current=index;
    for (const study of studies) study.hidden=study.id!==selected.anchor;
    document.dispatchEvent(new CustomEvent('lenschapter',{detail:{panel:selected.panel,study:selected.index??0}}));
  }

  const studying = !reduce.matches && a===detailPanel && b===detailPanel && start!==end;
  if (studying || wasStudying) {
    const sweep = studying ? Math.sin(Math.PI*cross) : 0;
    detailPanel.style.setProperty('--study-fade',1-sweep);
    detailPanel.style.setProperty('--study-shift',(index===start?-1:1)*sweep*18+'px');
    wasStudying=studying;
  }
  screen.style.setProperty('--wash',single ? 0 : Math.sin(Math.PI*cross)*.26);

  const hero = a===panels[0] && (single ? a===selected.panel : cross<1);
  document.dispatchEvent(new CustomEvent('lensprogress',{detail:hero?clamp(position):null}));
  if (position!==target) queue();
  else previousTime=undefined;
}

function queue() {
  if (!frame) frame=requestAnimationFrame(paint);
}

function syncScroll() {
  target=clamp(window.scrollY/step,0,lastScene);
  queue();
}

function measure() {
  const oldPosition=target;
  step=Math.round(Math.max(420,Math.min(960,screen.clientHeight*1.02)));
  strip.style.setProperty('--track',step*lastScene+'px');
  if (oldPosition>0) window.scrollTo({top:oldPosition*step,behavior:'instant'});
  syncScroll();
}

function go(index,instant=false) {
  const next=clamp(index,0,lastScene);
  const jump=instant||reduce.matches;
  window.scrollTo({top:next*step,behavior:jump?'instant':'smooth'});
  if (jump) position=target=next;
  queue();
}

function anchorIndex(hash) {
  if (hash==='#optics') return scenes.findIndex(scene=>scene.panel===detailPanel);
  return scenes.findIndex(scene=>scene.anchor && '#'+scene.anchor===hash);
}

strip.addEventListener('click',event=>{
  if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link=event.target.closest('a[href^="#"]');
  if (!link) return;
  const hash=link.getAttribute('href');
  const index=anchorIndex(hash);
  if (index<0) return;
  event.preventDefault();
  history.replaceState(null,'',hash);
  main.focus({preventScroll:true});
  go(index);
});

addEventListener('keydown',event=>{
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
      event.target.closest('button,input,summary,.lab-stage')) return;
  const index=Math.round(target);
  const jump={PageDown:index+1,PageUp:index-1,Home:0,End:lastScene}[event.key];
  if (jump===undefined) return;
  event.preventDefault();
  go(jump);
});
addEventListener('hashchange',()=>{
  const index=anchorIndex(location.hash);
  if (index>=0) go(index,true);
});
addEventListener('scroll',syncScroll,{passive:true});
addEventListener('resize',measure,{passive:true});
reduce.addEventListener('change',queue);
document.documentElement.classList.add('lens-pinned');
measure();
const initial=anchorIndex(location.hash);
if (initial>=0) go(initial,true);
else position=target;
cancelAnimationFrame(frame);
paint(performance.now());
