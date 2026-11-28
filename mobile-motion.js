(() => {
  const enabled = matchMedia('(max-width: 760px) and (prefers-reduced-motion: no-preference)');
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const shelf = document.querySelector('.shelf-track');
  const covers = shelf ? [...shelf.querySelectorAll('.folio-cover')] : [];
  const pictures = [
    '.projects:not(.list) .project .cover', '.note-art', '.case-cover > img', '.study-plates',
    '.routes img', '.hero > img', '.poster-image', '.film-intro img', '.arrival > img',
    '.field-cover img', '.house-image img', '.edition-still', '.piece-lead img',
    '.case-photo', '.plate-view', '.atelier img'
  ].join(',');
  const running = new Set();
  let observer, frame = 0;

  function reveal(entries) {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const isPicture = target.matches(pictures);
      const keyframes = isPicture
        ? [{clipPath:'inset(8% 0 19% 0)',scale:'1.035'}, {clipPath:'inset(0)',scale:'1'}]
        : [{translate:'0 21px',clipPath:'inset(-.25em -1em 45% -1em)'}, {translate:'0 0',clipPath:'inset(-.25em -1em -.25em -1em)'}];
      const effect = target.animate(keyframes, {
        duration:isPicture ? 760 : 580, easing:'cubic-bezier(.17,.8,.24,1)'
      });
      running.add(effect);
      effect.onfinish = effect.oncancel = () => running.delete(effect);
    }
  }

  // The focus of the shelf follows the user's finger, even between snap points.
  function projectFocus() {
    frame = 0;
    const viewport = shelf.getBoundingClientRect();
    const firstCenter = viewport.left + covers[0].offsetWidth / 2;
    const positions = covers.map(cover => {
      const bounds = cover.getBoundingClientRect();
      return Math.max(-1, Math.min(1, (bounds.left + bounds.width / 2 - firstCenter) / bounds.width));
    });
    covers.forEach((cover, i) => {
      const position = positions[i];
      cover.style.setProperty('--cover-shift', (position * -9) + 'px');
      cover.style.setProperty('--cover-scale', 1.055 + .06 * Math.abs(position));
      cover.style.setProperty('--name-shift', (position * 14) + 'px');
    });
  }
  function queueFocus() {
    if (!frame) frame = requestAnimationFrame(projectFocus);
  }
  function configure() {
    observer?.disconnect();
    running.forEach(effect => effect.cancel());
    running.clear();
    cancelAnimationFrame(frame);
    frame = 0;
    shelf?.removeEventListener('scroll', queueFocus);
    window.removeEventListener('resize', queueFocus);
    if (!enabled.matches) return;
    observer = new IntersectionObserver(reveal, {threshold:.12});
    document.querySelectorAll('main h1, main h2, .project .caption h3, .notes-grid h3, ' + pictures).forEach(element => {
      if (!element.closest('.shelf-track,dialog,[hidden],iframe')) observer.observe(element);
    });
    if (covers.length) {
      shelf.addEventListener('scroll',queueFocus,{passive:true});
      window.addEventListener('resize',queueFocus);
      queueFocus();
    }
  }
  enabled.addEventListener('change',configure);
  configure();
})();
