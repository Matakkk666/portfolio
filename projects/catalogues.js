for (const catalog of document.querySelectorAll('[data-catalog]')) {
  const tools = catalog.querySelector('[data-catalog-tools]');
  const category = tools.querySelector('[data-catalog-category]');
  const search = tools.querySelector('[data-catalog-search]');
  const count = tools.querySelector('[data-catalog-count]');
  const items = Array.from(catalog.querySelectorAll('[data-catalog-item]'));
  const normalize = text => text.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  const names = items.map(item => normalize(item.querySelector('h3').textContent));

  function showMatches() {
    const query = normalize(search?.value ?? '');
    let visible = 0;
    items.forEach((item,index) => {
      item.hidden = Boolean(category?.value && category.value !== item.dataset.catalogItem) || !names[index].includes(query);
      if (!item.hidden) visible++;
    });
    count.textContent = visible ? 'Показано ' + visible + ' из ' + items.length : 'По этим условиям ничего не найдено.';
  }

  tools.hidden = false;
  category?.addEventListener('change', showMatches);
  search?.addEventListener('input', showMatches);
  showMatches();
}
