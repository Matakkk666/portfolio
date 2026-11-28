// Browsers with customizable selects retain their own input and keyboard handling.
(() => {
  if (CSS.supports('appearance','base-select') && CSS.supports('selector(select::picker(select))')) return;
  let menu, field, active, search = '', searchTime = 0;
  const eligible = el => el instanceof HTMLSelectElement && !el.disabled && !el.multiple && el.size <= 1;
  function close(restore = false) {
    if (!menu) return;
    menu.remove();
    menu = null;
    field.removeAttribute('aria-expanded');
    if (restore) field.focus({preventScroll:true});
    field = null;
  }
  function highlight(index) {
    if (!menu.children[index] || field.options[index].disabled) return;
    menu.children[active]?.removeAttribute('data-active');
    active = index;
    const item = menu.children[index];
    item.dataset.active = '';
    menu.setAttribute('aria-activedescendant',item.id);
    item.scrollIntoView({block:'nearest'});
  }
  function choose(index) {
    if (index < 0 || !field.options[index] || field.options[index].disabled) return;
    const select = field, changed = select.selectedIndex !== index;
    select.selectedIndex = index;
    close(true);
    if (changed) for (const type of ['input','change']) select.dispatchEvent(new Event(type,{bubbles:true}));
  }
  function open(select) {
    close();
    if (!select.options.length) return;
    field = select;
    menu = document.createElement('div');
    menu.className = 'choice-menu';
    menu.setAttribute('role','listbox');
    menu.setAttribute('aria-label',select.getAttribute('aria-label') || select.labels?.[0]?.firstChild?.textContent?.trim() || 'Выбор');
    menu.tabIndex = -1;
    const style = getComputedStyle(select);
    menu.style.fontFamily = style.fontFamily;
    menu.style.fontSize = style.fontSize;
    for (const option of select.options) {
      const item = document.createElement('div');
      item.className = 'choice-item';
      item.id = 'verloen-choice-' + option.index;
      item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(option.selected));
      item.setAttribute('aria-disabled',String(option.disabled));
      item.textContent = option.label;
      item.onclick = () => choose(option.index);
      menu.append(item);
    }
    (select.closest('dialog[open]') || document.body).append(menu);
    const rect = select.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 10;
    const above = rect.top - 10;
    const flip = below < Math.min(menu.scrollHeight,240) && above > below;
    const width = Math.min(Math.max(rect.width,160),innerWidth-16);
    Object.assign(menu.style,{width:width+'px',left:Math.max(8,Math.min(rect.left,innerWidth-width-8))+'px',maxHeight:Math.max(44,Math.min(flip?above:below,352))+'px'});
    if (flip) menu.style.bottom = (innerHeight-rect.top+4)+'px';
    else menu.style.top = (rect.bottom+4)+'px';
    field.setAttribute('aria-expanded','true');
    active = -1;
    search = '';
    menu.focus({preventScroll:true});
    highlight(select.selectedIndex);
  }
  document.addEventListener('pointerdown', e => {
    if (menu && !menu.contains(e.target) && e.target !== field) close();
    if (e.button === 0 && eligible(e.target)) {
      e.preventDefault();
      if (field === e.target) close(true); else open(e.target);
    }
  },true);
  document.addEventListener('click', e => {
    if (eligible(e.target)) { e.preventDefault(); if (!menu && e.detail === 0) open(e.target); }
  },true);
  document.addEventListener('keydown', e => {
    if (!menu) {
      if (eligible(e.target) && ['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) { e.preventDefault();open(e.target); }
      return;
    }
    if (e.key === 'Tab') { close(true);return; }
    e.preventDefault();
    if (e.key === 'Escape') { close(true);return; }
    if (e.key === 'Enter' || e.key === ' ') { choose(active);return; }
    const indices = Array.from(field.options).filter(o => !o.disabled).map(o => o.index);
    const pos = indices.indexOf(active);
    if (e.key === 'Home') highlight(indices[0]);
    else if (e.key === 'End') highlight(indices.at(-1));
    else if (e.key === 'ArrowDown') highlight(indices[Math.min(pos+1,indices.length-1)]);
    else if (e.key === 'ArrowUp') highlight(indices[Math.max(pos-1,0)]);
    else if (e.key.length === 1) {
      search = (Date.now()-searchTime < 650 ? search : '') + e.key.toLocaleLowerCase();
      searchTime = Date.now();
      highlight(indices.find(i => field.options[i].label.toLocaleLowerCase().startsWith(search)));
    }
  });
  window.addEventListener('scroll',e => { if (menu && !menu.contains(e.target)) close(); },true);
  window.addEventListener('resize',() => close());
  document.addEventListener('focusin',e => { if (menu && !menu.contains(e.target) && e.target !== field) close(); });
})();
