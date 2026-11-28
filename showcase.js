const shot = document.querySelector('#collection-shot');
const collections = document.querySelectorAll('[data-collection]');
for (const button of collections) {
  button.addEventListener('click', () => {
    const model = button.dataset.collection;
    shot.src = 'projects/mora/' + model + '.webp';
    shot.alt = model === 'lino' ? 'Оливковая кухня Lino' : 'Терракотовая кухня Argilla';
    for (const option of collections) option.setAttribute('aria-pressed', String(option === button));
  });
}
const range = document.querySelector('#paint-range');
const paint = document.querySelector('.paint');
range.addEventListener('input', () => paint.style.setProperty('--cut', range.value + '%'));
