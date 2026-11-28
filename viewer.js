(() => {
  const projects = window.VERLOEN_CONFIG.projects;
  const query = new URLSearchParams(location.search);
  const slug = query.get('site');
  if (slug === 'smena') { location.replace('https://verloen-design-portfolio.rainycupcake16.chatgpt.site/view.html' + location.search + location.hash); return; }
  if (slug === 'takt') { location.replace('view.html?site=smena'); return; }
  const index = projects.findIndex(p => new URL(p.url,location.href).searchParams.get('site') === slug);
  if (index < 0) { location.replace('./#work'); return; }
  const project = projects[index], next = projects[index+1];
  document.title = project.title+' · Портфолио Verloen';
  document.getElementById('current').textContent = project.title;
  const back = document.querySelector('.back');
  back.href = './#project-'+slug;
  if (slug==='forma' && query.get('from')==='notes') {
    back.textContent='К разбору Forma'; back.href='studio-notes.html#forma';
  }
  const nextLink = document.getElementById('next');
  nextLink.href = next ? next.url : './#work';
  nextLink.textContent = next ? 'Далее — '+next.title : 'Все работы';
  const frame = document.getElementById('site-frame');
  frame.title = project.title+' — '+project.type;
  let page = 'index.html';
  const actions = {mora:'materials', lak:'finish', kroshka:'table', ploshchad:'object', povod:'brief'};
  const section = actions[slug];
  if (section && query.get('section') === section) page += '#' + section;
  if (slug==='objet' && ['seat','light','vase','throw','stool','table'].includes(query.get('item'))) page='piece.html?item='+query.get('item');
  if (slug==='smena') {
    const show=query.get('show'), film=query.get('film'), section=query.get('section');
    if (show && /^\d{4}-\d{2}-\d{2}_(grand|small)_[0-6]$/.test(show)) page='booking.html?show='+show;
    else if (['schedule','tickets'].includes(section)) page=section+'.html';
    else if (['ferry','race','water','roof','court','clay'].includes(film)) page=film+'.html';
  }
  if (slug==='forma') {
    const allowed=['index','case','library','practice'];
    const name=allowed.includes(query.get('page')) ? query.get('page') : 'index';
    const embedded=new URL('projects/forma/'+name+'.html',location.href);
    for (const key of ['p','mode','layer']) if(query.has(key)) embedded.searchParams.set(key,query.get(key));
    embedded.hash=location.hash;
    const options = document.getElementById('frame-options');
    const separate = document.getElementById('open-project');
    function currentProject() {
      const address = new URL(embedded);
      const outer = new URL(location.href);
      for (const key of ['p','mode','layer']) {
        if (outer.searchParams.has(key)) address.searchParams.set(key,outer.searchParams.get(key));
      }
      address.hash = outer.hash;
      return address.href;
    }
    function syncAddress() { separate.href = currentProject(); }
    window.addEventListener('forma-selection',syncAddress);
    syncAddress();
    options.hidden = false;
    document.getElementById('reload-project').onclick = () => { frame.src = currentProject(); };
    frame.src=embedded.href;
    return;
  }
  frame.src='projects/'+slug+'/'+page;
})();
window.addEventListener('popstate',()=>{
  if(new URLSearchParams(location.search).get('site')==='forma') location.reload();
});
