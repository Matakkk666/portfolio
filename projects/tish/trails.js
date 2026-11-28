(() => {
  const paths=[
    {name:'Тропа к озеру',length:'2,4 км · около 50 минут',image:'../../assets/tish-lake.webp',alt:'Тихое озеро с соснами вдоль берега',stops:['Старт у террасы дома','Поворот у сосновой поляны','Берег озера'],desc:'От дома тропа идёт между соснами, огибает поляну и выходит к светлой полоске воды. На берегу удобно остановиться с термосом.', points:[[84,232],[135,210],[190,148],[273,133],[317,91],[377,79]]},
    {name:'Круг по бору',length:'1,2 км · около 25 минут',image:'assets/forest.webp',alt:'Солнечный свет в сосновом лесу',stops:['Старт у крыльца','Поляна под старыми соснами','Возвращение к дому'],desc:'Короткая петля начинается у крыльца. За поляной поверните обратно к домам: маршрут успевает сменить и свет, и запах леса.',points:[[84,232],[130,184],[218,170],[252,223],[178,260],[84,232]]}
  ];
  const buttons=document.querySelectorAll('[data-trail]'), canvas=document.getElementById('trail-chart');
  function draw(path){
    const c=canvas.getContext('2d');c.clearRect(0,0,470,310);
    c.fillStyle='#dddcc0';c.fillRect(0,0,470,310);
    c.strokeStyle='#c5c3a6';c.lineWidth=1;
    for(let n=0;n<12;n++){c.beginPath();for(let x=-15;x<=480;x+=4){const y=18+n*26+Math.sin(x*.012+n*.2)*17+Math.sin(x*.029)*4;x===-15?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();}
    c.fillStyle='#92aba4';c.beginPath();c.moveTo(340,0);c.bezierCurveTo(410,44,304,54,365,100);c.bezierCurveTo(402,128,386,151,470,161);c.lineTo(470,0);c.fill();
    c.fillStyle='#758268';for(let n=0;n<68;n++){const x=(n*97+15)%370+5,y=(n*91+11)%300+5;if(x>295&&y<110)continue;c.beginPath();c.moveTo(x,y-3);c.lineTo(x-3,y+3);c.lineTo(x+3,y+3);c.fill();}
    c.lineWidth=4;c.strokeStyle='#994e28';c.setLineDash([4,5]);c.lineCap='round';c.beginPath();path.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
    for(const [x,y] of [path.points[0],path.points[2],path.points.at(-1)]){c.fillStyle='#f4efda';c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();c.strokeStyle='#844626';c.lineWidth=2;c.stroke();}
    c.font='15px Georgia';c.fillStyle='#344637';c.fillText('Дома',58,258);c.fillText('Озеро',408,60);
  }
  function select(i){
    const p=paths[i];document.getElementById('trail-title').textContent=p.name;
    document.getElementById('trail-distance').textContent=p.length;document.getElementById('trail-desc').textContent=p.desc;
    const img=document.getElementById('trail-photo');img.src=p.image;img.alt=p.alt;
    const stops=document.getElementById('trail-stops');stops.replaceChildren();p.stops.forEach(s=>{const li=document.createElement('li');li.textContent=s;stops.append(li);});
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));canvas.setAttribute('aria-label','Схема прогулки: '+p.name);draw(p);
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));select(0);
})();
