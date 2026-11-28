const consolePanel = document.querySelector('.console');
const statusLine = document.getElementById('status');
const wave = document.querySelector('.wave');
for (let n = 0; n < 43; n++) {
  const bar = document.createElement('i');
  const envelope = .3 + .7 * Math.sin(Math.PI * n / 42);
  bar.style.setProperty('--bar', (12 + 66 * envelope * Math.abs(Math.cos(n * .57))) + 'px');
  wave.append(bar);
}
let audio;
let playing;
let request = 0;
function clearSound() {
  request++;
  if (playing) {
    playing.onended = null;
    playing.stop();
    playing = null;
  }
  consolePanel.classList.remove('on');
  document.querySelectorAll('[data-pan]').forEach(b => b.classList.remove('active'));
}
document.querySelectorAll('[data-pan]').forEach(button => button.addEventListener('click', async () => {
  clearSound();
  const activation = request;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    audio ||= new Audio();
    if (audio.state !== 'running') await audio.resume();
    if (request !== activation) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const pan = audio.createStereoPanner();
    pan.pan.value = Number(button.dataset.pan);
    oscillator.connect(gain).connect(pan).connect(audio.destination);
    const t = audio.currentTime;
    oscillator.frequency.value = 330;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.07,t+.12);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.8);
    playing = oscillator;
    button.classList.add('active');
    consolePanel.classList.add('on');
    const side = pan.pan.value < 0 ? 'левый' : 'правый';
    statusLine.textContent = 'Звучит ' + side + ' канал.';
    oscillator.onended = () => {
      playing = null;
      consolePanel.classList.remove('on');
      button.classList.remove('active');
      statusLine.textContent = 'Тест завершён. Можно выбрать другой канал.';
    };
    oscillator.start(t);
    oscillator.stop(t+.82);
  } catch {
    statusLine.textContent = 'Браузер не смог воспроизвести стереотон.';
  }
}));
window.addEventListener('pagehide',clearSound);
