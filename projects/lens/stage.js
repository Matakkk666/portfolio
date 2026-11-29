const strip = document.querySelector('.lens-scroll');
const screen = strip.querySelector('.lens-screen');
const panels = [...strip.querySelectorAll('[data-panel]')];
const controls = strip.querySelector('.scene-controls');
const indicator = controls.querySelector('#scene-progress');
const name = controls.querySelector('#scene-label');
const previous = controls.querySelector('[data-change="-1"]');
const next = controls.querySelector('[data-change="1"]');
const chapters = ['ray','surface','spectrum'];
const detailPanel = strip.querySelector('#optics');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const scenes = panels.flatMap(panel => panel === detailPanel
  ? chapters.map((id,index)=>({panel,index,anchor:id,title:panel.querySelector('#'+id+' h3').textContent}))
  : [{panel,anchor:panel.id,title:panel.dataset.panel}]);

const clamp = (x,min=0,max=1) => Math.min(max,Math.max(min,x));
const ease = t => t*t*(3-2*t);
let step = 1;
let frame = 0;
let current = -1;

function show(panel,state,value=0) {
  const styles = {
    out:[-18*value,-14*value,-14*value,1-.20*value,1-value],
    in:[17*(1-value),16*(1-value),14*(1-value),.80+.20*value,value],
    center:[0,0,0,1,1]
  };
  const [x,y,angle,scale,opacity] = styles[state];
  panel.dataset.position=state;
  panel.style.setProperty('--pose',`translate3d(${x}vw,${y}vh,0) rotateY(${angle}deg) scale(${scale})`);
  panel.style.setProperty('--fade',opacity);
}

function paint() {
  frame=0;
  const p=clamp(-strip.getBoundingClientRect().top/step,0,scenes.length-1);
  const start=Math.floor(p),end=Math.min(scenes.length-1,start+1);
  const fraction=p-start;
  const cross=ease(clamp((fraction-.16)/.68));
  const index=fraction<.5?start:end;
  const selected=scenes[index];
  const a=scenes[start].panel,b=scenes[end].panel;
  for (const panel of panels) {
    const enabled=panel===selected.panel;
    if (panel.inert===enabled) panel.inert=!enabled;
    if (reduce.matches || a===b) {
      if (enabled) show(panel,'center');
      else panel.dataset.position='hidden';
    } else if (panel===a && cross<1) show(panel,'out',cross);
    else if (panel===b && cross>0) show(panel,'in',cross);
    else panel.dataset.position='hidden';
  }

  if (index!==current) {
    current=index;
    name.textContent=selected.title;
    previous.disabled=index===0;
    next.disabled=index===scenes.length-1;
    for (const item of detailPanel.querySelectorAll('.story-step')) item.hidden=item.id!==selected.anchor;
    document.dispatchEvent(new CustomEvent('lenschapter',{detail:{panel:selected.panel,study:selected.index??0}}));
  }
  const studying=a===detailPanel && b===detailPanel && end!==start;
  const sweep=studying && !reduce.matches?Math.sin(Math.PI*cross):0;
  detailPanel.style.setProperty('--study-fade',1-.72*sweep);
  detailPanel.style.setProperty('--study-shift',(index===start?-1:1)*sweep*26+'px');

  const local=clamp((p-index+.44)/.88);
  for (const panel of new Set([a,b])) {
    if (!panel.matches('[data-transition]')) continue;
    const at=panel===a?start:end;
    panel.dispatchEvent(new CustomEvent('lensscrub',{detail:clamp((p-at+.48)/.96)}));
  }
  indicator.value=p/(scenes.length-1);
  screen.style.setProperty('--wash',reduce.matches ? 0 : Math.sin(Math.PI*cross)*.36);
  document.dispatchEvent(new CustomEvent('lensprogress',{detail:local}));
}

function queue() {
  if (!frame) frame=requestAnimationFrame(paint);
}

function measure() {
  const oldPosition=clamp(-strip.getBoundingClientRect().top/step,0,scenes.length-1);
  step=Math.max(400,Math.min(830,screen.clientHeight*.82));
  strip.style.setProperty('--track',step*(scenes.length-1)+'px');
  if (oldPosition>.05) window.scrollTo({top:oldPosition*step,behavior:'instant'});
  queue();
}

function go(index,instant=false) {
  window.scrollTo({top:clamp(index,0,scenes.length-1)*step,behavior:instant||reduce.matches?'instant':'smooth'});
}

function anchorIndex(hash) {
  if (hash==='#optics') return scenes.findIndex(scene=>scene.panel===detailPanel);
  return scenes.findIndex(scene=>scene.anchor && '#'+scene.anchor===hash);
}

controls.addEventListener('click',event=>{
  const button=event.target.closest('[data-change]');
  if (button) go(current+Number(button.dataset.change));
});

strip.addEventListener('click',event=>{
  if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link=event.target.closest('a[href^="#"]');
  if (!link) return;
  const index=anchorIndex(link.getAttribute('href'));
  if (index<0) return;
  event.preventDefault();
  history.replaceState(null,'',link.getAttribute('href'));
  previous.disabled=false;
  next.disabled=false;
  (index===scenes.length-1?previous:next).focus({preventScroll:true});
  go(index);
});

addEventListener('keydown',event=>{
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
      event.target.closest('button,input,summary,.lab-stage,.scene-contents')) return;
  const jump={PageDown:current+1,PageUp:current-1,Home:0,End:scenes.length-1}[event.key];
  if (jump===undefined) return;
  event.preventDefault();
  go(jump);
});
addEventListener('hashchange',()=>{
  const index=anchorIndex(location.hash);
  if (index>=0) go(index,true);
});
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',measure,{passive:true});
reduce.addEventListener('change',queue);
document.documentElement.classList.add('lens-pinned');
controls.hidden=false;
measure();
const initial=anchorIndex(location.hash);
if (initial>=0) go(initial,true);
paint();
