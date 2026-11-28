if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting);
    visible.forEach(({target}, index) => {
      target.style.setProperty('--poster-delay', Math.min(index, 2) * 50 + 'ms');
      target.classList.add('on-screen');
      observer.unobserve(target);
    });
  }, {threshold: 0.08});

  document.querySelectorAll('.poster').forEach(poster => observer.observe(poster));
}
