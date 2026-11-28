(() => {
  let embedded = false;
  if (window.parent !== window) {
    try { embedded = new URLSearchParams(parent.location.search).get('site')==='forma'; } catch {}
  }
  function outerAddress(inner) {
    const url = new URL(parent.location.href);
    const page = inner.pathname.split('/').pop().replace(/\.html$/,'');
    for (const key of ['page','p','mode','layer']) url.searchParams.delete(key);
    if (page !== 'index') url.searchParams.set('page',page);
    for (const key of ['p','mode','layer']) if(inner.searchParams.has(key)) url.searchParams.set(key,inner.searchParams.get(key));
    url.hash=inner.hash;
    return url;
  }
  window.setFormaSelection = (values) => {
    const inner = new URL(location.href);
    for (const [key,value] of Object.entries(values)) inner.searchParams.set(key,value);
    if(inner.href===location.href) return;
    if (embedded) {
      parent.history.pushState(null,'',outerAddress(inner));
      parent.dispatchEvent(new parent.Event('forma-selection'));
      history.replaceState(null,'',inner);
    } else history.pushState(null,'',inner);
  };
  if (!embedded) return;
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(!link || event.defaultPrevented || link.hasAttribute('download') || link.target==='_blank') return;
    const inner=new URL(link.href);
    if(inner.origin!==location.origin || !inner.pathname.includes('/projects/forma/')) return;
    link.href=outerAddress(inner).href;
    link.target='_top';
  },true);
})();
