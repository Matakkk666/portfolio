(() => {
  const buttons = Array.from(document.querySelectorAll('[data-period]'));
  const menus = document.querySelectorAll('[data-menu]');
  function showMenu(period) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.period === period)));
    menus.forEach(menu => { menu.hidden = menu.dataset.menu !== period; });
  }
  buttons.forEach(button => button.addEventListener('click', () => showMenu(button.dataset.period)));
  document.querySelector('.switch').hidden = false;
  showMenu('am');

  const form = document.querySelector('#booking');
  const receipt = document.querySelector('#receipt');
  const {date, time, space, guests} = form.elements;
  const tables = [
    {id:'window', name:'У окна', space:'hall', capacity:2},
    {id:'cafe', name:'У стойки', space:'hall', capacity:4},
    {id:'share', name:'Общий стол', space:'hall', capacity:6},
    {id:'pear', name:'В тени дерева', space:'patio', capacity:2},
    {id:'garden', name:'Во дворе', space:'patio', capacity:4}
  ];
  const storageKey = 'verloen.kroshka.plan.v1';
  const status = document.querySelector('#reservation-status');
  const dateText = new Intl.DateTimeFormat('ru', {weekday:'long', day:'numeric', month:'long'});
  let saved = null;
  const minDate = new Date();
  const maxDate = new Date(minDate);
  maxDate.setDate(maxDate.getDate()+30);
  function dateKey(d) {
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  date.min = dateKey(minDate);
  date.max = dateKey(maxDate);
  function validDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      value >= date.min && value <= date.max && dateKey(new Date(value+'T12:00:00')) === value;
  }
  function slots(value) {
    if (!validDate(value)) return [];
    const result = [];
    const now = Date.now();
    for (let minutes=8*60; minutes<=21*60; minutes+=30) {
      const slot = String(Math.floor(minutes/60)).padStart(2,'0') + ':' + String(minutes%60).padStart(2,'0');
      if (new Date(value+'T'+slot+':00').getTime() > now) result.push(slot);
    }
    return result;
  }
  function availablePlan(plan) {
    if (!plan || !Number.isInteger(plan.guests) || plan.guests<1 || plan.guests>6) return false;
    return tables.some(t => t.id===plan.table && t.space===plan.space && t.capacity>=plan.guests) && slots(plan.date).includes(plan.time);
  }
  function showReceipt(focus, persistent=true) {
    const table = tables.find(t => t.id===saved.table);
    const guestText = saved.guests===1 ? '1 гость' : saved.guests<5 ? saved.guests+' гостя' : saved.guests+' гостей';
    document.querySelector('#summary').textContent = [
      dateText.format(new Date(saved.date+'T12:00:00')), saved.time, guestText,
      saved.space==='hall' ? 'зал' : 'терраса', '«'+table.name+'»'
    ].join(' · ');
    document.querySelector('#storage-note').textContent = persistent ? 'Демобронь сохранена в этом браузере.' : 'План доступен до закрытия страницы.';
    form.hidden = true;
    receipt.hidden = false;
    if (focus) receipt.querySelector('h3').focus();
  }
  function fillTimes(preferred=time.value) {
    const result = slots(date.value);
    time.replaceChildren(...result.map(slot => new Option(slot,slot)));
    if (result.includes(preferred)) time.value = preferred;
  }
  function renderTables(preferred=form.querySelector('input[name="table"]:checked')?.value) {
    const matching = tables.filter(t => t.space===space.value && t.capacity>=Number(guests.value));
    const container = document.querySelector('#tables');
    container.replaceChildren();
    for (const table of matching) {
      const label = document.createElement('label');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'table';
      radio.value = table.id;
      radio.required = true;
      radio.checked = table.id===preferred || (!matching.some(t=>t.id===preferred) && table===matching[0]);
      label.append(radio, document.createTextNode(table.name+' · до '+table.capacity));
      container.append(label);
    }
    const message = !validDate(date.value) ? 'Выберите дату в ближайшие 30 дней.' :
      !time.options.length ? 'На эту дату время закончилось. Выберите другой день.' :
      !matching.length ? 'На террасе столы до четырёх гостей. Для вашей компании подойдёт зал.' : '';
    document.querySelector('#availability').textContent = message;
    form.querySelector('.confirm').disabled = !!message;
  }
  function openForm(record=saved) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate()+1);
    date.value = record?.date || (slots(date.min).length ? date.min : dateKey(tomorrow));
    space.value = record?.space || 'hall';
    guests.value = String(record?.guests || 2);
    fillTimes(record?.time);
    renderTables(record?.table);
    receipt.hidden = true;
    form.hidden = false;
    status.textContent = '';
  }
  date.addEventListener('change', () => { fillTimes(); renderTables(); });
  space.addEventListener('change', () => renderTables());
  guests.addEventListener('change', () => renderTables());
  form.addEventListener('submit', event => {
    event.preventDefault();
    const plan = {date:date.value,time:time.value,space:space.value,guests:Number(guests.value),table:form.querySelector('input[name="table"]:checked')?.value};
    if (!availablePlan(plan)) {
      fillTimes();
      renderTables();
      status.textContent = 'Параметры изменились. Проверьте дату, время и стол.';
      return;
    }
    saved = plan;
    let persistent = true;
    try {localStorage.setItem(storageKey, JSON.stringify(plan));} catch {persistent=false;}
    status.textContent = '';
    showReceipt(true,persistent);
  });
  document.querySelector('#edit').addEventListener('click', () => { openForm(); date.focus(); });
  document.querySelector('#cancel').addEventListener('click', () => {
    saved=null;
    try {localStorage.removeItem(storageKey);} catch {}
    openForm(); status.textContent='План отменён.'; date.focus();
  });
  document.querySelectorAll('[data-space]').forEach(link => link.addEventListener('click', () => {
    if (form.hidden) openForm();
    space.value=link.dataset.space;
    renderTables();
  }));
  try {saved=JSON.parse(localStorage.getItem(storageKey));} catch {}
  if (availablePlan(saved)) showReceipt(false);
  else {saved=null;openForm();}
})();
