const programs = {
  shine: ['Восстановительная полировка','Начните с осмотра лака и тестовой полировки. Так мастер увидит, какие следы можно убрать.'],
  protect: ['Защита кузова','Сначала удаляем загрязнения с лака. Затем подбираем покрытие с учётом условий хранения и частоты моек.'],
  cabin: ['Детейлинг салона','Укажите мастеру материалы обивки и проблемные зоны, чтобы подобрать средства для каждого участка.']
};
const split = document.querySelector('#split');
split.addEventListener('input', () => document.querySelector('.compare').style.setProperty('--boundary', split.value + '%'));
document.querySelector('#goal').addEventListener('change', event => {
  const [title,description] = programs[event.target.value];
  document.querySelector('#recommend').textContent = title;
  document.querySelector('#why').textContent = description;
});

const zoom = document.querySelector('#zoom');
zoom.addEventListener('click', () => {
  const magnified = document.querySelector('.compare').classList.toggle('magnified');
  zoom.setAttribute('aria-pressed', String(magnified));
  zoom.textContent = magnified ? 'Вернуть общий кадр' : 'Увеличить блик ×2';
});
