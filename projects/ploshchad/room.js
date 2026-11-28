(() => {
  const get = id => document.getElementById(id);
  const rub = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
  const rooms = {
    living: {
      name: 'Гостиная', size: 21, note: 'Высокий плинтус и дубовая укладка продолжают линию окна.',
      rows: [['Основание пола',37800,24150],['Стены и потолок',84000,36750],['Свет и розетки',31500,16400],['Доска и плинтус',52500,97200]]
    },
    kitchen: {
      name: 'Кухня', size: 13, note: 'Розетки перенесли над рабочей поверхностью, отделку пола подвели к линии цоколя.',
      rows: [['Пол и основание',35750,29300],['Стены и потолок',52000,23400],['Линии под технику',46800,28500],['Вода и отведение',31500,22100]]
    }
  };
  const buttons = document.querySelectorAll('[data-room]');
  function showRoom(key) {
    const room = rooms[key];
    for (const [name,description] of [['before','до отделки'],['after','после ремонта']]) {
      get(name).src = key+'-'+name+'.webp';
      get(name).alt = room.name+' '+description;
    }
    get('room-note').textContent = room.name + '. '+room.note;
    get('room-name').textContent = room.name;
    get('room-area').textContent = room.size+' м²';
    buttons.forEach(b => b.setAttribute('aria-pressed',b.dataset.room===key));
    const items = room.rows.map(([title,work,material]) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row'; th.textContent=title; tr.append(th);
      for(const v of [work,material]) {
        const td=document.createElement('td'); td.textContent=rub(v); tr.append(td);
      }
      return tr;
    });
    get('ledger-body').replaceChildren(...items);
    get('room-total').textContent = rub(room.rows.reduce((sum,[,a,b])=>sum+a+b,0));
  }
  buttons.forEach(b=>b.addEventListener('click',()=>showRoom(b.dataset.room)));
  document.querySelectorAll('[data-room-link]').forEach(link => {
    link.addEventListener('click', () => showRoom(link.dataset.roomLink));
  });
  showRoom('living');
  const wipe = get('wipe');
  function move() {
    wipe.closest('.compare').style.setProperty('--position',wipe.value+'%');
    wipe.setAttribute('aria-valuetext','Доля фотографии до ремонта — '+wipe.value+'%');
  }
  wipe.addEventListener('input',move); move();
  const checks = get('checks');
  checks.addEventListener('change',()=> {
    get('checks-count').textContent='Отмечено '+checks.querySelectorAll(':checked').length+' из 4';
  });

  const rates = {refresh:[6500,4500],assemble:[16500,10500],rebuild:[20500,13300]};
  const form=get('calc'), area=get('area'), scope=get('scope'), materials=get('include');
  const presets=document.querySelectorAll('[data-area]');
  function calculate() {
    if(!area.validity.valid || !Number.isFinite(area.valueAsNumber)) return null;
    const [rate,base]=rates[scope.value];
    const work=rate*area.valueAsNumber;
    const stock=materials.checked ? base*area.valueAsNumber : 0;
    return {work,stock,total:work+stock,area:area.valueAsNumber,label:scope.selectedOptions[0].textContent};
  }
  function update() {
    const result=calculate();
    presets.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.area)===result?.area));
    get('download-status').textContent='';
    if(!result) {
      get('amount').textContent='Уточните площадь';
      get('breakdown').textContent='Введите целое число от 15 до 300 м².';
      return;
    }
    get('amount').textContent=rub(result.total);
    get('breakdown').textContent='Работы — '+rub(result.work)+'. '+(materials.checked?'Базовые материалы — '+rub(result.stock)+'.':'Материалы исключены из расчёта.');
  }
  presets.forEach(b=>b.addEventListener('click',()=>{area.value=b.dataset.area; update();}));
  form.addEventListener('input',update);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const result=calculate();
    if(!result) return;
    const content=['ПЛОЩАДЬ · ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ','','Площадь — '+result.area+' м²','Формат — '+result.label,
      'Работы — '+rub(result.work),materials.checked?'Базовые материалы — '+rub(result.stock):'Базовые материалы исключены',
      'Итого — '+rub(result.total),'','Мебель и техника рассчитываются отдельно. Для точной сметы нужны обмер, план и ведомость материалов.',
      'Авторский концепт Verloen. Заявка в компанию не отправляется.'].join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='ploshchad-'+result.area+'m2.txt';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    get('download-status').textContent='Расчёт готов к сохранению.';
  }); update();
  document.querySelectorAll('#repair-scope [data-preset], [data-work-preset]').forEach(link => {
    link.addEventListener('click', () => {
      const field = document.getElementById('scope');
      field.value = link.dataset.preset || link.dataset.workPreset;
      field.dispatchEvent(new Event('input', {bubbles:true}));
    });
  });
})();
