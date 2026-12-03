import { createAnimator, loadMascot, mascotStatus, MOTION_STATES, SETTINGS } from './animation.js';

const $ = id => document.getElementById(id);
const clips = {
  idle: ['대기', '한 손을 주머니에 두고 다음 행동을 기다립니다.'],
  walking: ['걷기', '오른쪽을 향해 조용히 걷습니다. 앞발 뒤꿈치와 뒷발 끝의 접지를 살펴보세요.'],
  running: ['달리기', '몸을 앞으로 기울이고 두 팔을 흔듭니다.'],
  loading: ['로딩', '손목을 확인하며 기다립니다. 점이 쌓이는 동안 시선이 움직입니다.'],
  working: ['작업', '서서 작은 슬레이트에 기록합니다.'],
  thinking: ['생각', '한 손을 턱에 대고 잠시 생각합니다.'],
  searching: ['검색', '돋보기를 움직이며 대상을 찾습니다.'],
  sleeping: ['잠듦', '몸을 낮추고 무릎에 기대어 쉽니다.'],
  success: ['성공', '오른쪽 주먹을 어깨 옆으로 들고 미소 짓습니다.'],
  error: ['오류', '느낌표가 뜨고 어깨와 두 팔이 내려갑니다.'],
  celebration: ['축하', '가볍게 뛰고 양손을 든 채 멈춥니다.'],
};
const glyphs = {
  play: 'M2 1h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z',
  pause: 'M1 1h2v7H1zM5 1h2v7H5z',
  previous: 'M0 1h1v7H0zm6 0h1v7H6V7H5V6H4V5H3V4h1V3h1V2h1z',
  next: 'M7 1h1v7H7zM1 1h1v1h1v1h1v1h1v1H4v1H3v1H2v1H1z',
};
const mediaTheme = matchMedia('(prefers-color-scheme: dark)');
const stage = $('mascot');
const timeline = $('timeline');
const gifs = $('gifs');
const native = [...document.querySelectorAll('.sample canvas')];
const play = $('play');
const previous = $('previous');
const next = $('next');
const params = new URLSearchParams(location.search);
const initialClip = params.get('state');
const state = {
  clip: MOTION_STATES.includes(initialClip) ? initialClip : 'idle',
  size: 64,
  theme: 'light',
  outline: false,
  visible: true,
  autoplay: true,
};
let art, artError, player, playback;
let sampleRequest = 0;
let sampleSheets = [];
const sessionSettings = new Map();

function read(key) {
  try { return localStorage.getItem(key); }
  catch { return sessionSettings.get(key) ?? null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); }
  catch { sessionSettings.set(key, value); }
}
function refreshText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}
function graphicButton(button, icon, label) {
  if (button.dataset.icon === icon) return;
  button.dataset.icon = icon;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 8 9');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', glyphs[icon]);
  svg.append(path);
  button.replaceChildren(svg, document.createTextNode(label));
}
graphicButton(previous, 'previous', '이전 프레임');
graphicButton(next, 'next', '다음 프레임');

function addControls() {
  for (const id of MOTION_STATES) {
    const [name] = clips[id];
    const label = document.createElement('label');
    label.className = 'choice';
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'state', value: id, checked: id === state.clip });
    const text = document.createElement('span');
    text.textContent = name;
    label.append(input, text);
    $('states').append(label);

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = 'gifs/' + id + '.gif';
    link.download = id + '.gif';
    link.dataset.clip = id;
    link.setAttribute('aria-disabled', 'true');
    const format = document.createElement('span');
    format.textContent = 'GIF';
    link.append(name + ' ', format);
    item.append(link);
    gifs.append(item);
  }
}

function describeState() {
  const [label, description] = clips[state.clip];
  refreshText($('clip-title'), label);
  refreshText($('clip-description'), description);
  stage.setAttribute('aria-label', '캐릭터 ' + label + ' 자세');
}

function fit() {
  const area = $('stage-view');
  const { size } = state;
  const zoom = Math.max(1, Math.min(6, Math.floor((area.clientWidth - 20) / size), Math.floor((area.clientHeight - 32) / size)));
  stage.style.width = stage.style.height = size * zoom + 'px';
  const baseline = art?.baselines[size] ?? 1;
  area.style.setProperty('--baseline', baseline * zoom + 'px');
  area.style.setProperty('--shadow', Math.round(size * zoom * .26) + 'px');
  refreshText($('stage-resolution'), size + 'px · ' + zoom + '배');
}

function buildTimeline(count) {
  if (timeline.childElementCount === count) return;
  timeline.replaceChildren(...Array.from({ length: count }, (_, frame) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.frame = frame;
    button.textContent = String(frame + 1).padStart(2, '0');
    button.setAttribute('aria-label', (frame + 1) + '번 프레임');
    item.append(button);
    return item;
  }));
}

function drawSamples() {
  const frames = art?.clips[state.clip]?.frames;
  const ready = Boolean(state.visible && frames && playback?.ready && playback.clip === state.clip);
  const cell = ready ? frames[playback.frame].cell : null;
  for (const [index, canvas] of native.entries()) {
    const sheet = sampleSheets[index];
    canvas.hidden = !ready || !sheet;
    if (!canvas.hidden) sheet.draw(canvas, cell);
  }
  const count = native.filter(canvas => !canvas.hidden).length;
  refreshText($('proof-caption'), count ? '현재 프레임을 원래 크기로 놓았습니다.' : $('art-status').textContent);
}

