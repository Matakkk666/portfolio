import {api, dayLabel, rub, failure} from './cashier.js';
const root=document.querySelector('#program');
const output=document.querySelector('#shows'), days=document.querySelector('#days');
const mode=root.dataset.mode;
const params=new URLSearchParams(location.search);
const film=document.querySelector('#filter-film'), hall=document.querySelector('#filter-hall'), period=document.querySelector('#filter-time');
for(const [select,key] of [[film,'film'],[hall,'hall'],[period,'period']]) {
  if(select && [...select.options].some(o=>o.value===params.get(key))) select.value=params.get(key);
}
let programme, date='', first='', sequence=0;
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const onSale=s=>s.available>0 && s.starts>Date.now();
function persist() {
  if(mode!=='full') return;
  const q=new URLSearchParams();
  q.set('day',date);
  for(const [select,key] of [[film,'film'],[hall,'hall'],[period,'period']]) if(select.value) q.set(key,select.value);
  history.replaceState(null,'','?'+q);
}
function renderDays() {
  const week=date>=shift(first,7)?7:0;
  const buttons=[];
  for(let i=week;i<week+7;i++) {
    const day=shift(first,i), b=document.createElement('button');
    const [weekday]=dayLabel(day).split(', ');
    const label=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
    b.setAttribute('aria-label',(i===0?'Сегодня, ':i===1?'Завтра, ':'')+dayLabel(day));
    b.innerHTML='<span>'+(i===0?'Сегодня':i===1?'Завтра':weekday)+'</span><b>'+label+'</b>';
    b.setAttribute('aria-pressed',String(date===day));b.onclick=()=>load(day);buttons.push(b);
  }
  const next=document.createElement('button');
  next.className='week';next.textContent=week?'Первая неделя':'Вторая неделя';next.onclick=()=>load(shift(first,week?0:7));
  days.replaceChildren(...buttons,next);
}
function slot(s) {
  const enabled=onSale(s), label=s.starts<=Date.now()?'Начался':s.available===0?'Мест нет':rub(s.price);
  const inner='<b>'+s.time+'</b><small>'+label+'</small>';
  if(!enabled) return '<span class="slot closed">'+inner+'</span>';
  return '<a class="slot" href="booking.html?show='+s.id+'" aria-label="'+s.title+', '+s.time+', '+s.name+', '+rub(s.price)+'">'+inner+'</a>';
}
function render() {
  const rows=programme.shows.filter(s=>{
    if((root.dataset.film||film?.value) && s.film!==(root.dataset.film||film.value)) return false;
    if(hall?.value && s.hall!==hall.value) return false;
    const t=period?.value;
    return !t || (t==='early' && s.time<'14:00') || (t==='day' && s.time>='14:00' && s.time<'18:00') || (t==='late' && s.time>='18:00');
  });
  if(mode==='next') {
    const upcoming=rows.filter(onSale).slice(0,4);
    output.innerHTML='<div class="quick-grid">'+upcoming.map(s=>'<a class="quick" href="booking.html?show='+s.id+'"><strong>'+s.time+'</strong><span>'+s.title+'</span><small>'+s.name+' · '+rub(s.price)+'</small></a>').join('')+'</div>';
    if(!upcoming.length) output.innerHTML='<p class="empty">На этот день свободных сеансов больше нет. Выберите другую дату.</p>';
    return;
  }
  if(!rows.length) {output.innerHTML='<p class="empty">По этим условиям сеансов нет. Выберите другой день или измените фильтры.</p>';return;}
  const titles=new Set(rows.map(s=>s.film));output.replaceChildren();
  for(const id of titles) {
    const filmShows=rows.filter(s=>s.film===id), f=filmShows[0];
    const groups=['grand','small'].map(h=>{
      const times=filmShows.filter(s=>s.hall===h);
      return times.length?'<div class="hall-times"><span>'+times[0].name+'</span><div>'+times.map(s=>slot(s)).join('')+'</div></div>':'';
    }).join('');
    const article=document.createElement('article');article.className='show-row';
    article.innerHTML='<a class="show-film" href="'+id+'.html"><img src="../../assets/'+f.image+'.webp" alt="" loading="lazy"><div><h3>'+f.title+'</h3><small>'+f.genre+' · '+f.minutes+' мин · '+f.age+'</small></div></a><div class="hall-block">'+groups+'</div>';
    output.append(article);
  }
}
async function load(requested,auto=false) {
  const version=++sequence;
  output.setAttribute('aria-busy','true');
  try {
    const next=await api(requested?'?day='+encodeURIComponent(requested):'');
    if(version!==sequence) return;
    output.style.setProperty('--programme-shift', date && next.date < date ? '-10px' : '10px');
    programme=next;date=next.date;first=next.today;
    if(auto && date===first && !next.shows.some(onSale)) return load(shift(first,1));
    renderDays();render();persist();
  } catch(e) {
    if(version!==sequence) return;
    if(requested && e.status===400) return load('');
    failure(output,e,()=>load(requested));
  } finally {if(version===sequence) output.removeAttribute('aria-busy');}
}
for(const select of [film,hall,period]) select?.addEventListener('change',()=>{if(programme){render();persist();}});
load(params.get('day')||'',true);
