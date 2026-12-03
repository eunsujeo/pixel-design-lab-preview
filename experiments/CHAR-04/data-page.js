import { mountDataPanel } from './metrics.js';
const themeKey = 'char-04.theme',
  html = document.documentElement;
const themeButton = document.querySelector('.dm-theme');
const domainButtons = [...document.querySelectorAll('.dm-domains button')];
const motionButton = document.querySelector('.dm-motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function applyTheme(theme) {
  html.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
  themeButton.querySelector('span').textContent = theme === 'dark' ? '어둡게' : '밝게';
}
let theme;
try {
  theme = localStorage.getItem(themeKey);
} catch {}
applyTheme(
  theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
    ? 'dark'
    : 'light'
);
themeButton.addEventListener('click', () => {
  const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(themeKey, next);
  } catch {}
});
addEventListener('storage', (event) => {
  if (event.key === themeKey && ['light', 'dark'].includes(event.newValue)) applyTheme(event.newValue);
});
const params = new URLSearchParams(location.search);
const domain = domainButtons.some((b) => b.dataset.domain === params.get('domain'))
  ? params.get('domain')
  : 'finance';
let motion = true;
const panelHost = document.querySelector('#data-panel');
panelHost.addEventListener('datachange', ({ detail }) => {
  const { series } = detail;
  const max = Math.max(1, ...series.filter((value) => value !== null));
  let path = '';
  series.forEach((value, i) => {
    if (value === null) return;
    const command = i > 0 && series[i - 1] !== null ? 'L' : 'M';
    path +=
      command +
      (3 + Math.round((87 * i) / (series.length - 1))) +
      ' ' +
      Math.round(44 - (39 * value) / max) +
      ' ';
  });
  document.querySelector('.dm-wordmark path').setAttribute('d', path);
});
const panel = mountDataPanel(panelHost, { domain, motion });
function selectDomain(id) {
  for (const button of domainButtons)
    button.setAttribute('aria-pressed', String(button.dataset.domain === id));
  panel.setDomain(id);
}
selectDomain(domain);
for (const button of domainButtons)
  button.addEventListener('click', () => selectDomain(button.dataset.domain));
function syncMotion() {
  motionButton.disabled = reduced.matches;
  motionButton.setAttribute('aria-pressed', String(motion && !reduced.matches));
  motionButton.textContent = reduced.matches ? '동작 줄이기 적용' : motion ? '전환 켜짐' : '전환 꺼짐';
  panel.setMotion(motion);
}
motionButton.addEventListener('click', () => {
  motion = !motion;
  syncMotion();
});
reduced.addEventListener('change', syncMotion);
syncMotion();
