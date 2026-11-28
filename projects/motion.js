// Apply short, one-time transitions as the content enters the reading area.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const easing = 'cubic-bezier(.19,.72,.23,1)';
  const active = new Set();
  function play(element, frames, duration, delay=0) {
    if (!element || reduced.matches) return;
    const animation=element.animate(frames,{duration,delay,easing,fill:'backwards'});
    active.add(animation);
    const release=()=>active.delete(animation);
    animation.onfinish=release; animation.oncancel=release;
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)active.forEach(animation=>animation.cancel());});
  const dissolve=[{opacity:.35,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}];
  const aperture=[{clipPath:'inset(0 0 14% 0)',opacity:.55},{clipPath:'inset(0)',opacity:1}];
  const print=[{transform:'translateX(-14px)',opacity:.3},{transform:'translateX(0)',opacity:1}];
  const reveal=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;reveal.unobserve(target);
      const frames=target.matches('.plate-view,.atelier img,.poster,.field-cover')?aperture:target.matches('.register,.show,.folio-entries section')?print:dissolve;
      play(target,frames,620);
    }
  },{threshold:.08});
  const selector='.house-card,.trail-guide,.field-index a,.field-cover,.field-reading section,.folio-entries section,.register,.plate-view,.atelier img,.editor,.salon,.journal article,.piece-columns section,.care-page article,.poster,.venue-grid article,.film-body section';
  document.querySelectorAll(selector).forEach(element=>reveal.observe(element));
  play(document.querySelector('.arrival img,.premiere .frame'),[{transform:'scale(1.07)'},{transform:'scale(1)'}],1800);
  play(document.querySelector('.arrival h1,.feature-copy h1,.film-lead h1,.edition-intro h1'),dissolve,810);
  play(document.querySelector('.edition-still'),aperture,900);
  document.addEventListener('load',event=>{
    const image=event.target;
    if(image instanceof HTMLImageElement && image.matches('#plate-photo,#moment-image,#trail-photo')) play(image,aperture,480);
  },true);
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-mode="plan"]')) play(document.querySelector('#plate-plan'),print,450);
  });
  const grid=document.querySelector('#product-grid');
  if(grid){
    function printTiles(){[...grid.children].forEach((tile,i)=>play(tile,dissolve,450,Math.min(i,5)*42));}
    new MutationObserver(printTiles).observe(grid,{childList:true});printTiles();
  }
})();
