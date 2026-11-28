const programs = {
  shine: ['Восстановительная полировка','Начните с осмотра лака и тестовой полировки. Так мастер увидит, какие следы можно убрать.'],
  protect: ['Защита кузова','Сначала удаляем загрязнения с лака. Затем подбираем покрытие с учётом условий хранения и частоты моек.'],
  cabin: ['Детейлинг салона','Укажите мастеру материалы обивки и проблемные зоны, чтобы подобрать средства для каждого участка.']
};
const split = document.querySelector('#split');
split.addEventListener('input', () => document.querySelector('.compare').style.setProperty('--boundary', split.value + '%'));
const rates = {shine:[14900,'1–2 дня'], protect:[21500,'1–2 дня'], cabin:[10500,'6–9 часов']};
const sizes = {car:1, suv:1.22, large:1.38};
const goal = document.querySelector('#goal');
const size = document.querySelector('#body-size');
const price = document.querySelector('#care-price');
const time = document.querySelector('#care-time');
const download = document.querySelector('#care-download');

if (size && price && time && download) {
  function updateEstimate() {
    const [title, description] = programs[goal.value];
    const [rate, duration] = rates[goal.value];
    const estimate = Math.round(rate * sizes[size.value] / 100) * 100;
    document.querySelector('#recommend').textContent = title;
    document.querySelector('#why').textContent = description;
    price.textContent = 'от ' + estimate.toLocaleString('ru-RU') + ' ₽';
    time.textContent = duration;
  }

  goal.addEventListener('change', updateEstimate);
  size.addEventListener('change', updateEstimate);
  document.querySelectorAll('[data-care]').forEach(link => {
    link.addEventListener('click', () => {
      goal.value = link.dataset.care;
      updateEstimate();
    });
  });
  download.hidden = false;
  download.addEventListener('click', () => {
    const summary = [
      'LAK / LAB · Предварительный расчёт',
      programs[goal.value][0],
      size.selectedOptions[0].textContent,
      'Стоимость ' + price.textContent,
      'Ориентир по времени: ' + time.textContent,
      '',
      'Демонстрационный расчёт Verloen. Стоимость работ зависит от осмотра.'
    ].join('\n');
    const url = URL.createObjectURL(new Blob([summary], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lak-lab-raschet.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  updateEstimate();
} else {
  goal.addEventListener('change', () => {
    const [title, description] = programs[goal.value];
    document.querySelector('#recommend').textContent = title;
    document.querySelector('#why').textContent = description;
  });
}

const zoom = document.querySelector('#zoom');
zoom.addEventListener('click', () => {
  const magnified = document.querySelector('.compare').classList.toggle('magnified');
  zoom.setAttribute('aria-pressed', String(magnified));
  zoom.textContent = magnified ? 'Вернуть общий кадр' : 'Увеличить блик ×2';
});
