(() => {
  const $=s=>document.querySelector(s), hero=$('#hero-canvas'),bench=$('#bench-canvas'),proof=$('#proof');
  const station=$('#workshop'), paint=$('#paint'), roll=$('#roll'),sign=$('#sign'),download=$('#download');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), clamp=t=>Math.max(0,Math.min(1,t));
  const hex={red:'#b52f1f',blue:'#304797',black:'#262824'}, inkName={red:'Киноварь',blue:'Кобальт',black:'Сажа'};
  let ink='red', manual=null, assembly=0,position=0,press=0,hasPrint=false,signature='',url='',request=0,pressFrame=0,rollerFrame=0,gesture=0;
  let edition=0;
  let heroTurn=0,heroTilt=0,heroVisible=true,benchVisible=true;
  let lastHero='',lastBench='',lastProof='';
  const size=canvas=>{
    const rect=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,innerWidth<640?1.25:1.6);
    const w=Math.max(1,Math.round(rect.width*ratio)),h=Math.max(1,Math.round(rect.height*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    return w+'x'+h;
  };
  const draw=(canvas,params)=>{window.LiteryPress.draw(canvas,params);canvas.classList.add('ready');};
  function scene() {
    request=0;
    const h=innerHeight,start=$('#set').getBoundingClientRect(),second=paint.getBoundingClientRect();
    const t=clamp((h*.64-start.top)/Math.max(1,start.height*.86));
    assembly=reduced.matches?(second.top<h*.86?1:0):t;
    position=manual??clamp((h*.74-second.top)/Math.max(1,second.height*.73));
    const percent=Math.round(position*100);
    roll.value=percent;$('#percentage').textContent=percent+'%';
    $('#machine-caption').textContent=position>0?'Накат краски · '+inkName[ink]+' · '+percent+'%':assembly>.75?'Зеркальный набор в строку':'Литеры в кассе';
    if(heroVisible) {
      const dim=size(hero),r=reduced.matches?0:clamp(-hero.getBoundingClientRect().top/Math.max(1,hero.clientHeight));
      const key=[dim,r.toFixed(2),heroTurn,heroTilt].join('|');
      if(lastHero!==key){draw(hero,{yaw:r*.15+heroTurn,pitch:heroTilt});lastHero=key;}
    }
    if(benchVisible) {
      const dim=size(bench),key=[dim,assembly.toFixed(2),position.toFixed(2),ink].join('|');
      if(lastBench!==key){draw(bench,{assembly,roll:position,ink});lastBench=key;}
    }
    if(!hasPrint) {
      const dim=size(proof),key=[dim,press,ink].join('|');
      if(lastProof!==key){draw(proof,{assembly:1,roll:1,ink,press,hideRoller:true});lastProof=key;}
    }
  }
  function schedule(){if(!request)request=requestAnimationFrame(scene);}
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(items=>{for(const i of items){if(i.target===hero)heroVisible=i.isIntersecting;else benchVisible=i.isIntersecting;}schedule();});
    io.observe(hero);io.observe(bench);
  }
  hero.addEventListener('pointermove',e=>{if(reduced.matches||e.pointerType!=='mouse')return;const r=hero.getBoundingClientRect();heroTurn=Math.round(((e.clientX-r.left)/r.width-.5)*12)/100;heroTilt=Math.round(((e.clientY-r.top)/r.height-.5)*6)/100;schedule();});
  hero.addEventListener('pointerleave',()=>{heroTurn=0;heroTilt=0;schedule();});
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);reduced.addEventListener('change',schedule);
  function invalidate() {
    gesture++;
    cancelAnimationFrame(pressFrame);press=0;hasPrint=false;lastProof='';
    $('#stamp-action').disabled=false;$('#stamp-action').textContent='Сделать оттиск';
    $('#press-state').textContent='';$('#proof-label').textContent='Форма перед прижимом';
    proof.setAttribute('aria-label','Предпросмотр печатной формы');
    download.hidden=true;download.removeAttribute('href');
    if(url){URL.revokeObjectURL(url);url='';}
    schedule();
  }
  document.querySelectorAll('[data-ink]').forEach(button=>button.addEventListener('click',()=>{
    ink=button.dataset.ink;
    document.querySelectorAll('[data-ink]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    if(position<.05)manual=.55;
    invalidate();
  }));
  sign.addEventListener('input',invalidate);
  roll.addEventListener('input',()=>{cancelAnimationFrame(rollerFrame);manual=Number(roll.value)/100;schedule();});
  $('#run-roller').addEventListener('click',()=>{
    cancelAnimationFrame(rollerFrame);
    if(reduced.matches){manual=1;schedule();return;}
    const start=performance.now();
    const tick=now=>{const t=clamp((now-start)/1250);manual=t*t*(3-2*t);scene();if(t<1)rollerFrame=requestAnimationFrame(tick);};
    rollerFrame=requestAnimationFrame(tick);
  });
  function poster(canvas,layout=edition,color=ink,preview=false) {
    const ctx=canvas.getContext('2d');canvas.width=preview?240:1500;canvas.height=preview?336:2100;ctx.scale(canvas.width/1500,canvas.height/2100);
    ctx.fillStyle='#f1e9d3';ctx.fillRect(0,0,1500,2100);
    let seed=167;
    const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<(preview?700:24500);i++){ctx.fillStyle=i%2?'rgba(78,62,36,.055)':'rgba(255,253,233,.28)';ctx.fillRect(random()*1500,random()*2100,1+random()*2,1);}
    function glyph(ch,x,baseline,sz,fill) {
      ctx.beginPath();
      for(const ring of window.pressOutlines[ch].r){ring.forEach(([u,v],i)=>{if(i)ctx.lineTo(x+u*sz,baseline+v*sz);else ctx.moveTo(x+u*sz,baseline+v*sz);});ctx.closePath();}
      ctx.fillStyle=fill;ctx.fill('evenodd');
    }
    const rule=(y)=>{ctx.fillStyle='#35372c';ctx.fillRect(78,y,1344,3);};
    ctx.fillStyle='#292c24';ctx.font='26px monospace';ctx.fillText('VERLOEN  /  DESIGN & DEVELOPMENT',80,96);
    ctx.textAlign='right';ctx.fillText('ВЫСОКАЯ ПЕЧАТЬ',1420,96);ctx.textAlign='left';rule(117);
    ctx.save();ctx.beginPath();ctx.rect(78,154,1344,1302);ctx.clip();
    if (layout===0) {
      glyph('v',670,1390,1720,hex[color]);glyph('.',1232,1442,900,hex[color]);
    } else if (layout===1) {
      for(let line=0;line<4;line++){
        let left=line%2 ? -100 : 55;
        for(const letter of 'verloen.'){const width=window.pressOutlines[letter].w*435;glyph(letter,left+width/2,510+line*290,435,hex[color]);left+=width+21;}
      }
    } else {
      glyph('v',425,1010,1210,hex[color]);glyph('e',1010,1455,1160,'#252821');
    }
    ctx.restore();
    const word=[...'verloen.'],spacing=.065;
    const total=word.reduce((sum,l)=>sum+window.pressOutlines[l].w+spacing,0)-spacing;
    const sz=1340/total;let x=80;
    word.forEach(l=>{const w=window.pressOutlines[l].w*sz;glyph(l,x+w/2,1648,sz,'#282921');x+=w+spacing*sz;});
    for(let i=0;i<(preview?120:7400);i++){ctx.fillStyle='rgba(248,239,212,.32)';ctx.fillRect(78+random()*1344,155+random()*1500,1+random()*2,1);}
    rule(1714);ctx.fillStyle='#383a30';ctx.font='25px monospace';ctx.fillText('ЛИТЕРЫ   /   АВТОРСКИЙ ОТТИСК',80,1784);ctx.textAlign='right';ctx.fillText(inkName[color].toUpperCase(),1420,1784);ctx.textAlign='left';
    ctx.fillStyle='#262920';ctx.font='bold 72px Georgia,serif';
    const name=(!preview && signature)||'Мастерская Verloen';let fs=72;
    while(ctx.measureText(name).width>1320&&fs>24){ctx.font='bold '+(--fs)+'px Georgia,serif';}
    ctx.fillText(name,78,1937);rule(2003);ctx.font='22px monospace';ctx.fillText('VERLOEN.',80,2044);
    ctx.textAlign='right';ctx.fillText('НАБОР / НАКАТ / ОТТИСК',1420,2044);ctx.textAlign='left';
  }
  const editionButtons=[...document.querySelectorAll('[data-edition]')];
  editionButtons.forEach((button,i)=>{
    poster(button.querySelector('canvas'),i,['red','blue','black'][i],true);
    button.addEventListener('click',()=>{
      edition=i;
      editionButtons.forEach((b,index)=>b.setAttribute('aria-pressed',String(index===i)));
      invalidate();
    });
  });
  function showPrint(number) {
    if(number!==gesture)return;
    hasPrint=true;poster(proof);proof.classList.add('ready');$('#proof-fallback').hidden=true;
    $('#proof-label').textContent=inkName[ink]+' · готовый оттиск';proof.setAttribute('aria-label','Плакат verloen., '+inkName[ink]+(signature?', '+signature:''));
    $('#stamp-action').disabled=false;$('#stamp-action').textContent='Напечатать ещё раз';$('#press-state').textContent='Оттиск готов.';
    proof.toBlob(blob=>{
      if(number!==gesture||!blob)return;
      if(url)URL.revokeObjectURL(url);
      url=URL.createObjectURL(blob);download.href=url;download.hidden=false;
    },'image/png');
  }
  $('#press-form').addEventListener('submit',event=>{
    event.preventDefault();invalidate();signature=sign.value.trim();const number=gesture;
    $('#stamp-action').disabled=true;$('#press-state').textContent='Бумага под прессом…';
    if(reduced.matches){showPrint(number);return;}
    const begin=performance.now();
    const tick=now=>{if(number!==gesture)return;const t=clamp((now-begin)/740);press=Math.min(1,t*1.6);scene();if(t<1)pressFrame=requestAnimationFrame(tick);else showPrint(number);};
    pressFrame=requestAnimationFrame(tick);
  });
  scene();
})();
