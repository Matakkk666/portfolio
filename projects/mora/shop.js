(() => {
  const el=id=>document.getElementById(id);
  const series={
    terra:{name:'Terra',rate:45000,finish:'oak',counter:'stone'},
    lino:{name:'Lino',rate:37000,finish:'olive',counter:'wood'},
    argilla:{name:'Argilla',rate:53000,finish:'clay',counter:'quartz'}
  };
  const finishes={
    oak:{name:'Дымчатый дуб',rate:23500,note:'Натуральный шпон с открытой порой.'},
    clay:{name:'Тёплая глина',rate:18000,note:'Матовая эмаль с мягким терракотовым оттенком.'},
    olive:{name:'Сухая олива',rate:16500,note:'Шёлковистая матовая поверхность приглушённого зелёного цвета.'}
  };
  const counters={stone:{name:'Травертин',rate:42000},quartz:{name:'Кварц',rate:32000},wood:{name:'Массив',rate:22500}};
  const layouts={straight:'В одну линию',corner:'Угловая',u:'П-образная',island:'С островом'};
  let finish='oak',counter='stone',download='';
  const amount=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
  const meters=mm=>(mm/1000).toLocaleString('ru-RU',{minimumFractionDigits:1})+' м';
  function choice(){
    const collection=series[el('series').value],layout=el('layout').value;
    const main=Number(el('length').value),side=Number(el('side').value);
    const count=layout==='straight'?0:layout==='u'?2:1;
    const run=(main+count*side)/1000;
    const rows=[
      ['Корпуса и внутреннее наполнение',run*collection.rate],
      ['Фасады · '+finishes[finish].name,run*finishes[finish].rate],
      ['Столешница · '+counters[counter].name,(run+(layout==='island'?side/2000:0))*counters[counter].rate],
      ['Сборка и монтаж',22000+run*3200+count*3500]
    ].map(([name,value])=>[name,Math.round(value/100)*100]);
    const dims=meters(main)+(count?' + '+(count===2?'2 × ':'')+meters(side):'');
    const desc=[layouts[layout],dims,finishes[finish].name,counters[counter].name].join(' · ');
    return {collection,layout,main,side,rows,dims,desc,total:rows.reduce((a,row)=>a+row[1],0)};
  }
  function draw(data){
    const cvs=el('scheme'),ctx=cvs.getContext('2d'); if(!ctx)return;
    const {main,side,layout}=data,depth=600;
    const height=layout==='island'?2500:layout==='straight'?1700:depth+side;
    const extent=layout==='island'?Math.max(main,side):main;
    const scale=Math.min(730/extent,310/height);
    ctx.clearRect(0,0,920,460);
    ctx.fillStyle='#46533d';ctx.font='22px sans-serif';ctx.textAlign='center';ctx.fillText(meters(main),460,37);
    ctx.save();ctx.translate((920-main*scale)/2,77);ctx.scale(scale,scale);
    ctx.lineWidth=2/scale;ctx.strokeStyle='#4b563d';
    function row(x,y,w,h,vertical=false){
      ctx.fillStyle='#c7ceb7';ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
      const n=Math.max(1,Math.round((vertical?h:w)/600));
      for(let i=1;i<n;i++){const f=i/n;ctx.beginPath();ctx.moveTo(x+(vertical?0:w*f),y+(vertical?h*f:0));ctx.lineTo(x+(vertical?w:w*f),y+(vertical?h*f:h));ctx.stroke();}
    }
    row(0,0,main,depth);
    if(layout==='u'||layout==='corner')row(main-depth,depth,depth,side,true);
    if(layout==='u')row(0,depth,depth,side,true);
    if(layout==='island')row((main-side)/2,1600,side,900);
    // Keep the zones in the same coordinates as the sink and hob symbols.
    const sinkEnd = main * .18 + 400;
    const hobStart = main * .64 - 72;
    const bands = [
      [main * .18, 400, '#357484'],
      [sinkEnd, hobStart - sinkEnd, '#b7892d'],
      [hobStart, 309, '#a64c39']
    ];
    for (const [x,width,color] of bands) {
      ctx.fillStyle = color;
      ctx.fillRect(x, 490, width, 100);
    }
    ctx.lineWidth=1.4/scale;ctx.fillStyle='#f7f7e8';ctx.fillRect(main*.18,100,400,360);ctx.strokeRect(main*.18,100,400,360);
    for(let x=0;x<2;x++)for(let y=0;y<2;y++){ctx.beginPath();ctx.arc(main*.64+x*165,178+y*212,72,0,2*Math.PI);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(0,-110);ctx.lineTo(main,-110);
    for(const x of [0,main]){ctx.moveTo(x,-140);ctx.lineTo(x,-80);}ctx.stroke();ctx.restore();
    cvs.setAttribute('aria-label',data.desc+'. Слева направо: мойка, рабочая поверхность, плита.');
    const preview = el('brief-scheme');
    const previewContext = preview.getContext('2d');
    if (previewContext) {
      previewContext.clearRect(0,0,preview.width,preview.height);
      previewContext.drawImage(cvs,0,0);
    }
    preview.setAttribute('aria-label', layouts[layout] + ', ' + data.dims);
  }
  function clearFile(){
    el('receipt').hidden=true;
    if(download){URL.revokeObjectURL(download);download='';}
    el('save').removeAttribute('href');
  }
  function render(){
    clearFile();const data=choice(),sample=document.querySelector('.sample');
    const room = el('finish-room');
    const photo = finish === 'oak' ? 'kitchen.webp' : 'finish-' + finish + '.webp';
    if (room.getAttribute('src') !== photo) room.src = photo;
    room.alt = 'Кухня с фасадами «' + finishes[finish].name + '»';
    const briefRoom = el('brief-room');
    if (briefRoom.getAttribute('src') !== photo) briefRoom.src = photo;
    briefRoom.alt = room.alt;
    el('brief-layout').textContent = layouts[data.layout];
    el('brief-finish').textContent = finishes[finish].name;
    el('counter-caption').textContent = 'Столешница · ' + counters[counter].name;
    sample.dataset.finish=finish;sample.dataset.counter=counter;
    el('finish-name').textContent=finishes[finish].name;
    el('finish-info').textContent=finishes[finish].note+' Столешница — '+counters[counter].name.toLowerCase()+'.';
    for(const [key,val] of [['material',finish],['counter',counter],['collection',el('series').value]]){
      for(const b of document.querySelectorAll('button[data-'+key+']')){
        const on=b.dataset[key]===val;b.setAttribute('aria-pressed',String(on));
        if(key==='collection')b.textContent=(on?'Выбрана ':'Выбрать ')+series[b.dataset.collection].name;
      }
    }
    el('length-out').textContent=meters(data.main);el('side-out').textContent=meters(data.side);
    el('side-field').hidden=data.layout==='straight';
    el('side-label').textContent=data.layout==='island'?'Длина острова':data.layout==='u'?'Каждая боковая секция':'Боковая секция';
    el('scheme-series').textContent=data.collection.name;
    el('plan-note').textContent=layouts[data.layout]+' · '+data.dims+(data.layout==='u'||data.layout==='corner'?'. Боковые секции измерены от переднего края основного ряда.':'');
    el('estimate').textContent=amount(data.total);el('budget-caption').textContent=data.collection.name+' · '+data.dims;
    el('breakdown').replaceChildren(...data.rows.map(([name,cost])=>{
      const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;dd.textContent=amount(cost);row.append(dt,dd);return row;
    }));
    el('budget-total').textContent=amount(data.total);el('brief-price').textContent=amount(data.total);
    el('brief-name').textContent=data.collection.name;el('brief-config').textContent=data.desc;
    draw(data);
  }
  function setSeries(key){el('series').value=key;finish=series[key].finish;counter=series[key].counter;render();}
  document.querySelectorAll('button[data-collection]').forEach(b=>b.onclick=()=>setSeries(b.dataset.collection));
  document.querySelectorAll('[data-configure]').forEach(link => {
    link.addEventListener('click', () => {
      el('layout').value = link.dataset.layout;
      el('length').value = link.dataset.length;
      el('side').value = link.dataset.side;
      setSeries(link.dataset.configure);
    });
  });
  document.querySelectorAll('button[data-material]').forEach(b=>b.onclick=()=>{finish=b.dataset.material;render();});
  document.querySelectorAll('button[data-counter]').forEach(b=>b.onclick=()=>{counter=b.dataset.counter;render();});
  el('series').onchange=()=>setSeries(el('series').value);el('length').oninput=render;el('side').oninput=render;el('layout').onchange=render;
  el('use-case').onclick=()=>{el('layout').value='island';el('length').value=4200;el('side').value=1800;setSeries('terra');location.hash='plan';el('series').focus({preventScroll:true});};
  el('stage').onchange=clearFile;el('wish').oninput=clearFile;
  el('measure-form').onsubmit=event=>{
    event.preventDefault();clearFile();const data=choice();
    const brief=['Mora · Бриф для замера',data.collection.name,data.desc,'',...data.rows.map(([s,n])=>s+' — '+amount(n)),'Итого — '+amount(data.total),'','Стадия помещения — '+el('stage').value,'Пожелания — '+(el('wish').value.trim()||'не указаны'),'','Подборка демонстрационного магазина Verloen.'];
    download=URL.createObjectURL(new Blob(['\uFEFF'+brief.join('\n')],{type:'text/plain;charset=utf-8'}));
    el('save').href=download;el('receipt-message').textContent='Бриф готов. '+data.collection.name+' · '+data.dims+' · '+amount(data.total);
    el('receipt').hidden=false;el('save').focus();
  };
  render();
})();
