(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'verloen-cover-flight';
  const routes = {
    forma: ['assets/courtyard.webp', '#plate-photo'],
    objet: ['assets/objet-vase.webp', '#piece-image'],
    tish: ['projects/tish/assets/arrival.webp', '.arrival > img'],
    smena: ['assets/film-ferry.webp', '.hero > img']
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-cover]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || motion.matches) return;
    const photo = document.getElementById(link.dataset.cover);
    if (!photo || !photo.naturalWidth) return;
    const {left, top, width, height, bottom} = photo.getBoundingClientRect();
    if (bottom <= 0 || top >= innerHeight || !width || !height) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({url:link.href, image:photo.currentSrc, left, top, width, height, time:Date.now(), position:getComputedStyle(photo).objectPosition}));
    } catch { /* The link works with storage disabled. */ }
  });

  const scene = document.querySelector('.next-scene');
  if (scene && !motion.matches && 'IntersectionObserver' in window && scene.animate) {
    const departing = scene.querySelector('.scene-leave');
    departing.style.opacity = '1';
    const reveal = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      reveal.disconnect();
      departing.style.opacity = '0';
      if (!motion.matches) departing.animate([{opacity:1,transform:'scale(1.035)'},{opacity:0,transform:'none'}],{duration:1400,easing:'ease-in-out'});
    }, {threshold:.17});
    reveal.observe(scene);
  }

  const frame = document.getElementById('site-frame');
  if (!frame) return;
  let start;
  try {
    start = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
  } catch { return; }
  const route = routes[new URL(location.href).searchParams.get('site')];
  if (!route || !start || motion.matches || !frame.animate || start.url !== location.href || Date.now()-start.time > 9000 ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward' || new URL(route[0],location.href).href !== start.image) return;

  const layer = document.createElement('div');
  layer.className = 'cover-flight';
  layer.setAttribute('aria-hidden','true');
  const print = new Image();
  print.src = start.image;
  const box = rect => ({left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  Object.assign(print.style,box(start),{objectPosition:start.position});
  layer.append(print);
  document.body.append(layer);
  const dismiss = () => layer.remove();
  const timeout = setTimeout(dismiss, 2400);
  window.addEventListener('pagehide', dismiss, {once:true});
  motion.addEventListener('change', dismiss, {once:true});

  async function land() {
    const target = frame.contentDocument?.querySelector(route[1]);
    if (!target || !layer.isConnected) return;
    try {
      await Promise.all([target.decode(),print.decode()]);
      if (!layer.isConnected || target.currentSrc !== start.image) return;
      const viewport = frame.getBoundingClientRect();
      let dest = target.getBoundingClientRect();
      if (dest.top > viewport.height * .72) {
        target.scrollIntoView({block:'center',behavior:'instant'});
      }
      dest = target.getBoundingClientRect();
      if (!dest.width || !dest.height) return;
      const end = box({left:dest.left+viewport.left,top:dest.top+viewport.top,width:dest.width,height:dest.height});
      clearTimeout(timeout);
      layer.animate([{backgroundColor:'#141512'},{backgroundColor:'transparent'}],{duration:850,fill:'forwards'});
      const travel = print.animate([{...box(start),objectPosition:start.position},{...end,objectPosition:frame.contentWindow.getComputedStyle(target).objectPosition}],{duration:850,easing:'cubic-bezier(.22,.74,.2,1)',fill:'forwards'});
      await travel.finished;
      if (layer.isConnected) await print.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).finished;
    } catch { /* A user can navigate away while the cover lands. */ }
    finally { clearTimeout(timeout); dismiss(); }
  }
  if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.querySelector(route[1])) land();
  else frame.addEventListener('load',land,{once:true});
})();
