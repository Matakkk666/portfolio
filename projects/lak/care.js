const programs = {
  'shine': ['Восстановительная полировка', 'Тест участка, коррекция мелких рисок и доводка лака.'],
  'express': ['Одношаговая полировка', 'Один проход для восстановления блеска на относительно свежем лаке.'],
  'spot': ['Локальная полировка', 'Обработка одного крыла, двери или другого согласованного элемента.'],
  'wash': ['Двухфазная мойка', 'Смываем дорожную плёнку и вручную очищаем кузов и дверные проёмы.'],
  'decon': ['Очистка кузова от налёта', 'Удаляем битум, металлические вкрапления и следы реагентов.'],
  'chrome': ['Уход за хромом', 'Очищаем молдинги и убираем поверхностные разводы на декоративных деталях.'],
  'headlights': ['Полировка фар', 'Доводка двух наружных пластиковых рассеивателей с защитным слоем.'],
  'engine': ['Чистка подкапотной зоны', 'Очищаем доступные поверхности с учётом защиты электрики.'],
  'protect': ['Защита кузова', 'Очистка поверхности и нанесение защитного состава. Полировка отдельно.'],
  'wax': ['Твёрдый воск', 'Добавляем гидрофобность и подчёркиваем блеск после мойки.'],
  'seal': ['Синтетический силант', 'Наносим покрытие на очищенный кузов, без абразивной коррекции.'],
  'ceramic': ['Керамика на диски', 'Защищаем лицевые поверхности четырёх дисков.'],
  'sills': ['Плёнка на пороги', 'Прозрачная защита участков, которых касается обувь при посадке.'],
  'handles': ['Плёнка под ручки', 'Оклейка четырёх углублений под дверными ручками.'],
  'boot-edge': ['Плёнка на погрузочную кромку', 'Защита верхней части заднего бампера от следов багажа.'],
  'glass': ['Гидрофоб для стёкол', 'Очищаем и обрабатываем лобовое и передние боковые стёкла.'],
  'cabin': ['Детейлинг салона', 'Очищаем сиденья, пол, пластик и зоны постоянного контакта.'],
  'fabric': ['Химчистка тканевых сидений', 'Моем ткань и удаляем остатки состава экстрактором.'],
  'leather': ['Уход за кожаными сиденьями', 'Очищаем поверхность и наносим состав для автомобильной кожи.'],
  'ceiling': ['Чистка потолка', 'Работаем небольшими участками с минимальным увлажнением.'],
  'carpet': ['Чистка ковролина', 'Очищаем пол и съёмные коврики, после чего просушиваем.'],
  'trunk': ['Химчистка багажника', 'Обработка пола, боковин и доступной ниши запасного колеса.'],
  'child-seat': ['Чистка детского кресла', 'Очищаем съёмный чехол по маркировке производителя.'],
  'trim': ['Чистка пластика и деталей', 'Щадящая очистка приборной панели, ручек, ниш и дверных карт.'],
};
const split = document.querySelector('#split');
split.addEventListener('input', () => document.querySelector('.compare').style.setProperty('--boundary', split.value + '%'));
const rates = {
  'shine': [14900, '1–2 дня'],
  'express': [8900, '5–7 часов'],
  'spot': [2900, '1–2 часа'],
  'wash': [1900, '60–90 минут'],
  'decon': [4800, '2–3 часа'],
  'chrome': [2700, '1–2 часа'],
  'headlights': [5400, '2–3 часа'],
  'engine': [4100, '1–2 часа'],
  'protect': [21500, '1–2 дня'],
  'wax': [4500, '2–3 часа'],
  'seal': [6400, '3–4 часа'],
  'ceramic': [6900, '4–6 часов'],
  'sills': [5900, '2–3 часа'],
  'handles': [2900, '1–2 часа'],
  'boot-edge': [3900, '1–2 часа'],
  'glass': [3700, '1–2 часа'],
  'cabin': [10500, '6–9 часов'],
  'fabric': [6500, '4–6 часов'],
  'leather': [6200, '3–4 часа'],
  'ceiling': [3800, '2–3 часа'],
  'carpet': [4400, '3–5 часов'],
  'trunk': [3500, '2–3 часа'],
  'child-seat': [2300, '3–4 часа'],
  'trim': [3300, '2–3 часа'],
};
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
