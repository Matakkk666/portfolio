import {api,ticketMarkup,failure} from './cashier.js';
const root=document.querySelector('#tickets');
async function render() {
  try {
    const {tickets}=await api('?tickets=1');
    root.replaceChildren();
    if(!tickets.length) {root.innerHTML='<div class="empty-tickets"><h2>Пока нет брони</h2><p>Здесь появятся номер брони, время сеанса и ваши места.</p><a class="btn dark" href="schedule.html">Выбрать сеанс</a></div>';return;}
    for(const t of tickets) {
      const box=document.createElement('section');box.className='ticket-wrap';box.innerHTML=ticketMarkup(t);
      if(!t.cancelled && t.show.starts>Date.now()) {
        const controls=document.createElement('div');controls.className='cancel';
        const start=document.createElement('button');start.className='underline';start.textContent='Отменить бронь';
        start.onclick=()=>{controls.innerHTML='<span>Освободить выбранные места?</span><button class="btn dark">Да, отменить</button><button class="underline">Оставить бронь</button>';
          const [yes,no]=controls.querySelectorAll('button');no.onclick=()=>{controls.replaceChildren(start);start.focus();};
          yes.onclick=async()=>{yes.disabled=no.disabled=true;try{await api('',{id:t.id,cancel:true});await render();}catch(e){failure(controls,e,render);}};no.focus();
        };controls.append(start);box.append(controls);
      }root.append(box);
    }
  }catch(e){failure(root,e,render);}
}
render();
