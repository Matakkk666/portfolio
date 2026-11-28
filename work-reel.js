(() => {
  const shell = document.querySelector('.reel-shell');
  if (!shell) return;
  const track = shell.querySelector('.reel-track');
  const slides = [...track.children];
  const nav = shell.querySelector('.reel-nav');
  const play = nav.querySelector('[data-reel="play"]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let visible = false;
  const heldPointers = new Set();
  let timer;
  let direction = 1;
  const current = () => Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
  let destination = null;
  function go(index) {
    destination = index;
    track.scrollTo({left: index * track.clientWidth, behavior: motion.matches ? 'instant' : 'smooth'});
  }
  function schedule() {
    clearTimeout(timer);
    play.textContent = paused ? 'Автопоказ' : 'Пауза';
    if (paused || heldPointers.size || !visible || document.hidden || shell.querySelector('details[open]')) return;
    timer = setTimeout(() => {
      const index = current();
      if (index === slides.length - 1) direction = -1;
      if (index === 0) direction = 1;
      go(index + direction);
    }, 4000);
  }
  nav.hidden = false;
  nav.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.reel;
    if (action === 'play') paused = !paused;
    if (action === 'prev' || action === 'next') go(((destination ?? current()) + (action === 'next' ? 1 : -1) + slides.length) % slides.length);
    schedule();
  });
  let drag = null;
  let suppressClick = false;
  track.addEventListener('dragstart', event => {
    if (event.target.closest('.reel-photo')) event.preventDefault();
  });
  track.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.target.closest('.reel-photo')) return;
    suppressClick = false;
    destination = null;
    drag = {id:event.pointerId, x:event.clientX, left:track.scrollLeft, index:current(), moving:false};
  });
  window.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moving) {
      if (Math.abs(dx) < 6) return;
      drag.moving = true;
      track.classList.add('is-dragging');
      track.setPointerCapture(drag.id);
    }
    track.scrollLeft = drag.left - dx;
  });
  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const start = drag;
    drag = null;
    if (!start.moving) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const dx = start.x - event.clientX;
    let index = current();
    if (event.type === 'pointerup' && Math.abs(dx) >= Math.min(56, track.clientWidth * .12)) {
      index = start.index + Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / track.clientWidth));
    }
    if (track.hasPointerCapture(start.id)) track.releasePointerCapture(start.id);
    go(Math.max(0, Math.min(slides.length - 1, index)));
    track.classList.remove('is-dragging');
  }
  window.addEventListener('pointerup', finishDrag);
  track.addEventListener('pointercancel', finishDrag);
  track.addEventListener('click', event => {
    if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  track.addEventListener('scroll', () => {
    if (destination !== null && Math.abs(track.scrollLeft - destination * track.clientWidth) < 2) destination = null;
    schedule();
  }, {passive:true});
  shell.addEventListener('pointerdown', event => {
    heldPointers.add(event.pointerId);
    schedule();
  });
  function releasePointer(event) {
    if (heldPointers.delete(event.pointerId)) schedule();
  }
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  window.addEventListener('blur', () => { heldPointers.clear(); schedule(); });
  shell.addEventListener('pointermove', schedule, {passive:true});
  shell.addEventListener('keydown', schedule);
  shell.addEventListener('focusin', schedule);
  shell.addEventListener('toggle', schedule, true);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => { paused = motion.matches; schedule(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, {threshold:0.15}).observe(shell);
})();
