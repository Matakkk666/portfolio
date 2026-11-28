const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
menu.hidden = false;
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Закрыть' : 'Меню';
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

function setupChoice(selector, onChange) {
  const group = document.querySelector(selector);
  const buttons = group.querySelectorAll('button');
  group.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    onChange(button);
  }));
}
setupChoice('.view-switch', button => {
  document.querySelector('#projects').classList.toggle('list', button.dataset.view === 'list');
});

const device = document.querySelector('#device');
if ('ResizeObserver' in window) {
  const frame = document.createElement('iframe');
  frame.title = 'Превью главной страницы отеля Тишь';
  frame.tabIndex = -1;
  frame.setAttribute('inert', '');
  frame.loading = 'lazy';
  frame.src = 'projects/tish/index.html';
  function fitFrame() {
    const mobile = device.classList.contains('mobile');
    const width = mobile ? 390 : 1240;
    frame.style.width = width + 'px';
    frame.style.height = Math.round(width * device.clientHeight / device.clientWidth) + 'px';
    frame.style.transform = 'scale(' + device.clientWidth / width + ')';
  }
  device.prepend(frame);
  frame.addEventListener('load', () => device.classList.add('loaded'));
  new ResizeObserver(fitFrame).observe(device);
  setupChoice('.formats', button => {
    device.classList.toggle('mobile', button.dataset.format === 'mobile');
    fitFrame();
  });
}
