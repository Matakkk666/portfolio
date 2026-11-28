const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $one = selector => document.querySelector(selector);
function animateElement(el, frames, duration = 750) {
  if (reduced.matches || !el.animate) return;
  el.getAnimations().forEach(a => a.cancel());
  el.animate(frames, {duration, easing:'cubic-bezier(.19,.85,.22,1)'});
}
function choices(selector, change) {
  const group=$one(selector);
  const buttons=group.querySelectorAll('button');
  group.hidden=false;
  buttons.forEach(button=>button.addEventListener('click',()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    change(button);
  }));
}
const canvas=$one('#plan-canvas');
if (canvas && canvas.getContext('2d')) {
  const range=$one('#split'), panel=$one('.compare');
  canvas.hidden=false;
  $one('.split-line').hidden=false;
  $one('.compare-tool').hidden=false;
  function divide() {
    panel.style.setProperty('--split',range.value+'%');
    $one('output[for="split"]').textContent=range.value+'%';
  }
  function building(id) {
    const d=dossiers.find(item=>item.id===id);
    renderPlan(canvas,d,'route');
    $one('#plan-photo').src='assets/'+d.photo+'.webp';
    $one('#plan-photo').alt=d.alt;
    $one('#building-name').textContent=d.name;
    $one('#building-story').textContent=d.texts[0];
    $one('#building-page').href='view.html?site=forma&page=case&from=notes&p='+id;
  }
  choices('[aria-label="Выбор здания"]',button=>building(button.dataset.building));
  range.addEventListener('input',divide);
  let drag=null;
  function follow(event) {
    const rect=panel.getBoundingClientRect();
    range.value=Math.round(100*Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)));divide();
  }
  panel.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag=e.pointerId;panel.setPointerCapture(drag);follow(e);});
  panel.addEventListener('pointermove',e=>{if(e.pointerId===drag)follow(e);});
  panel.addEventListener('lostpointercapture',()=>{drag=null;});
  building('courtyard');divide();
}
const zoom=$one('#zoom');
if(zoom) {
  const sample=$one('.sample'),photo=$one('#material-photo');
  zoom.hidden=false;
  function magnify(on) {
    sample.classList.toggle('closeup',on);
    zoom.setAttribute('aria-pressed',String(on));
    zoom.textContent=on?'Показать целиком':'Рассмотреть ближе';
  }
  zoom.onclick=()=>magnify(zoom.getAttribute('aria-pressed')!=='true');
  choices('[aria-label="Выбор материала"]',button=>{
    const id=button.dataset.piece, item=collection[id];
    magnify(false);
    photo.src='assets/'+item.image+'.webp';photo.alt=item.type+' '+item.name;
    $one('#piece-name').textContent=item.name;
    $one('#piece-story').textContent=item.story;
    $one('#piece-page').href='view.html?site=objet&item='+id;
    animateElement(sample,[{clipPath:'inset(0 0 0 65%)'},{clipPath:'inset(0)'}],620);
  });
}

const sheet = $one('.study-sheet');
if (sheet && $one('#study-plan').getContext('2d')) {
  renderPlan($one('#study-plan'), dossiers[0], 'route');
  choices('[aria-label="Композиция страницы"]', button => {
    const spread = button.dataset.layout === 'spread';
    sheet.dataset.mode = button.dataset.layout;
    sheet.querySelector('.study-plan').hidden = !spread;
    $one('#study-label').textContent = spread ? 'Что даёт разворот с планом' : 'Что даёт крупный кадр';
    $one('#study-reason').textContent = spread
      ? 'План объясняет разрыв между крыльями дома. Взгляд переходит от оливы на фото к точке в конце маршрута. За эту ясность приходится отдать чертежу половину кадра.'
      : 'Сначала замечаешь дерево и свет на известняке. Где вход и как два крыла соединяются за деревом, по одной фотографии понять трудно.';
    animateElement(sheet.querySelector('.study-plates'), [{opacity:.6,transform:'translateY(9px)'},{opacity:1,transform:'none'}],420);
  });
}

const track = $one('#covers');
if (track) {
  const covers = [...track.querySelectorAll('.folio-cover')];
  const controls = $one('.shelf-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const status = controls.querySelector('.shelf-status');
  controls.hidden = false;

  function stops() {
    const start = covers[0].getBoundingClientRect().left;
    const end = track.scrollWidth - track.clientWidth;
    return covers.map(cover => Math.min(end, cover.getBoundingClientRect().left - start));
  }
  function current() {
    const points = stops();
    return points.reduce((closest, point, i) =>
      Math.abs(point - track.scrollLeft) < Math.abs(points[closest] - track.scrollLeft) ? i : closest, 0);
  }
  function show(index) {
    track.scrollTo({left:stops()[index], behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  function refresh() {
    const index = current();
    const name = covers[index].dataset.name;
    const label = (index + 1) + ' из ' + covers.length + ' · ' + name;
    if (status.textContent !== label) status.textContent = label;
    previous.disabled = index === 0;
    next.disabled = index === covers.length - 1;
  }
  for (const button of [previous,next]) {
    button.addEventListener('click', () => show(Math.max(0,Math.min(covers.length - 1,current() + Number(button.dataset.step)))));
  }
  track.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = current();
    const targets = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:covers.length-1};
    if (!Object.hasOwn(targets,event.key)) return;
    event.preventDefault();
    const to = Math.max(0,Math.min(covers.length-1,targets[event.key]));
    covers[to].focus({preventScroll:true});
    show(to);
  });

  let gesture = null;
  let ignoreClick = false;
  track.addEventListener('pointerdown', event => {
    ignoreClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    gesture = {id:event.pointerId,x:event.clientX,left:track.scrollLeft,index:current()};
  });
  track.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id || event.buttons !== 1) return;
    const delta = event.clientX - gesture.x;
    if (!ignoreClick && Math.abs(delta) < 7) return;
    if (!ignoreClick) {
      track.setPointerCapture(event.pointerId);
      track.classList.add('dragging');
      ignoreClick = true;
    }
    track.scrollLeft = gesture.left - delta;
  });
  function finish(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const delta = gesture.x - event.clientX;
    let to = current();
    if (to === gesture.index && Math.abs(delta) > 42 && event.type === 'pointerup') {
      to = Math.max(0,Math.min(covers.length-1,to + Math.sign(delta)));
    }
    gesture = null;
    if (ignoreClick) {
      track.classList.remove('dragging');
      show(to);
    }
  }
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  track.addEventListener('click', event => {
    if (ignoreClick && event.detail) event.preventDefault();
    ignoreClick = false;
  },true);
  track.addEventListener('scroll',refresh,{passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(track);
  refresh();
}
