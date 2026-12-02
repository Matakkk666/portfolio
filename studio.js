const plate = document.querySelector('#hero-plate');
const canvas = document.querySelector('#hero-plan');
const toggle = document.querySelector('.plate-tools');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ctx = canvas.getContext('2d');
if (ctx) {
  const building = dossiers[0];
  ctx.strokeStyle = '#d4e3ed';
  ctx.lineWidth = 2.5;
  for (const [x,y,w,h] of building.zones) {
    ctx.fillStyle = '#7d9ec63d';
    ctx.fillRect(x,y,w,h);
    ctx.strokeRect(x,y,w,h);
    ctx.strokeRect(x+5,y+5,w-10,h-10);
  }
  // Fixtures, openings and dimension lines belong to the same courtyard study.
  function line(points,color='#bed6e6',width=1) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
  }
  function box(x,y,w,h) { ctx.strokeStyle='#b9d1e0'; ctx.lineWidth=1; ctx.strokeRect(x,y,w,h); }
  for(const x of [193,290,389,485]) {
    line([[x,43],[x,21]],'#a3bacf'); line([[x-3,33],[x+3,27]]);
  }
  line([[193,30],[485,30]]);
  ctx.font='10px monospace'; ctx.fillStyle='#e2eaf0';
  ctx.fillText('3 600',225,25);ctx.fillText('3 600',322,25);ctx.fillText('3 600',420,25);
  for(const x of [263,341,411]) {line([[x,60],[x,97]]);line([[x,114],[x,124]]);}
  for(const x of [209,283,359]) {box(x,67,35,24);box(x+3,70,8,17);}
  for(const y of [104,199,260]) {line([[60,y],[106,y]]);line([[130,y],[186,y]]);}
  box(69,68,24,18);box(141,68,33,18);box(434,218,22,47);box(482,219,23,47);
  box(439,153,54,25);
  for(const x of [447,466,485]) {box(x,145,8,6);box(x,181,8,6);}
  for(let x=208;x<395;x+=10)line([[x,130],[x,140]],'#a2b9c9');
  const olive=[294,199];
  ctx.beginPath();ctx.arc(...olive,25,0,2*Math.PI);ctx.strokeStyle='#a3c8af';ctx.lineWidth=1;ctx.stroke();
  for(let i=0;i<10;i++){const angle=i*Math.PI/5;line([olive,[294+Math.cos(angle)*20,199+Math.sin(angle)*20]],'#9dbca466');}
  ctx.fillStyle='#d0dbe0';ctx.fillText('ДВОР',280,240);ctx.fillText('ТЕРРАСА',331,151);
  ctx.fillText('ГОСТИНАЯ',440,287);
  line([[430,325],[530,325]]);for(const x of [430,480,530])line([[x,321],[x,329]]);
  ctx.fillText('0',429,345);ctx.fillText('5 м',512,345);
  ctx.beginPath();
  building.route.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = '#ffd384';
  ctx.setLineDash([7,5]); ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
  for (const [x,y] of [building.route[0],building.route.at(-1)]) {
    ctx.beginPath(); ctx.arc(x,y,7,0,2*Math.PI); ctx.fillStyle='#ffd384'; ctx.fill();
  }
  let manual = false;
  let pending = false;
  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { inView=entries[0].isIntersecting; if (inView) scrollReveal(); }).observe(plate);
  }
  function scrollReveal() {
    pending = false;
    if (manual || reduced.matches) return;
    const scene = plate.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight - scene.top) / (innerHeight + scene.height)));
    plate.style.setProperty('--split', (90 - progress * 80) + '%');
  }
  addEventListener('scroll', () => {
    if (!pending && !manual && inView) {pending = true; requestAnimationFrame(scrollReveal);}
  }, {passive:true});
  addEventListener('resize',scrollReveal);
  toggle.hidden = false;
  toggle.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    manual=true;
    const plan=button.dataset.projection==='plan';
    plate.classList.toggle('full-plan',plan);
    plate.classList.toggle('full-photo',!plan);
    plate.style.setProperty('--split',plan ? '-12%' : '112%');
    toggle.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  }));
  scrollReveal();
}
document.querySelector('#case-film').addEventListener('change', e => {
  document.querySelector('#film-caption').textContent = e.target.selectedOptions[0].textContent;
});
document.addEventListener('click', event => {
  const link = event.target.closest('a[href*="view.html?site="]');
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const keyboard = event.detail === 0;
  if (!keyboard) link.classList.add('return-focus');
  const slug = new URL(link.href).searchParams.get('site');
  const section = link.closest('[id]')?.id;
  try { sessionStorage.setItem('verloen-return',JSON.stringify({slug,section,keyboard,offset:scrollY,href:link.getAttribute('href')})); } catch {}
});
function restoreProject() {
  if (!location.hash.startsWith('#project-')) return;
  const slug = location.hash.slice(9);
  let saved;
  try {saved = JSON.parse(sessionStorage.getItem('verloen-return'));} catch {}
  const target = saved?.slug === slug ? [...document.links].find(a => a.getAttribute('href') === saved.href) : null;
  const fallback = document.getElementById('project-'+slug);
  const focus = target || fallback;
  if (!focus) return;
  requestAnimationFrame(() => {
    if (target && Number.isFinite(saved.offset)) window.scrollTo(0,saved.offset);
    else focus.scrollIntoView({block:'center'});
    focus.classList.toggle('return-focus', !(target && saved.keyboard));
    focus.focus({preventScroll:true});
  });
}
// Keyboard interaction restores the normal focus indicator immediately.
document.addEventListener('keydown', () => {
  document.querySelectorAll('.return-focus').forEach(el => el.classList.remove('return-focus'));
}, true);
window.addEventListener('pageshow',restoreProject);
window.addEventListener('hashchange',restoreProject);

