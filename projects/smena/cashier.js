const dateFormat = new Intl.DateTimeFormat('ru-RU', {day:'numeric',month:'long',weekday:'short',timeZone:'UTC'});
export const dayLabel = date => dateFormat.format(new Date(date+'T12:00:00Z'));
export const rub = value => new Intl.NumberFormat('ru-RU').format(value)+' ₽';
export const seatLabel = seat => { const [row,number]=seat.split('-'); return 'Ряд '+row+' · место '+number; };
export const code = id => id.slice(0,8).toUpperCase();
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
}
export async function api(query='', data) {
  const response = await fetch('/api/cinema'+query, {
    method:data?'POST':'GET', cache:'no-store',
    ...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
  });
  const payload=await response.json().catch(()=>({}));
  if(!response.ok) {
    const e=new Error(payload.error || 'Не удалось связаться с кассой. Попробуйте ещё раз.');
    e.status=response.status; throw e;
  }
  return payload;
}
export function failure(container, error, retry) {
  container.replaceChildren();
  const text=document.createElement('p');
  text.textContent=error instanceof TypeError?'Нет связи с кассой. Проверьте соединение.':error.message;
  container.append(text);
  if(retry) {
    const button=document.createElement('button');
    button.className='underline'; button.textContent='Попробовать снова'; button.onclick=retry;container.append(button);
  }
}
export function ticketMarkup(ticket) {
  const {show}=ticket;
  const status=ticket.cancelled?'Отменена':show.starts<=Date.now()?'Прошедший сеанс':'Подтверждена';
  return '<article class="ticket"><img src="../../assets/'+escapeHtml(show.image)+'.webp" alt=""><div class="ticket-info"><small>'+status+'</small><h2>'+escapeHtml(show.title)+'</h2><p>'+dayLabel(show.date)+' · '+show.time+' МСК · '+escapeHtml(show.name)+'</p><div class="ticket-seats">'+ticket.seats.map(s=>'<span>'+escapeHtml(seatLabel(s))+'</span>').join('')+'</div></div><div class="ticket-stub"><small>Номер брони</small><b>'+code(ticket.id)+'</b><span>'+rub(ticket.total)+'</span></div></article>';
}
