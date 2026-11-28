const buildings=document.querySelectorAll('[data-building]'), modes=document.querySelectorAll('[data-mode]');
let current=dossiers[0], mode='photo';
function update(){
  const image=document.getElementById('plate-photo'),canvas=document.getElementById('plate-plan');
  image.src='../../assets/'+current.photo+'.webp';image.alt=current.alt;image.hidden=mode==='plan';canvas.hidden=!image.hidden;
  if(!canvas.hidden)renderPlan(canvas,current,'route');
  document.getElementById('plate-heading').textContent=current.name;
  document.getElementById('plate-note').textContent=mode==='plan'?current.walk:current.subtitle+'.';
  document.getElementById('plate-open').href='case.html?p='+current.id+'&mode='+mode+(mode==='plan'?'#plan':'');
  buildings.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.building===current.id)));
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
}

const picker=document.getElementById('building-choice');
function selectBuilding(id,nextMode,record) {
  current=dossiers.find(d=>d.id===id)||dossiers[0];
  mode=nextMode==='plan'?'plan':'photo';
  picker.value=current.id;
  if(record) setFormaSelection({p:current.id,mode});
  update();
}
function restore() {
  const p=new URLSearchParams(location.search);
  selectBuilding(p.get('p'),p.get('mode'),false);
}
buildings.forEach(b=>b.addEventListener('click',()=>selectBuilding(b.dataset.building,mode,true)));
modes.forEach(b=>b.addEventListener('click',()=>selectBuilding(current.id,b.dataset.mode,true)));
picker.addEventListener('change',()=>selectBuilding(picker.value,mode,true));
window.addEventListener('popstate',restore);
restore();
