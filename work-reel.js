(() => {
  const shell = document.querySelector('.reel-shell');
  if (!shell) return;
  const track = shell.querySelector('.reel-track');
  const slides = [...track.children];
  const nav = shell.querySelector('.reel-nav');
  const play = nav.querySelector('[data-reel="play"]');
  const counter = nav.querySelector('output');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let visible = false;
  let hovered = false;
  let timer;
  let direction = 1;
  const current = () => Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
  function go(index) {
    track.scrollTo({left: index * track.clientWidth, behavior: motion.matches ? 'instant' : 'smooth'});
  }
  function schedule() {
    clearTimeout(timer);
    play.textContent = paused ? 'Автопоказ' : 'Пауза';
    if (paused || hovered || !visible || document.hidden || shell.contains(document.activeElement) || shell.querySelector('details[open]')) return;
    timer = setTimeout(() => {
      const index = current();
      if (index === slides.length - 1) direction = -1;
      if (index === 0) direction = 1;
      go(index + direction);
    }, 5800);
  }
  nav.hidden = false;
  nav.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.reel;
    if (action === 'play') paused = !paused;
    if (action === 'prev' || action === 'next') go((current() + (action === 'next' ? 1 : -1) + slides.length) % slides.length);
    schedule();
  });
  track.addEventListener('scroll', () => {
    counter.textContent = String(current()+1).padStart(2,'0') + ' / ' + String(slides.length).padStart(2,'0');
    schedule();
  }, {passive:true});
  shell.addEventListener('pointerenter', e => { hovered = e.pointerType === 'mouse'; schedule(); });
  shell.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  shell.addEventListener('focusin', schedule);
  shell.addEventListener('focusout', () => queueMicrotask(schedule));
  shell.addEventListener('toggle', schedule, true);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => { paused = motion.matches; schedule(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, {threshold:0.15}).observe(shell);
})();
