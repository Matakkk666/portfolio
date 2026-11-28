const $ = (selector) => document.querySelector(selector);
const menuButton = $('.menu-toggle');
const menu = $('#mobile-nav');
function closeMenu() { menu.hidden = true; menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Открыть меню'); }
menuButton.addEventListener('click', () => { const open = menuButton.getAttribute('aria-expanded') !== 'true'; menu.hidden = !open; menuButton.setAttribute('aria-expanded', String(open)); menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню'); });
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('click', event => { if (!event.target.closest('.header')) closeMenu(); });

const houses = {
  pine: { name: 'Сосна', kicker: 'ДЛЯ ДВОИХ · 32 М²', price: 8900, image: 'assets/hero.webp', alt: 'Чёрный одноэтажный дом в сосновом лесу', description: 'Небольшой дом с большим окном в лес. Для двоих, которые хотят побыть рядом: готовить поздние завтраки, читать на террасе и никуда не торопиться.', features: ['Двуспальная кровать', 'Своя кухня и кофеварка', 'Душ и тёплый пол', 'Личная терраса'] },
  cedar: { name: 'Кедр', kicker: 'ДЛЯ БЛИЗКИХ · 54 М²', price: 12900, image: 'assets/cabin.webp', alt: 'Двухэтажный лесной дом с большой стеклянной стеной', description: 'Больше пространства для тех, с кем хорошо молчать и долго разговаривать. Светлая гостиная, отдельная спальня и терраса для завтрака всей компанией.', features: ['До четырёх гостей', 'Спальня и диван-кровать', 'Полноценная кухня', 'Большая терраса'] }
};
let selectedHouse = 'pine';
function showDialog(dialog) { dialog.showModal(); document.body.classList.add('dialog-open'); }
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
});
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
document.querySelectorAll('[data-house]').forEach(button => button.addEventListener('click', () => {
  selectedHouse = button.dataset.house; const house = houses[selectedHouse];
  $('#dialog-kicker').textContent = house.kicker; $('#dialog-title').textContent = house.name;
  $('#dialog-image').src = house.image; $('#dialog-image').alt = house.alt;
  $('#dialog-description').textContent = house.description;
  $('#dialog-price').textContent = 'от ' + money(house.price) + ' / ночь';
  $('#dialog-features').replaceChildren(...house.features.map(feature => { const li = document.createElement('li'); li.textContent = feature; return li; }));
  showDialog($('#house-dialog'));
}));
$('#credits-button').addEventListener('click', () => showDialog($('#credits-dialog')));

const moments = {
  walk: { title: 'Свернуть с привычного маршрута.', description: 'Уйти по тропинке без цели. Собирать шишки, замечать свет между ветвями и возвращаться только тогда, когда захочется.', image: 'assets/forest.webp', alt: 'Солнечные лучи пробиваются сквозь густой зелёный лес', caption: 'ЗВУК ВКЛЮЧЁН. УВЕДОМЛЕНИЯ — НЕТ.' },
  warm: { title: 'Остаться у огня ещё на минутку.', description: 'Укутаться в плед, налить горячий чай и смотреть, как потрескивают дрова. Самые хорошие разговоры начинаются без повода.', image: 'assets/fire.webp', alt: 'Тёплое пламя костра на природе', caption: 'ПРОСТЫЕ ВЕЩИ, КОТОРЫЕ СОГРЕВАЮТ.' },
  stay: { title: 'Побыть в моменте. Без списка дел.', description: 'Медленный завтрак на террасе. Книга, которую давно откладывали. Или просто вид из окна — иногда его вполне достаточно.', image: 'assets/cabin.webp', alt: 'Большая терраса уютного дома среди деревьев', caption: 'НЕ СПЕШИТЬ — ТОЖЕ ПЛАН.' }
};
const tabs = [...document.querySelectorAll('[data-moment]')];
function activateTab(tab, focus = false) {
  const moment = moments[tab.dataset.moment];
  tabs.forEach(item => { item.setAttribute('aria-selected', String(item === tab)); item.tabIndex = item === tab ? 0 : -1; });
  $('#moment-panel').setAttribute('aria-labelledby', tab.id);
  $('#moment-title').textContent = moment.title; $('#moment-description').textContent = moment.description;
  $('#moment-image').src = moment.image; $('#moment-image').alt = moment.alt; $('#moment-caption').textContent = moment.caption;
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => { tab.addEventListener('click', () => activateTab(tab)); tab.addEventListener('keydown', event => { let target; if (event.key === 'ArrowRight') target = tabs[(i + 1) % tabs.length]; if (event.key === 'ArrowLeft') target = tabs[(i + tabs.length - 1) % tabs.length]; if (event.key === 'Home') target = tabs[0]; if (event.key === 'End') target = tabs[tabs.length - 1]; if (target) { event.preventDefault(); activateTab(target, true); } }); });

const checkin = $('#checkin'), checkout = $('#checkout');
function localDate(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function nextDate(value, days) { const date = new Date(value + 'T12:00:00'); date.setDate(date.getDate() + days); return localDate(date); }
const today = localDate(new Date());
const initial = new Date(); initial.setDate(initial.getDate() + ((5 - initial.getDay() + 7) % 7 || 7));
checkin.min = today; checkin.value = localDate(initial); checkout.min = nextDate(checkin.value, 1); checkout.value = nextDate(checkin.value, 2);
const form=$('#stay-search'),guest=$('#guests'),note=$('#trip-note'),cards=[...document.querySelectorAll('.house-card')];
function stay(){
 const nights=(Date.parse(checkout.value+'T00:00:00Z')-Date.parse(checkin.value+'T00:00:00Z'))/86400000;
 checkout.setCustomValidity(nights>30?'Для расчёта выберите до 30 ночей.':'');
 return form.reportValidity()&&nights>=1?nights:0;
}
form.addEventListener('input',()=>{
 checkout.setCustomValidity('');
 if(checkin.value){checkout.min=nextDate(checkin.value,1);if(checkout.value<checkout.min)checkout.value=nextDate(checkin.value,2);}
 cards.forEach(card=>{card.hidden=false;card.querySelector('.stay-price')?.remove();});
 note.textContent='Подберите дом, чтобы обновить расчёт.';
});
form.addEventListener('submit',e=>{
 e.preventDefault();const nights=stay();if(!nights)return;
 cards.forEach(card=>{const id=card.querySelector('[data-house]').dataset.house;card.hidden=id==='pine'&&Number(guest.value)>2;
 let price=card.querySelector('.stay-price');if(!price){price=document.createElement('p');price.className='stay-price';card.append(price);}
 price.textContent='За выбранные даты · '+money(houses[id].price*nights);});
 note.textContent=Number(guest.value)>2?'Для вашей компании подходит дом «Кедр».':'Оба дома подходят для вашей поездки.';$('#houses').scrollIntoView();
});
$('#select-house').addEventListener('click',()=>{
 $('#house-dialog').close();const nights=stay();if(!nights){$('#planner').scrollIntoView();return;}
 if(selectedHouse==='pine'&&Number(guest.value)>2){note.textContent='«Сосна» рассчитана на двоих. Измените число гостей или выберите «Кедр».';$('#planner').scrollIntoView();guest.focus();return;}
 const house=houses[selectedHouse],format=v=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric'}).format(new Date(v+'T12:00:00'));
 $('#receipt-title').textContent='Дом «'+house.name+'»';const dl=$('#receipt-lines');dl.replaceChildren();
 for(const [name,value] of [['Заезд',format(checkin.value)],['Выезд',format(checkout.value)],['Гостей',guest.value],['Ночей',nights],['Тариф за ночь',money(house.price)]]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value;dl.append(dt,dd);}
 $('#total').textContent='Итого '+money(nights*house.price);showDialog($('#receipt'));
});
document.querySelectorAll('[data-stay-house]').forEach(link => {
  link.addEventListener('click', event => {
    if (!checkin.value) return;
    event.preventDefault();
    selectedHouse = link.dataset.stayHouse;
    guest.value = link.dataset.people;
    checkout.value = nextDate(checkin.value, Number(link.dataset.nights));
    checkout.dispatchEvent(new Event('input', {bubbles:true}));
    $('#select-house').click();
  });
});
$('#revise').addEventListener('click',()=>{$('#receipt').close();$('#planner').scrollIntoView();checkin.focus();});
