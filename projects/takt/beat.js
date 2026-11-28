(() => {
  const presets={break:[[0,4,7],[2,6],[0,2,4,6,7]],house:[[0,2,4,6],[2,6],[1,3,5,7]],half:[[0,5],[4],[0,2,3,6]]};
  const names=['Kick','Snare','Hat'];
  const run=document.getElementById('run'), status=document.getElementById('beat-status'), tempo=document.getElementById('tempo'), menu={value:'break'};
  const levels=[85,65,55], muted=[false,false,false], channels=[];
  const presetNames={break:'Breaks',house:'House',half:'Half time'}, presetTempo={break:96,house:124,half:76};
  const get=id=>document.getElementById(id);
  const buttons=[];let state=[],ctx,noise,timer,position=0,version=0;
  for(let row=0;row<3;row++){
    const track=document.createElement('div');track.className='track';
    const label=document.createElement('span');label.textContent=names[row];track.append(label);
    buttons[row]=[];
    for(let n=0;n<8;n++){
      const b=document.createElement('button');b.className='pad-key';b.setAttribute('aria-label',names[row]+', шаг '+(n+1));
      b.addEventListener('click',()=>{state[row][n]=!state[row][n];b.setAttribute('aria-pressed',String(state[row][n]));save();});
      buttons[row].push(b);track.append(b);
    }
    document.getElementById('pads').append(track);
  }
  function preset(){
    state=presets[menu.value].map(steps=>Array.from({length:8},(_,n)=>steps.includes(n)));
    buttons.forEach((track,r)=>track.forEach((b,n)=>b.setAttribute('aria-pressed',String(state[r][n]))));
  }
  function stop(){
    version++;clearTimeout(timer);timer=null;position=0;run.textContent='Пуск';run.setAttribute('aria-pressed','false');
    get('play-state').textContent='STOP'; draw(-1);buttons.flat().forEach(b=>b.classList.remove('playing'));status.textContent='Петля остановлена.';
  }
  function noiseBuffer(context){
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*.24),context.sampleRate);const samples=buffer.getChannelData(0);let seed=7727;
    for(let n=0;n<samples.length;n++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[n]=seed/2147483648-1;}
    return buffer;
  }
  function hit(row,context=ctx,buffer=noise,t=context.currentTime){
    if(muted[row]||!levels[row])return;
    const duration=[.20,.13,.065][row],amp=context.createGain(),src=row===0?context.createOscillator():context.createBufferSource();
    if(row===0){src.frequency.setValueAtTime(110,t);src.frequency.exponentialRampToValueAtTime(43,t+duration);src.connect(amp);}
    else{const filter=context.createBiquadFilter();filter.type='highpass';filter.frequency.value=row===1?1050:6800;src.buffer=buffer;src.connect(filter).connect(amp);}
    amp.gain.setValueAtTime(.00001,t);amp.gain.exponentialRampToValueAtTime((row===0?.25:.16)*levels[row]/100,t+.004);amp.gain.exponentialRampToValueAtTime(.00001,t+duration);
    amp.connect(context.destination);src.start(t);src.stop(t+duration+.005);
  }
  function tick(){
    buttons.forEach((track,r)=>{track.forEach((b,n)=>b.classList.toggle('playing',n===position));if(state[r][position])hit(r);});
    draw(position);position=(position+1)%8;timer=setTimeout(tick,30000/Number(tempo.value));
  }
  run.addEventListener('click',async()=>{
    if(run.getAttribute('aria-pressed')==='true'){stop();return;}
    const token=++version;run.setAttribute('aria-pressed','true');run.textContent='Стоп';
    try {
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;ctx=new Audio();
        noise=noiseBuffer(ctx);
      }
      if(ctx.state!=='running')await ctx.resume();
      if(version!==token)return;
      get('play-state').textContent='PLAY';status.textContent='Петля звучит. Меняйте шаги во время воспроизведения.';tick();
    }catch{stop();status.textContent='Этот браузер не смог включить звук.';}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  document.querySelectorAll('[data-pan]').forEach(b=>b.addEventListener('click',()=>{if(run.getAttribute('aria-pressed')==='true')stop();}));
  function draw(active=-1){
    const c=get('overview').getContext('2d');c.clearRect(0,0,840,110);
    for(let n=0;n<8;n++){const x=6+n*104;if(active===n){c.fillStyle='#78905d55';c.fillRect(x-3,0,100,110);}
      for(let r=0;r<3;r++){const y=23+r*32,amp=state[r][n]&&!muted[r]?levels[r]*.2:0;c.beginPath();c.moveTo(x,y);
        for(let i=0;i<98;i++)c.lineTo(x+i,y-amp*Math.sin(i*(r+1)*.29)*Math.exp(-i/(16+r*2)));
        c.strokeStyle='#33442b';c.lineWidth=2;c.stroke();}}
  }
  function refresh(){
    get('session-name').textContent=presetNames[menu.value];get('screen-tempo').textContent=get('bpm').textContent=tempo.value+' BPM';
    document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===menu.value)));
    channels.forEach(({slider,out,mute},r)=>{slider.value=levels[r];out.textContent=levels[r]+'%';mute.setAttribute('aria-pressed',String(muted[r]));mute.textContent=muted[r]?'Включить':'Заглушить';});
    buttons.forEach((row,r)=>row.forEach((b,i)=>b.setAttribute('aria-pressed',String(state[r][i]))));draw();
  }
  function save(){refresh();try{localStorage.setItem('takt.session.v1',JSON.stringify({key:menu.value,state,levels,muted,tempo:Number(tempo.value)}));get('saved').textContent='Сохранено на устройстве';}catch{get('saved').textContent='Сессия в этой вкладке';}}
  for(let r=0;r<3;r++){
    const ch=document.createElement('div'),lab=document.createElement('label'),out=document.createElement('output'),slider=document.createElement('input'),mute=document.createElement('button');
    ch.className='channel';lab.textContent=names[r]+' ';slider.id='vol-'+r;lab.htmlFor=slider.id;slider.type='range';slider.min=0;slider.max=100;slider.setAttribute('aria-label','Громкость '+names[r]);
    lab.append(out);slider.oninput=()=>{levels[r]=Number(slider.value);save();};mute.onclick=()=>{muted[r]=!muted[r];save();};channels.push({slider,out,mute});ch.append(lab,slider,mute);get('channels').append(ch);
  }
  function snapshot(){return {key:menu.value,state:state.map(r=>[...r]),levels:[...levels],muted:[...muted],tempo:Number(tempo.value)};}
  function apply(s){menu.value=s.key;state=s.state;levels.splice(0,3,...s.levels);muted.splice(0,3,...s.muted);tempo.value=s.tempo;}
  preset();
  try{const s=JSON.parse(localStorage.getItem('takt.session.v1'));if(s&&Object.hasOwn(presets,s.key)&&Array.isArray(s.state)&&s.state.length===3&&s.state.every(r=>Array.isArray(r)&&r.length===8&&r.every(v=>typeof v==='boolean'))&&Array.isArray(s.levels)&&s.levels.length===3&&s.levels.every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&Array.isArray(s.muted)&&s.muted.length===3&&s.muted.every(v=>typeof v==='boolean')&&Number.isFinite(s.tempo)&&s.tempo>=60&&s.tempo<=150)apply(s);}catch{}
  refresh();tempo.oninput=save;
  document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{const prev=snapshot();stop();menu.value=b.dataset.preset;tempo.value=presetTempo[menu.value];preset();save();
    status.textContent='Загружен '+presetNames[menu.value]+'. ';const undo=document.createElement('button');undo.textContent='Отменить замену';undo.style.textDecoration='underline';undo.onclick=()=>{stop();apply(prev);save();status.textContent='Предыдущий рисунок восстановлен.';};status.append(undo);});
  get('wav').onclick=async()=>{
    const button=get('wav');button.disabled=true;const bpm=Number(tempo.value),name=menu.value;
    try{
      const rate=44100,step=30/bpm,offline=new OfflineAudioContext(1,Math.round(32*step*rate),rate),buf=noiseBuffer(offline);
      for(let n=0;n<32;n++)for(let r=0;r<3;r++)if(state[r][n%8])hit(r,offline,buf,n*step);
      const rendered=await offline.startRendering(),samples=rendered.getChannelData(0),wav=new ArrayBuffer(44+samples.length*2),view=new DataView(wav);
      const text=(o,s)=>{for(let i=0;i<s.length;i++)view.setUint8(o+i,s.charCodeAt(i));};
      text(0,'RIFF');view.setUint32(4,wav.byteLength-8,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,samples.length*2,true);
      samples.forEach((v,i)=>view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,v))*32767),true));
      const a=document.createElement('a');a.download='takt-'+name+'-'+bpm+'bpm.wav';a.href=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));a.textContent='Сохранить четыре такта в WAV';a.style.textDecoration='underline';
      if(status.dataset.url)URL.revokeObjectURL(status.dataset.url);
      status.dataset.url=a.href;status.replaceChildren(a);a.focus();
    }catch{status.textContent='В этом браузере не удалось создать WAV.';}finally{button.disabled=false;}
  };
  get('help').onclick=()=>get('manual').showModal();get('sound-check').onclick=()=>{stop();get('listen').showModal();};
  document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
})();
