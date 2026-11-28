(() => {
  const formats={
    brand:{name:'Презентация',title:'Дать продукту сцену.',copy:'Гость сначала видит объект, затем слышит короткий рассказ и пробует его сам. Демо-зона работает и после выступления.',production:320000,rate:4500,program:[['18:30','Сбор гостей','Первое знакомство с объектом у входа.'],['19:00','Премьера','Свет гаснет, полотно открывает сцену. Автор представляет коллекцию.'],['19:25','Демо-зона','Гости пробуют материалы и обсуждают детали с командой.'],['20:15','Ужин и музыка','Общение продолжается за столами. В 22:00 включают финальный свет.']]},
    company:{name:'Деловой вечер',title:'Свести команду за столом.',copy:'Короткие выступления чередуются с разговорами в небольших группах. На сцене остаётся место для вопросов из зала.',production:240000,rate:5200,program:[['17:30','Кофе и знакомство','Координатор помогает найти группу за столом.'],['18:00','Открытый разговор','Два спикера обсуждают тему, ведущий принимает вопросы коллег.'],['19:00','Столы по темам','У каждой группы своя задача и модератор.'],['20:00','Общий ужин','Результаты выводят на экран, свет в зале становится мягче.']]},
    private:{name:'Частный праздник',title:'Оставить место личному.',copy:'Один длинный стол, знакомые голоса и живая музыка. Режиссёр соединяет тосты и подачу блюд в спокойный вечер без спешки.',production:170000,rate:6800,program:[['16:30','Аперитив','Гостей встречают с сезонными напитками.'],['17:15','Первый тост','Ведущий собирает всех за общим столом.'],['18:10','Семейные истории','Между подачами звучат короткие истории и акустическая музыка.'],['20:00','Танцы','Стол остаётся накрытым, свет смещается на свободную часть зала.']]}
  };
  const venues={
    hall:{name:'Промышленный цех',cap:160,rent:210000,tables:8,note:'Центральная сцена, две линии столов и свободный проход к зоне показа.'},
    gallery:{name:'Галерея',cap:80,rent:140000,tables:6,note:'Столы стоят небольшими группами. Между ними можно пройти к работам, размещённым вдоль стен.'},
    salon:{name:'Камерный зал',cap:50,rent:89000,tables:3,note:'Один общий стол собран из трёх секций. Место музыкантов расположено в торце комнаты.'}
  };
  const phases=[
    ['venue.webp','Пустой промышленный цех с окнами и бетонным полом','10:00','Пустая площадка','Проверяем высоту подвеса и размечаем сцену. Свободный проход вдоль стены оставляем для доставки оборудования.'],
    ['setup.webp','Бригада готовит подвесы с тканью','15:30','Сборка полотна','Цвет настраивают уже с тканью в зале. Координатор проходит маршрут от гардероба до стола.'],
    ['evening.webp','Готовый цех с подсвеченным полотном и гостями','19:00','Открытие дверей','Верхний свет погашен. Зелёная ткань собирает зал в одно пространство, а боковые лампы освещают столы.']
  ];
  const $=id=>document.getElementById(id);
  const write=(id,value)=>$(id).textContent=value;
  const money=value=>new Intl.NumberFormat('ru-RU').format(value)+' ₽';
  const state={format:'brand',venue:'hall',guests:60};
  const total=()=>venues[state.venue].rent+formats[state.format].production+state.guests*formats[state.format].rate;
  const buttons=key=>document.querySelectorAll('[data-'+key+']');
  function updatePressed(key,value){buttons(key).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(value))));}
  let file;
  function clearBrief(){if(file) URL.revokeObjectURL(file);file=undefined;$('result').hidden=true;$('download').removeAttribute('href');}
  function budget(){
    const f=formats[state.format],v=venues[state.venue];
    $('guests').max=v.cap;$('bn').max=v.cap;$('guests').value=state.guests;$('bn').value=state.guests;
    write('guest-count',state.guests);write('limit',v.cap);write('rent',money(v.rent));write('production',money(f.production));
    write('service',money(state.guests*f.rate));write('total',money(total()));write('context',f.name+' · '+v.name);clearBrief();
  }
  function selectFormat(key){
    state.format=key;const f=formats[key];$('bf').value=key;updatePressed('format',key);
    write('format-heading',f.title);write('format-copy',f.copy);write('program-note',f.name+' · ход событий от встречи первого гостя до финальной части.');
    $('schedule').replaceChildren(...f.program.map(([time,title,copy])=>{
      const row=document.createElement('li'),clock=document.createElement('time'),block=document.createElement('div'),heading=document.createElement('h3'),text=document.createElement('p');
      clock.textContent=time;heading.textContent=title;text.textContent=copy;block.append(heading,text);row.append(clock,block);return row;
    }));budget();
  }
  function selectVenue(key){
    state.venue=key;const v=venues[key];state.guests=Math.min(v.cap,state.guests);$('bv').value=key;updatePressed('venue',key);
    write('plan-name',v.name);write('plan-note',v.note);$('floor').dataset.layout=key;
    $('tables').replaceChildren(...Array.from({length:v.tables},()=>document.createElement('i')));budget();
  }
  buttons('phase').forEach(b=>b.onclick=()=>{
    const n=Number(b.dataset.phase),[src,alt,time,title,note]=phases[n],im=$('phase-image'),stage=im.closest('figure');
    im.src=src;im.alt=alt;write('phase-time',time);write('phase-title',title);write('phase-note',note);updatePressed('phase',n);
    stage.classList.remove('changed');void stage.offsetWidth;stage.classList.add('changed');
  });
  buttons('format').forEach(b=>b.onclick=()=>selectFormat(b.dataset.format));
  buttons('venue').forEach(b=>b.onclick=()=>selectVenue(b.dataset.venue));
  $('bf').onchange=e=>selectFormat(e.target.value);$('bv').onchange=e=>selectVenue(e.target.value);
  $('guests').oninput=e=>{state.guests=Number(e.target.value);budget();};
  $('bn').oninput=e=>{if(e.target.validity.valid && e.target.value){state.guests=Number(e.target.value);budget();}else clearBrief();};
  $('date').oninput=clearBrief;$('note').oninput=clearBrief;
  $('form').onsubmit=e=>{
    e.preventDefault();if(!$('form').reportValidity())return;clearBrief();
    const f=formats[state.format],v=venues[state.venue],date=$('date').value;
    const when=date?date.split('-').reverse().join('.'): 'Уточняется';
    const summary=[f.name,v.name,state.guests+' гостей',money(total())].join(' · ');
    const doc=['ПОВОД. Бриф события',summary,'Дата: '+when,'Задача: '+($('note').value.trim()||'Уточняется'),'','Предварительная смета','Площадка: '+money(v.rent),'Постановка: '+money(f.production),'Обслуживание: '+money(f.rate)+' × '+state.guests+' = '+money(state.guests*f.rate),'','Программа',...f.program.map(([t,h])=>t+' — '+h),'','Демонстрационный бриф для концепта Verloen.'].join('\n');
    file=URL.createObjectURL(new Blob(['\uFEFF',doc],{type:'text/plain;charset=utf-8'}));$('download').href=file;write('summary',summary+' · '+when);$('result').hidden=false;$('result').querySelector('h3').focus();
  };
  document.querySelectorAll('[data-event-format]').forEach(link => {
    link.addEventListener('click', () => {
      selectFormat(link.dataset.eventFormat);
      selectVenue(link.dataset.eventVenue);
      state.guests = Number(link.dataset.eventGuests);
      budget();
    });
  });
  selectFormat('brand');selectVenue('hall');
})();
