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
        const image = target.matches('.tile-photo,.film-frame,.crop-frame,.macro-frame,.sample-cover');
        const frames = image
          ? [{clipPath:'inset(0 0 9% 0)'},{clipPath:'inset(0)'}]
          : [{transform:'translateY(14px)',opacity:.68},{transform:'translateY(0)',opacity:1}];
        const step = target.closest('.process-steps');
        const delay = step ? Array.from(step.children).indexOf(target) * 55 : 0;
        const effect = target.animate(frames,{
          duration:image ? 620 : 420,
          delay,
          fill:'backwards',
          easing:'cubic-bezier(.16,.8,.24,1)'
        });
        running.add(effect);
        effect.onfinish = effect.oncancel = () => running.delete(effect);
      }
    }, {threshold:.12});
    const targets = [
      '.tile-photo', '.film-frame', '.crop-frame', '.macro-frame', '.feature-head h2',
      '.tile-text h3', '.author h2', '.press-exhibit h3', '.identity-copy p',
      '.casebook > h2', '.sample-cover', '.commission-title > h2', '.landing-price',
      '.process-panel > h2', '.process-steps > details', '#series-title',
      '.index-heading', '.reel-shell', '.tish-intro', '.finale-story', '.studio-contact'
    ];
    document.querySelectorAll(targets.join(',')).forEach(element => observer.observe(element));
  }
  mobileMotion.addEventListener('change',configure);
  configure();
})();
