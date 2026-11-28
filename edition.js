const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !motionPreference.matches) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveals.unobserve(entry.target);
    }
  }, {threshold: .09});
  document.querySelectorAll('.note-art,.project .cover,.method-notes article,.method-image,.workbench,.routes>a,.ticket-study').forEach(el => reveals.observe(el));
}

const strip = document.querySelector('#live-shows');
if (strip) {
  const picker = document.querySelector('#case-film');
  function showFilm() {
    const film = picker.value;
    const title = picker.selectedOptions[0].textContent;
    const photo = document.querySelector('#case-frame');
    photo.src = 'assets/film-' + film + '.webp';
    photo.alt = 'Кадр фильма «' + title + '»';
    const link = document.createElement('a');
    link.href = 'view.html?site=smena&film=' + encodeURIComponent(film);
    link.textContent = 'Выбрать сеанс · ' + title;
    strip.replaceChildren(link);
  }
  picker.addEventListener('change', showFilm);
  showFilm();
}