async function updateSamples() {
  const request = ++sampleRequest;
  sampleSheets = [];
  drawSamples();
  if (!art || !state.visible) return;
  const sizes = native.map(canvas => canvas.width);
  const results = await Promise.allSettled(sizes.map(size => art.sheet(size, state.outline)));
  if (request !== sampleRequest) return;
  sampleSheets = results.map(result => result.status === 'fulfilled' ? result.value : null);
  drawSamples();
}

function render(value) {
  playback = value;
  const clip = art?.clips[state.clip];
  const current = value?.clip === state.clip;
  const ready = Boolean(current && value.ready && state.visible && clip);
  const status = $('art-status');
  status.hidden = ready;
  const pendingClip = state.visible && art && !clip;
  refreshText(status, pendingClip ? '이 동작의 프레임을 준비하고 있습니다.' : mascotStatus(value?.error ?? artError, state.visible));
  const playing = ready && value.playing;
  graphicButton(play, playing ? 'pause' : 'play', playing ? '일시정지' : '재생');
  play.disabled = previous.disabled = next.disabled = !ready || value.count < 2;
  refreshText($('frame-number'), ready ? `${value.frame + 1} / ${value.count}` : '—');
  refreshText($('frame-time'), ready ? clip.frames[value.frame].ms + 'ms' : '');
  buildTimeline(ready ? value.count : 0);
  timeline.hidden = !ready;
  for (const [index, item] of Array.from(timeline.children).entries()) {
    const button = item.firstElementChild;
    if (index === value.frame) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  drawSamples();
}

function updateClip() {
  describeState();
  if (!player) { render(); return; }
  const enabled = state.visible && Boolean(art.clips[state.clip]);
  if (!enabled) {
    player.setEnabled(false);
    render();
    return;
  }
  player.setEnabled(true);
  player.setClip(state.clip, { autoplay: state.autoplay });
}

function updateSettings() {
  const storedTheme = read(SETTINGS.theme);
  const priorOutline = state.outline;
  const priorVisible = state.visible;
  state.theme = storedTheme === 'dark' || storedTheme !== 'light' && mediaTheme.matches ? 'dark' : 'light';
  state.outline = state.theme === 'dark' && read(SETTINGS.outline) !== 'false';
  state.visible = read(SETTINGS.visible) !== 'false';
  document.documentElement.dataset.theme = state.theme;
  document.querySelector(`input[name="theme"][value="${state.theme}"]`).checked = true;
  $('visible').checked = state.visible;
  $('outline').checked = state.outline;
  $('outline').parentElement.hidden = state.theme === 'light';
  if (priorOutline !== state.outline) player?.setOutline(state.outline);
  if (priorVisible !== state.visible) updateClip();
  else if (!player) render();
  if (priorOutline !== state.outline || priorVisible !== state.visible) updateSamples();
}

function moveFrame(index, step) {
  if (!playback?.ready) return;
  state.autoplay = false;
  if (step) player.step(index);
  else player.seek(index);
  refreshText($('manual-status'), `${playback.count}장 중 ${playback.frame + 1}번 프레임`);
}

addControls();
describeState();
updateSettings();
fit();
render();
const resize = new ResizeObserver(fit);
resize.observe($('stage-view'));
mediaTheme.addEventListener('change', updateSettings);
window.addEventListener('storage', event => {
  if (event.key === null || Object.values(SETTINGS).includes(event.key)) updateSettings();
});
document.addEventListener('change', ({ target }) => {
  if (target.name === 'theme') save(SETTINGS.theme, target.value);
  else if (target.id === 'visible') save(SETTINGS.visible, String(target.checked));
  else if (target.id === 'outline') save(SETTINGS.outline, String(target.checked));
  else if (target.name === 'state') {
    state.clip = target.value;
    const url = new URL(location.href);
    url.searchParams.set('state', state.clip);
    history.replaceState(null, '', url);
    updateClip();
    return;
  } else if (target.name === 'size') {
    state.size = Number(target.value);
    fit();
    player?.setSize(state.size);
    return;
  } else return;
  updateSettings();
});
play.addEventListener('click', () => {
  state.autoplay = !playback.playing;
  if (state.autoplay) player.play();
  else player.pause();
});
previous.addEventListener('click', () => moveFrame(-1, true));
next.addEventListener('click', () => moveFrame(1, true));
timeline.addEventListener('click', ({ target }) => {
  if (target.matches('button[data-frame]')) moveFrame(Number(target.dataset.frame), false);
});
gifs.addEventListener('click', event => {
  if (event.target.closest('[aria-disabled="true"]')) event.preventDefault();
});

try {
  art = await loadMascot();
  for (const link of gifs.querySelectorAll('a[data-clip]')) {
    if (Object.hasOwn(art.clips, link.dataset.clip)) link.removeAttribute('aria-disabled');
  }
  fit();
  player = createAnimator(stage, art, {
    size: state.size, clip: state.clip, autoplay: state.autoplay,
    outline: state.outline, enabled: state.visible && Boolean(art.clips[state.clip]),
    visibilityTargets: native, onChange: render,
  });
  updateSamples();
  await player.ready;
  if (!playback) render();
} catch (error) {
  artError = error;
  render();
}