const demonstrations = [...document.querySelectorAll('.archive-demo')];
for (const panel of demonstrations) {
  panel.addEventListener('toggle', () => {
    if (!panel.open) { panel.querySelector('iframe')?.remove(); return; }
    for (const other of demonstrations) if (other !== panel) other.open = false;
    if (panel.querySelector('iframe')) return;
    const frame = document.createElement('iframe');
    frame.src = panel.dataset.page;
    frame.title = panel.querySelector('summary').textContent;
    panel.append(frame);
  });
}

const tishScreens = document.querySelector('.tish-screens');
if (tishScreens) {
  const resizeScreen = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      if (contentRect.width) target.firstElementChild.style.transform = 'scale(' + contentRect.width / Number(target.dataset.width) + ')';
    }
  });
  tishScreens.querySelectorAll('.tish-window').forEach(screen => resizeScreen.observe(screen));
  const frames = [...tishScreens.querySelectorAll('iframe')];
  let driver = frames[0];
  let selectedPage = 'index';
  let position = 0;
  let pending = 0;
  const observations = new Map();
  function stops(frame) {
    const doc = frame.contentDocument;
    if (!doc?.body || !doc.URL.endsWith('/' + selectedPage + '.html')) return null;
    const win = frame.contentWindow;
    const end = Math.max(0, doc.scrollingElement.scrollHeight - win.innerHeight);
    const selector = selectedPage === 'index' ? 'main > section[id]:not(#top)' : '.house-comparison, .house-table tbody tr';
    return [0, ...Array.from(doc.querySelectorAll(selector), el =>
      Math.min(end, Math.max(0, el.getBoundingClientRect().top + win.scrollY))
    ), end];
  }
  function repaint() {
    for (const frame of frames) {
      if (frame === driver) continue;
      const points = stops(frame);
      if (!points) continue;
      const at = Math.min(points.length - 2, Math.floor(position));
      const y = points[at] + (points[at+1] - points[at]) * (position-at);
      frame.contentWindow.scrollTo({top:y,behavior:'instant'});
    }
  }
  function readPosition() {
    const points = stops(driver);
    if (!points || !points.at(-1)) return;
    const y = Math.max(0, driver.contentWindow.scrollY);
    let i = 0;
    while (i < points.length-2 && y >= points[i+1]) i++;
    position = y >= points.at(-1)-1 ? points.length-1 :
      i + (y-points[i]) / Math.max(1, points[i+1]-points[i]);
    repaint();
  }
  const attached = new WeakSet();
  function attach(frame) {
    const win = frame.contentWindow, doc = frame.contentDocument;
    if (!doc?.body || doc.URL === 'about:blank' || attached.has(doc)) return;
    attached.add(doc);
    for (const event of ['pointerdown','touchstart','wheel','keydown']) {
      win.addEventListener(event, () => { driver = frame; }, {capture:true,passive:true});
    }
    // Keep both previews on the selected page while scrolling through it.
    doc.addEventListener('click', e => { if (e.target.closest('a,button,input,select')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    win.addEventListener('scroll', () => {
      if (frame !== driver || pending) return;
      pending = requestAnimationFrame(() => { pending = 0; readPosition(); });
    }, {passive:true});
    observations.get(frame)?.disconnect();
    const resize = new ResizeObserver(() => repaint());
    resize.observe(doc.body);
    observations.set(frame,resize);
    repaint();
  }
  for (const frame of frames) {
    frame.addEventListener('load', () => attach(frame));
    attach(frame);
  }
  const board = tishScreens.closest('.tish-board');
  board.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    button.parentElement.querySelectorAll('button').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    if (button.dataset.format) {
      tishScreens.dataset.selected = button.dataset.format;
    } else {
      selectedPage = button.dataset.sheet;
      position = 0;
      cancelAnimationFrame(pending);
      pending = 0;
      for (const frame of frames) frame.src = 'projects/tish/' + button.dataset.sheet + '.html';
    }
  });
}

const copyMail = document.querySelector('#copy-mail');
if (copyMail) {
  const address = document.querySelector('.contact-mail');
  const result = document.querySelector('.copy-result');
  copyMail.hidden = false;
  copyMail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      result.textContent = 'Адрес скопирован';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(address);
      selection.removeAllRanges();
      selection.addRange(range);
      result.textContent = 'Адрес выделен. Скопируйте его через меню устройства.';
    }
  });
}

const processSteps = document.querySelectorAll('.process-steps details');
if (processSteps.length) {
  const wideProcess = matchMedia('(min-width: 701px)');
  function setProcessLayout(event) {
    processSteps.forEach(step => { step.open = event.matches; });
  }
  setProcessLayout(wideProcess);
  wideProcess.addEventListener('change', setProcessLayout);
}
