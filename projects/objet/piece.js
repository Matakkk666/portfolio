const careNotes = {
 seat:['textile','Приглушённое букле приятно рядом с гладким деревом. Мягкая щётка сохраняет рельеф ткани.'],
 light:['glass','Поставьте лампу ниже уровня глаз. Светлый керамический купол рассеивает свет по столешнице.'],
 vase:['glass','Оставьте вокруг вазы свободное пространство. На светлой стене будет видна тёплая тень янтарного стекла.'],
 throw:['textile','Сложите плед вдвое, оставив край видимым. Шерстяной рельеф раскрывается при боковом свете.'],
 table:['wood','Сочетайте дуб с мягкой обивкой или матовой керамикой. Под горячие чашки положите подставки.'],
 stool:['metal','Гладкая эмаль оттеняет мягкие ткани. Регулярно проверяйте накладки на опорах.']
};
const requested=new URLSearchParams(location.search).get('item');
const key=Object.hasOwn(collection,requested)?requested:'seat', piece=collection[key], ids=Object.keys(collection);
const base = piece.base || key;
const next=ids[(ids.indexOf(key)+1)%ids.length];
document.title=piece.name+' · Objet';
el('piece-name').textContent=piece.name;el('piece-kind').textContent=piece.type+' · '+piece.material;
el('piece-story').textContent=piece.story;
const variantsList = document.getElementById('piece-finishes');
if (variantsList) {
  for (const [variantKey, item] of Object.entries(collection)) {
    if (item.base !== base) continue;
    const link = document.createElement('a');
    link.href = 'piece.html?item=' + variantKey;
    link.textContent = item.finish;
    if (variantKey === key) link.setAttribute('aria-current','page');
    variantsList.append(link);
  }
  document.getElementById('piece-finish').textContent = piece.finish;
}
if (el('piece-size') && el('piece-price') && piece.price) {
  el('piece-size').textContent = piece.size;
  el('piece-price').textContent = piece.price.toLocaleString('ru-RU') + ' ₽';
}
el('piece-place').textContent=piece.place+'.';
el('piece-care').textContent=careNotes[base][1];el('care-link').href='care.html#'+careNotes[base][0];
const image = el('piece-image');
image.src = '../../assets/' + (base === 'vase' ? 'objet-ambre-hand' : piece.image) + '.webp';
image.alt = base === 'vase' ? 'Рука придерживает вазу Ambre за горлышко и показывает масштаб предмета' : piece.type + ' ' + piece.name;
el('next-piece').textContent='Дальше в коллекции · '+collection[next].name;el('next-piece').href='piece.html?item='+next;
function syncPiece(){el('piece-save').textContent=saved.has(key)?'Убрать с полки':'На мою полку';el('piece-save').setAttribute('aria-pressed',saved.has(key));}
el('piece-save').onclick=()=>{if(saved.has(key))saved.delete(key);else saved.add(key);update();syncPiece();};
el('shelf').addEventListener('close',syncPiece);syncPiece();

if(new URLSearchParams(location.search).get('from')==='room' && ['seat','light','table'].includes(key)){
  const back=document.querySelector('.piece-page > a');
  back.href='room.html#pin-'+key;
  back.textContent='В комнату · '+piece.name;
}
