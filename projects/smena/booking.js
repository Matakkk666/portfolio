import {api,dayLabel,rub,seatLabel,ticketMarkup,failure,escapeHtml} from './cashier.js';
const root=document.querySelector('#booking'), id=new URLSearchParams(location.search).get('show')||'';
if(new URLSearchParams(location.search).get('embed')==='1') document.body.classList.add('booking-embed');
let show,taken=new Set(),chosen=new Set(),busy=false,requestId=crypto.randomUUID();
function form() {
  root.innerHTML='<div class="booking-title"><p class="eyebrow">Бронирование мест</p><h1>'+escapeHtml(show.title)+'</h1><p>'+dayLabel(show.date)+' · '+show.time+' МСК · '+show.name+' · '+show.minutes+' мин · '+show.age+'</p></div><div class="booking-layout"><section class="auditorium"><div class="screen">Экран</div><div id="mini-hall" aria-hidden="true"></div><label class="row-chooser">Выберите ряд<select id="seat-row"></select></label><p id="mobile-row-label"></p><div id="seats" role="group" aria-label="Схема зала"></div><div class="legend"><span>Свободно</span><span>Выбрано</span><span>Занято</span></div><p id="map-total" role="status"></p></section><aside class="order"><small>Ваш билет</small><h2>'+escapeHtml(show.title)+'</h2><p>'+dayLabel(show.date)+' · '+show.time+' МСК<br>'+escapeHtml(show.name)+'</p><p>'+rub(show.price)+' за место</p><div id="choice"></div><div class="total"><span>Итого</span><b id="total"></b></div><button id="reserve" class="btn bright" disabled>Подтвердить бронь</button><p class="fine">Демонстрационный сеанс. Оплата не требуется.</p><p id="notice" role="status"></p></aside></div>';
  document.querySelector('#back-schedule').href='schedule.html?day='+show.date+'&film='+show.film;
  const map=document.querySelector('#seats');
  const picker=document.getElementById('seat-row');
  const miniature = document.getElementById('mini-hall');
  miniature.style.setProperty('--seat-count',show.columns);
  for(let r=1;r<=show.rows;r++) {
    const strip=document.createElement('div');
    strip.className='mini-row'; strip.dataset.row=r;
    miniature.append(strip);
    picker.add(new Option('Ряд '+r,r));
    const row=document.createElement('div');row.className='seat-row'+(r===1?' active-row':'');row.dataset.row=r;row.style.setProperty('--cols',show.columns);
    row.setAttribute('role','group');
    row.setAttribute('aria-label','Места в ряду '+r);
    const label=document.createElement('small');label.textContent=r;label.setAttribute('aria-label','Ряд '+r);row.append(label);
    for(let n=1;n<=show.columns;n++) {
      const key=r+'-'+n,b=document.createElement('button');b.textContent=n;b.dataset.key=key;b.className='seat';
      const dot=document.createElement('i');dot.dataset.mini=key;strip.append(dot);
      if(n===show.columns/2+1) b.classList.add('aisle');
      b.setAttribute('aria-label','Ряд '+r+', место '+n+(taken.has(key)?', занято':''));
      b.onclick=()=>{
        if(busy) return;
        if(chosen.has(key)) chosen.delete(key);
        else if(chosen.size<8) chosen.add(key);
        else {document.querySelector('#notice').textContent='За один раз можно выбрать до восьми мест.';return;}
        requestId=crypto.randomUUID();
        document.querySelector('#notice').textContent='';update();
      };row.append(b);
    }map.append(row);
  }
  function highlightRow(){
    for(const row of root.querySelectorAll('.seat-row,.mini-row')) row.classList.toggle('active-row',row.dataset.row===picker.value);
    document.getElementById('mobile-row-label').textContent='Места в ряду '+picker.value;
  }
  picker.onchange=highlightRow;
  highlightRow();
  document.querySelector('#reserve').onclick=reserve;update();
}
function update() {
  for(const b of root.querySelectorAll('[data-key]')) {
    const key=b.dataset.key;b.disabled=taken.has(key)||busy;b.classList.toggle('occupied',taken.has(key));b.setAttribute('aria-pressed',String(chosen.has(key)));
  }
  for(const dot of root.querySelectorAll('[data-mini]')){
    dot.classList.toggle('chosen',chosen.has(dot.dataset.mini));
    dot.classList.toggle('taken',taken.has(dot.dataset.mini));
  }
  document.querySelector('#choice').textContent=chosen.size?[...chosen].sort().map(seatLabel).join(' / '):'Выберите кресла на схеме.';
  document.querySelector('#total').textContent=rub(chosen.size*show.price);
  document.getElementById('map-total').textContent=chosen.size ? [...chosen].map(seatLabel).join(' / ')+' · '+rub(chosen.size*show.price) : 'Кресла не выбраны · 0 ₽';
  const btn=document.querySelector('#reserve');btn.disabled=busy||!chosen.size;btn.textContent=busy?'Подтверждаем…':'Подтвердить бронь';
}
async function load() {
  const result=await api('?show='+encodeURIComponent(id));show=result.show;taken=new Set(result.taken);
  chosen=new Set([...chosen].filter(s=>!taken.has(s)));form();
}
async function reserve() {
  if(busy||!chosen.size) return;
  busy=true;update();
  try{
    const {ticket}=await api('',{id:requestId,show:id,seats:[...chosen].sort()});
    root.innerHTML='<div class="booking-title"><p class="eyebrow">Подтверждение</p><h1 tabindex="-1">Бронь оформлена</h1><p>Номер и места сохранены в разделе «Мои брони».</p></div>'+ticketMarkup(ticket)+'<div class="actions"><a class="btn dark" href="tickets.html">Мои брони</a><a class="underline" href="schedule.html">К расписанию</a></div>';
    root.querySelector('h1').focus();root.scrollIntoView({block:'start'});
  }catch(e) {
    busy=false;
    if(e.status===410) return failure(root,e);
    if(e.status===409) {requestId=crypto.randomUUID();try{await load();}catch(err){return failure(root,err,start);}}
    update();document.querySelector('#notice').textContent=e instanceof TypeError?'Не удалось получить ответ. Повторите подтверждение или проверьте «Мои брони».':e.message;
  }
}
async function start(){try{await load();}catch(e){failure(root,e,e.status===410?null:start);}}
start();
