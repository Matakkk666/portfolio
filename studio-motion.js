(() => {
  const mobileMotion = matchMedia('(max-width:750px) and (prefers-reduced-motion:no-preference)');
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const running = new Set();
  let observer;
  function configure() {
    observer?.disconnect();
    for (const effect of running) effect.cancel();
    running.clear();
    if (!mobileMotion.matches) return;
    observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const image = target.matches('.tile-photo,.film-frame,.crop-frame,.macro-frame');
        const frames = image
          ? [{clipPath:'inset(0 0 9% 0)'},{clipPath:'inset(0)'}]
          : [{transform:'translateY(14px)',opacity:.68},{transform:'translateY(0)',opacity:1}];
        const effect = target.animate(frames,{duration:image ? 680 : 470,easing:'cubic-bezier(.16,.8,.24,1)'});
        running.add(effect);
        effect.onfinish = effect.oncancel = () => running.delete(effect);
      }
    }, {threshold:.12});
    document.querySelectorAll('.tile-photo,.film-frame,.crop-frame,.macro-frame,.feature-head h2,.tile-text h3,.author h2,.press-exhibit h3,.identity-copy p').forEach(el=>observer.observe(el));
  }
  mobileMotion.addEventListener('change',configure);
  configure();
})();
