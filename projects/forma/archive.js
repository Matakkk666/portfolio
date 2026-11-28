const param = new URLSearchParams(location.search).get('p');
const i = Math.max(0,dossiers.findIndex(p => p.id === param));
const d = dossiers[i], next = dossiers[(i+1)%dossiers.length];
const get = id => document.getElementById(id);
for (const k of ['category','material','axis','subtitle']) get(k).textContent = d[k];
get('title').textContent = d.name;
document.title = d.name + ' · Forma';
get('photo').src = '../../assets/'+d.photo+'.webp';get('photo').alt = d.alt;
d.texts.forEach(text => {const p=document.createElement('p'); p.textContent=text;get('story').append(p);});
get('next-case').textContent = 'Следующий проект · '+next.name;
get('next-case').href = 'case.html?p='+next.id;
function draw(layer) {
  renderPlan(get('drawing'),d,layer);
  get('zone').textContent=layer==='route'?'Путь посетителя':'Объём и пустота';
  get('note').textContent=layer==='route'?d.walk:d.plan;
  document.querySelectorAll('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layer===layer)));
}
document.querySelectorAll('[data-layer]').forEach(b=>b.addEventListener('click',()=>{setFormaSelection({layer:b.dataset.layer});draw(b.dataset.layer)}));
function restoreLayer(){draw(new URLSearchParams(location.search).get('layer')==='route'?'route':'space');}
window.addEventListener('popstate',restoreLayer); restoreLayer();
