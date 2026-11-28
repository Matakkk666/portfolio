const el=id=>document.getElementById(id);
let saved=new Set(), current='seat';
try{const input=JSON.parse(localStorage.getItem('objet.saved')||'[]');if(Array.isArray(input)) saved=new Set(input.filter(key=>Object.hasOwn(collection,key)));}catch{}
function update(){
  el('saved-count').textContent=saved.size;
  el('save-item').textContent=saved.has(current)?'Убрать с полки':'На мою полку';
  document.querySelectorAll('[data-save]').forEach(b=>{const on=saved.has(b.dataset.save);b.setAttribute('aria-pressed',String(on));b.textContent='';b.setAttribute('aria-label',(on?'Убрать с полки ':'Сохранить на полку ')+collection[b.dataset.save].name);});
  try{localStorage.setItem('objet.saved',JSON.stringify([...saved]));}catch{}
}
function openItem(key){
  current=key;const item=collection[key];
  el('piece-link').href='piece.html?item='+key+(document.querySelector('.room .pin')?'&from=room':'');
  el('product-img').src='../../assets/'+item.image+'.webp';el('product-img').alt=item.name;
  Object.entries({'product-title':item.name,'product-kind':item.type,'product-story':item.story,mat:item.material,place:item.place}).forEach(([id,value])=>el(id).textContent=value);
  update();el('item').showModal();
}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openItem(b.dataset.open)));
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
el('save-item').addEventListener('click',()=>{if(saved.has(current))saved.delete(current);else saved.add(current);update();});
function renderShelf(){
  const root=el('shelf-items');root.replaceChildren();
  el('export-board').hidden=!saved.size;el('board-status').textContent='';
  if(!saved.size)root.textContent='Полка пока пуста. Откройте предмет в коллекции и нажмите «На мою полку».';
  for(const key of saved){
    const item=collection[key], row=document.createElement('div');row.className='shelf-row';
    const img=new Image();img.src='../../assets/'+item.image+'.webp';img.alt='';
    const name=document.createElement('b');name.textContent=item.finish ? item.name+' · '+item.finish : item.name;
    const remove=document.createElement('button');remove.textContent='Убрать';remove.setAttribute('aria-label','Убрать '+item.name);
    remove.addEventListener('click',()=>{saved.delete(key);update();renderShelf();el('shelf').querySelector('.close').focus();});
    const detail=document.createElement('small');detail.textContent=item.material;name.append(detail);row.append(img,name,remove);root.append(row);
  }
}
el('shelf-open').addEventListener('click',()=>{renderShelf();el('shelf').showModal();});

let filter='all';
function render(){
 const grid=el('product-grid');if(!grid)return;grid.replaceChildren();
 const query = (el('object-search')?.value || '').trim().toLocaleLowerCase('ru');
 const keys = Object.keys(collection).filter(key => {
   const item = collection[key];
   return (filter === 'all' || groups[key] === filter) &&
     [item.name,item.type,item.material,item.finish].join(' ').toLocaleLowerCase('ru').includes(query);
 });
 const order = el('order').value;
 if (order === 'name') keys.sort((a,b) => collection[a].name.localeCompare(collection[b].name));
 if (order === 'price' || order === 'price-desc') {
   const direction = order === 'price' ? 1 : -1;
   keys.sort((a,b) => direction * (collection[a].price - collection[b].price));
 }
 for(const k of keys){const item=collection[k],tile=document.createElement('article'),open=document.createElement('a'),save=document.createElement('button');tile.className='tile';open.className='product';save.className='save';save.dataset.save=k;
 const img=new Image();img.src='../../assets/'+item.image+'.webp';img.alt='Форма модели '+item.name;img.loading='lazy';
 const name=document.createElement('b'),sub=document.createElement('small');name.textContent=item.name;sub.textContent=item.type+' · '+item.material.toLowerCase();open.append(img,name,sub);
 const productSize = document.createElement('small');
 productSize.className = 'stock-size';
 productSize.textContent = item.size;
 const productPrice = document.createElement('strong');
 productPrice.className = 'stock-price';
 productPrice.textContent = item.price ? item.price.toLocaleString('ru-RU') + ' ₽' : '';
 const finish = document.createElement('span');
 finish.className = 'object-finish';
 const sample = document.createElement('i');
 sample.style.backgroundColor = item.swatch;
 sample.setAttribute('aria-hidden','true');
 finish.append(sample, item.finish);
 open.append(productSize, finish, productPrice);
 open.href='piece.html?item='+k;
 const quick=document.createElement('button');quick.className='quick-look';quick.textContent='Быстрый просмотр';quick.setAttribute('aria-label','Быстрый просмотр · '+item.name);quick.onclick=()=>openItem(k);
 save.onclick=()=>{if(saved.has(k))saved.delete(k);else saved.add(k);update();};tile.append(open,quick,save);grid.append(tile);}
 el('found').textContent=keys.length ? 'Предметов · '+keys.length : 'Ничего не найдено. Измените запрос или категорию.';update();
}
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(other=>other.setAttribute('aria-pressed',String(b===other)));render();});
el('order')?.addEventListener('change',render);
el('object-search')?.addEventListener('input',render);
el('export-board').addEventListener('click',async()=>{
 const keys=[...saved],button=el('export-board');button.disabled=true;
 try{const photos=await Promise.all(keys.map(async k=>{const im=new Image();im.src='../../assets/'+collection[k].image+'.webp';await im.decode();return im;}));
 const canvas=document.createElement('canvas'),cols=Math.min(keys.length,2);canvas.width=440*cols+48;canvas.height=115+Math.ceil(keys.length/cols)*335;
 const c=canvas.getContext('2d');c.fillStyle='#f6f2e9';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#873d2f';c.font='italic bold 50px Georgia';c.fillText('objet.',24,60);c.font='18px Arial';c.fillText('Моя подборка',24,89);
 photos.forEach((im,i)=>{const x=24+i%cols*440,y=112+Math.floor(i/cols)*335,w=424,h=238,scale=Math.max(w/im.width,h/im.height);
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(im,x+(w-im.width*scale)/2,y+(h-im.height*scale)/2,im.width*scale,im.height*scale);c.restore();
 const item=collection[keys[i]];c.fillStyle='#3a2922';c.font='italic 32px Georgia';c.fillText(item.name,x,y+h+35);c.font='17px Arial';c.fillText(item.type+' · '+item.material,x,y+h+65);});
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));if(!blob)throw Error();
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='objet-selection.jpg';link.textContent='Сохранить подборку в JPEG';link.style.textDecoration='underline';
 const message=el('board-status');
 if(message.dataset.url)URL.revokeObjectURL(message.dataset.url);
 message.dataset.url=link.href;message.replaceChildren(link);link.focus();
 }catch{el('board-status').textContent='Сохранить изображение не удалось. Попробуйте ещё раз.';}finally{button.disabled=false;}
});
render();update();
const initial=new URLSearchParams(location.search).get('item');if(!document.querySelector('.piece-page') && Object.hasOwn(collection,initial))openItem(initial);

const returningPin=document.getElementById(location.hash.slice(1));
if(returningPin?.matches('.room .pin')) returningPin.focus();

document.querySelector('#open-selection')?.addEventListener('click', () => { renderShelf(); el('shelf').showModal(); });
