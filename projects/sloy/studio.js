(() => {
  const houses = {
    edge: {
      name: 'Опушка', area: 94, beds: 2,
      quantities: [94, 94, 117, 156, 18, 109, 94, 94],
      floors: [{file: 'edge', note: 'Кухня-гостиная 34 м² выходит на террасу. Две спальни по 15 м² занимают приватную часть дома.'}]
    },
    yard: {
      name: 'Двор', area: 126, beds: 3,
      quantities: [126, 126, 155, 211, 26, 153, 126, 126],
      floors: [{file: 'yard', note: 'Гостиная 42 м² обращена во двор. Три спальни площадью 15,2, 14,4 и 14,1 м² находятся на том же уровне.'}]
    },
    ridge: {
      name: 'Скат', area: 164, beds: 4,
      quantities: [82, 164, 103, 202, 22, 169, 164, 164],
      floors: [
        {file: 'ridge-1', note: 'Первый этаж, 82 м². Кухня-гостиная занимает 49,7 м², гостевая спальня — 13 м². Лестница ведёт в приватную часть.'},
        {file: 'ridge-2', note: 'Второй этаж, 82 м². Три спальни семьи сгруппированы вокруг лестничного холла.'}
      ]
    }
  };
  const packages = {shell:'Коробка', warm:'Тёплый контур', ready:'Под отделку'};
  const items = [
    ['Фундамент', 'м²', 12500, 'shell'],
    ['Несущие конструкции', 'м²', 16700, 'shell'],
    ['Кровля', 'м²', 5900, 'shell'],
    ['Утепление ограждений', 'м²', 2700, 'warm'],
    ['Оконные блоки', 'м²', 23800, 'warm'],
    ['Отделка фасада', 'м²', 5400, 'warm'],
    ['Инженерные сети', 'м²', 8300, 'ready'],
    ['Подготовка внутренних поверхностей', 'м²', 6200, 'ready']
  ];
  const packageOrder = Object.keys(packages);
  const money = new Intl.NumberFormat('ru-RU', {style:'currency', currency:'RUB', maximumFractionDigits:0});
  const filters = document.querySelector('#filters');
  const planHouse = document.querySelector('#plan-house');
  const quoteHouse = document.querySelector('#quote-house');
  const quotePack = document.querySelector('#quote-pack');
  const upgrades = {
    none: ['Без дополнительных работ', 0],
    porch: ['Крыльцо и ступени', 115000],
    terrace: ['Открытая терраса 16 м²', 290000],
  };
  const quoteExtra = document.querySelector('#estimate-extra');
  const floorControls = document.querySelector('#floor-controls');
  const fileStatus = document.querySelector('#file-status');
  let selectedHouse = 'edge';
  let selectedFloor = 0;
  const rub = value => money.format(value);

  function showHouses() {
    const {beds,floors,area} = filters.elements;
    const list = document.querySelector('.house-list');
    const cards = [...list.querySelectorAll('[data-house]')];
    const direction = area?.value === 'desc' ? -1 : 1;
    const sorted = cards.slice().sort((a,b) => direction * (houses[a.dataset.house].area - houses[b.dataset.house].area));
    if (area && sorted.some((card,index) => card !== cards[index])) list.append(...sorted);
    let count = 0;
    document.querySelectorAll('[data-house]').forEach(card => {
      const house = houses[card.dataset.house];
      const match = (!beds.value || house.beds === Number(beds.value)) &&
        (!floors.value || house.floors.length === Number(floors.value));
      card.hidden = !match;
      if (match) count++;
    });
    document.querySelector('#found').textContent = count ? 'Проектов в подборке: '+count : 'Таких домов в каталоге нет. Попробуйте сбросить один из фильтров.';
  }

  function drawPlan() {
    const house = houses[selectedHouse];
    const floor = house.floors[selectedFloor];
    const label = house.name+' · '+(selectedFloor+1)+' этаж';
    const image = document.querySelector('#floor-image');
    image.src = 'plans/'+floor.file+'.svg';
    image.alt = 'Поэтажный план: '+label+'. '+floor.note;
    document.querySelector('#open-plan').href = image.getAttribute('src');
    document.querySelector('#drawing-title').textContent = house.name+' · '+house.area+' м²';
    document.querySelector('#drawing-note').textContent = floor.note;
    document.querySelector('#floor-caption').textContent = label;
    floorControls.replaceChildren();
    if (house.floors.length > 1) {
      house.floors.forEach((_,index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = (index+1)+' этаж';
        button.setAttribute('aria-pressed',String(index===selectedFloor));
        button.addEventListener('click', () => {
          selectedFloor = index;
          drawPlan();
          floorControls.children[index].focus();
        });
        floorControls.append(button);
      });
    }
  }

  function getEstimate() {
    const house = houses[selectedHouse];
    const tier = packageOrder.indexOf(quotePack.value);
    const rows = items.flatMap(([name,unit,rate,level],index) => {
      if (packageOrder.indexOf(level) > tier) return [];
      const quantity = house.quantities[index];
      return [{name,unit,rate,quantity,subtotal:quantity*rate}];
    });
    const [upgrade, fee] = upgrades[quoteExtra?.value || 'none'];
    if (fee) rows.push({name:upgrade, unit:'компл.', rate:fee, quantity:1, subtotal:fee});
    return {house, rows, total:rows.reduce((result,row)=>result+row.subtotal,0)};
  }

  function drawEstimate() {
    const {house,rows,total} = getEstimate();
    document.querySelector('#quote-caption').textContent = house.name+' · '+house.area+' м² · '+packages[quotePack.value];
    const body = document.querySelector('#line-items');
    body.replaceChildren();
    rows.forEach(row => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = row.name;
      tr.append(th);
      for (const value of [row.quantity+' '+row.unit, rub(row.rate),rub(row.subtotal)]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        tr.append(cell);
      }
      body.append(tr);
    });
    document.querySelector('#quote-total').textContent = rub(total);
    fileStatus.textContent = '';
  }

  function chooseHouse(key) {
    if (!houses[key]) return;
    selectedHouse = key;
    selectedFloor = 0;
    planHouse.value = key;
    quoteHouse.value = key;
    drawPlan();
    drawEstimate();
  }

  function downloadQuote() {
    const {house,rows,total} = getEstimate();
    const text = [
      'СЛОЙ — ПРЕДВАРИТЕЛЬНАЯ СМЕТА',
      new Intl.DateTimeFormat('ru-RU').format(new Date()),
      'Дом: '+house.name+' · '+house.area+' м²',
      'Комплектация: '+packages[quotePack.value],
      '',
      ...rows.map(row => row.name+': '+row.quantity+' '+row.unit+' × '+rub(row.rate)+' = '+rub(row.subtotal)),
      '',
      'Итого: '+rub(total),
      '',
      'Авторский концепт Verloen. Справочный расчёт. Без стоимости участка, логистики и мебели.'
    ].join('\r\n');
    const blob = new Blob(['\ufeff',text], {type:'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Слой — '+house.name+' — '+packages[quotePack.value]+'.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    fileStatus.textContent = 'Файл сметы подготовлен.';
  }

  for (const [key,house] of Object.entries(houses)) {
    const label = house.name+' · '+house.area+' м²';
    planHouse.append(new Option(label,key));
    quoteHouse.append(new Option(label,key));
  }
  filters.hidden = false;
  document.querySelector('.js-select').hidden = false;
  document.querySelector('.estimate-body').hidden = false;
  filters.addEventListener('change',showHouses);
  filters.addEventListener('submit',event => event.preventDefault());
  filters.addEventListener('reset',() => requestAnimationFrame(showHouses));
  document.querySelectorAll('[data-choose]').forEach(link => link.addEventListener('click',()=>chooseHouse(link.dataset.choose)));
  document.querySelectorAll('[data-pack]').forEach(link => link.addEventListener('click',()=>{
    quotePack.value = link.dataset.pack;
    drawEstimate();
  }));
  [planHouse,quoteHouse].forEach(select=>select.addEventListener('change',()=>chooseHouse(select.value)));
  quotePack.addEventListener('change',drawEstimate);
  quoteExtra?.addEventListener('change',drawEstimate);
  document.querySelectorAll('[data-kit-house]').forEach(link => {
    link.addEventListener('click', () => {
      quotePack.value = link.dataset.kitPackage;
      quoteExtra.value = link.dataset.kitExtra;
      chooseHouse(link.dataset.kitHouse);
    });
  });
  document.querySelector('#download').addEventListener('click',downloadQuote);
  showHouses();
  chooseHouse('edge');
})();
