for (const catalog of document.querySelectorAll('[data-catalog]')) {
  const toolbar = catalog.querySelector('[data-catalog-tools]');
  const category = toolbar.querySelector('[data-catalog-category]');
  const availability = toolbar.querySelector('[data-catalog-state-filter]');
  const search = toolbar.querySelector('[data-catalog-search]');
  const count = toolbar.querySelector('[data-catalog-count]');
  const items = Array.from(catalog.querySelectorAll('[data-catalog-item]'));
  const normalize = text => text.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  const descriptions = items.map(item => normalize(item.textContent));
  const pageSize = 9;
  let limit = pageSize;

  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'catalog-more';
  more.textContent = 'Показать ещё';
  catalog.append(more);

  function showMatches() {
    const words = normalize(search?.value ?? '').split(/\s+/);
    let matches = 0;
    let shown = 0;
    items.forEach((item,index) => {
      const match = (!category?.value || category.value === item.dataset.catalogItem) &&
        (!availability?.value || availability.value === item.dataset.catalogState) &&
        words.every(word => descriptions[index].includes(word));
      if (match) matches++;
      item.hidden = !match || matches > limit;
      if (!item.hidden) shown++;
    });
    count.textContent = matches ? 'Показано ' + shown + ' из ' + matches :
      'По этим условиям ничего не найдено.';
    more.hidden = matches <= limit;
  }

  function resetResults() {
    limit = pageSize;
    showMatches();
  }

  toolbar.hidden = false;
  for (const control of [category,availability,search]) {
    control?.addEventListener(control === search ? 'input' : 'change', resetResults);
  }
  more.addEventListener('click', () => {
    const before = items.filter(item => !item.hidden);
    limit += pageSize;
    showMatches();
    const next = items.filter(item => !item.hidden)[before.length];
    if (next) {
      next.tabIndex = -1;
      next.focus({preventScroll:true});
      next.scrollIntoView({block:'nearest'});
    }
  });
  showMatches();
}
