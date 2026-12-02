import { createAnimator, loadMascot, mascotOriginLabel, mascotStatus } from './animation.js';

const $ = id => document.getElementById(id);
const clipNames = {
  idle: '대기', walk: '걷기', loading: '불러오기', working: '작업',
  thinking: '생각', success: '성공', celebration: '축하',
};
const settings = { theme: 'char-02.theme', visible: 'char-02.character-visible' };
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Settings are optional. */ } };
const preferredTheme = () => read(settings.theme) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const stage = $('mascot');
const timeline = $('timeline');
const clipKeys = $('clips');
const caseCopy = $('scenario-copy');
const caseArt = $('scenario-mascot');
const selection = new URLSearchParams(location.search);
const state = {
  pose: Object.hasOwn(clipNames, selection.get('clip')) ? selection.get('clip') : 'idle',
  kind: 'clip',
  theme: preferredTheme() === 'dark' ? 'dark' : 'light',
  visible: read(settings.visible) !== 'false',
  scenario: 'analysis',
  period: 'nov',
  search: '',
  saved: null,
};
let art, artworkError, player, casePlayer, selectedSize;
let frameState = { frame: 0, count: 0, playing: false };
let specimenVersion = 0;
let caseClip = 'working';
let loadTimer = 0;

function choice(id, name, text) {
  const label = document.createElement('label');
  label.className = 'choice';
  const input = Object.assign(document.createElement('input'), { type: 'radio', name, value: id });
  const caption = document.createElement('span');
  caption.textContent = text;
  label.append(input, caption);
  return label;
}

function action(text, id, callback) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action';
  button.textContent = text;
  button.dataset.pose = id;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', callback);
  return button;
}

function drawControls() {
  const label = state.kind === 'clip' ? clipNames[state.pose] : (art.expressions[state.pose].label || state.pose);
  $('pose-title').textContent = label;
  stage.setAttribute('aria-label', (art?.name || '마스코트') + ' · ' + label);
  for (const button of document.querySelectorAll('button[data-pose]')) {
    button.setAttribute('aria-pressed', String(button.dataset.pose === state.pose && button.dataset.kind === state.kind));
  }
}

function selectPose(kind, id) {
  state.kind = kind;
  state.pose = id;
  drawControls();
  if (kind === 'clip') player?.setClip(id, { autoplay: true });
  else player?.setExpression(id);
  paintSpecimens();
}

function sizeStage() {
  if (!art) return;
  const picture = stage.parentElement;
  const available = picture.clientWidth;
  const zoom = Math.max(1, Math.min(3, Math.floor((available - 12) / selectedSize), Math.floor(192 / selectedSize)));
  stage.style.width = stage.style.height = selectedSize * zoom + 'px';
  picture.style.setProperty('--baseline', art.baselines[selectedSize] * zoom + 'px');
  $('pose-size').textContent = `${selectedSize} × ${selectedSize} px · ${zoom}배`;
}

function showTransport(next) {
  frameState = next;
  const ready = next.ready && state.visible;
  $('pose-size').hidden = !ready;
  $('art-status').hidden = ready;
  $('art-status').textContent = mascotStatus(next.error, state.visible);
  $('play').disabled = !ready || next.count < 2;
  $('prev').disabled = $('next').disabled = !ready || next.count < 2;
  $('play').textContent = next.playing ? '일시정지' : '재생';
  const pad = n => String(n).padStart(2, '0');
  $('counter').textContent = ready ? `${pad(next.frame + 1)} / ${pad(next.count)}` : '—';
  const size = ready ? next.count : 0;
  if (timeline.childElementCount !== size) {
    timeline.replaceChildren(...Array.from({ length: size }, (_, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'num';
      button.dataset.frame = index;
      button.textContent = pad(index + 1);
      button.setAttribute('aria-label', `${index + 1}번 프레임`);
      item.append(button);
      return item;
    }));
  }
  [...timeline.querySelectorAll('button')].forEach((button, index) => {
    if (index === next.frame) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
}

function seek(index) {
  if (!frameState.count) return;
  player?.seek((index + frameState.count) % frameState.count);
  $('frame-status').textContent = `${frameState.frame + 1}번 프레임`;
}

function paintSpecimens() {
  const request = ++specimenVersion;
  if (!art || !state.visible) { $('specimens').hidden = true; return; }
  const clip = state.kind === 'clip' ? art.clips[state.pose] : null;
  const cell = clip ? clip.frames[clip.poster ?? 0].cell
    : (state.kind === 'expression' ? art.expressions[state.pose].cell : art.clips.idle.frames[0].cell);
  const samples = art.sizes.map(async size => {
    try {
      const sheet = await art.sheet(size, state.theme);
      const sample = document.createElement('figure');
      const box = document.createElement('div');
      const bitmap = document.createElement('canvas');
      bitmap.setAttribute('aria-hidden', 'true');
      sheet.draw(bitmap, cell);
      box.append(bitmap);
      const caption = document.createElement('figcaption');
      caption.className = 'num';
      caption.textContent = size + 'px · 1배';
      sample.append(box, caption);
      return sample;
    } catch {
      return null;
    }
  });
  Promise.all(samples).then(nodes => {
    if (request !== specimenVersion) return;
    const complete = nodes.filter(Boolean);
    $('native-sizes').replaceChildren(...complete);
    $('specimens').hidden = !complete.length;
  });
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = state.theme;
  document.querySelector(`input[name="theme"][value="${state.theme}"]`).checked = true;
  player?.setTheme(state.theme);
  casePlayer?.setTheme(state.theme);
  paintSpecimens();
}

function applyVisibility(value) {
  state.visible = value;
  $('mascot-visible').checked = value;
  player?.setEnabled(value);
  casePlayer?.setEnabled(value);
  if (!art) $('art-status').textContent = mascotStatus(artworkError, value);
  paintSpecimens();
}

const number = new Intl.NumberFormat('ko-KR');
const periods = {
  nov: { name: '11월', values: [['정리한 문서', 32], ['보낸 검토', 14], ['완료한 점검', 8]] },
  oct: { name: '10월', values: [['정리한 문서', 24], ['보낸 검토', 10], ['완료한 점검', 7]] },
};
const documents = ['11월 작업 현황', '10월 작업 현황', '온실 연구 노트', '온실 그림 자료'];
const snapshot = key => ({ key, ...periods[key], total: periods[key].values.reduce((sum, [, value]) => sum + value, 0) });
const head = (title, description) => `<h3>${title}</h3><p>${description}</p>`;
const button = (id, label) => `<button class="action" id="${id}" type="button">${label}</button>`;

function caseStatus(icon, text, clip, featured = false) {
  const changed = caseClip !== clip;
  $('scenario-status').firstElementChild.textContent = icon;
  $('scenario-status-text').textContent = text;
  caseClip = clip;
  if (casePlayer) {
    const size = featured && art.sizes.includes(48) ? 48 : caseSize();
    casePlayer.setSize(size);
    caseArt.parentElement.style.setProperty('--baseline', art.baselines[size] + 'px');
    if (changed) casePlayer.setClip(clip, { autoplay: true });
  }
}

function caseSize() {
  return art.sizes.includes(32) ? 32 : art.sizes[0];
}

function showAnalysis() {
  caseCopy.innerHTML = head('월간 작업 현황', '정리·검토·점검을 항목별로 확인합니다.') +
    `<p class="total"><strong id="task-total"></strong>건</p>
    <ul id="task-rows"></ul>
    <div class="fields"><label>기간<select id="task-period">
      <option value="nov">11월</option><option value="oct">10월</option>
    </select></label>${button('task-save', '현황 저장')}</div>`;
  $('task-period').value = state.period;
  function update() {
    const data = snapshot(state.period);
    $('task-total').textContent = number.format(data.total);
    $('task-rows').innerHTML = data.values.map(([label, value]) => `<li><span>${label}</span><strong>${number.format(value)}건</strong></li>`).join('');
    caseStatus('▣', `${data.name} · 3개 항목 집계`, 'working');
  }
  $('task-period').addEventListener('change', event => { state.period = event.target.value; update(); });
  $('task-save').addEventListener('click', () => {
    state.saved = snapshot(state.period);
    switchScenario('success', true);
  });
  update();
}

function showLoading() {
  caseCopy.innerHTML = head('작업 현황 불러오기', '선택한 달의 문서·검토·점검을 집계합니다.') +
    `<div class="fields"><progress aria-label="작업 현황 진행 상황" id="task-progress" value="0" max="3"></progress>
    ${button('task-load', '다시 불러오기')}</div>`;
  function start() {
    clearTimeout(loadTimer);
    $('task-progress').value = 0;
    caseStatus('…', '불러오는 중 · 0 / 3 항목', 'loading');
    let count = 0;
    function tick() {
      count++;
      $('task-progress').value = count;
      if (count < 3) {
        caseStatus('…', `불러오는 중 · ${count} / 3 항목`, 'loading');
        loadTimer = setTimeout(tick, 350);
      } else {
        const data = snapshot(state.period);
        caseStatus('✓', `3개 항목 불러오기 완료 · 합계 ${data.total}건`, 'success');
      }
    }
    loadTimer = setTimeout(tick, 350);
  }
  $('task-load').addEventListener('click', start);
  start();
}

function showSearch() {
  caseCopy.innerHTML = head('작업 문서 검색', '월간 현황과 연구 자료를 찾습니다.') +
    `<div class="fields"><label class="search-label">검색어<input type="search" id="task-query"></label></div><ul id="task-results"></ul>`;
  const input = $('task-query');
  input.value = state.search;
  function update() {
    state.search = input.value;
    const key = state.search.trim().toLocaleLowerCase('ko-KR');
    const found = documents.filter(title => title.toLocaleLowerCase('ko-KR').includes(key));
    $('task-results').replaceChildren(...found.map(title => {
      const item = document.createElement('li');
      item.textContent = title;
      return item;
    }));
    caseStatus(found.length ? '▣' : '□', found.length ? `검색 결과 ${found.length}개` : '검색 결과가 없습니다.', 'thinking');
  }
  input.addEventListener('input', update);
  update();
}

function showEmpty() {
  const saved = state.saved;
  caseCopy.innerHTML = head('보관함', saved ? `${saved.name} 작업 현황 · ${saved.total}건` : '보관한 작업 현황이 없습니다.') +
    `<div class="fields">${button('archive-toggle', saved ? '보관함 비우기' : '현재 작업 현황 담기')}</div>`;
  caseStatus(saved ? '▣' : '□', saved ? '보관한 현황 1개' : '보관함이 비어 있습니다.', 'idle');
  $('archive-toggle').addEventListener('click', () => {
    state.saved = saved ? null : snapshot(state.period);
    showEmpty();
    $('archive-toggle').focus();
  });
}

function showSuccess() {
  const saved = state.saved;
  const data = saved || snapshot('nov');
  caseCopy.innerHTML = head(saved ? '작업 현황 저장 완료' : '작업 현황 집계 완료',
    `${data.name} 작업 현황 ${data.total}건을 ${saved ? '보관했습니다.' : '집계했습니다.'}`) +
    `<div class="fields">${button('task-open', '현황 열기')}</div>`;
  caseStatus('✓', saved ? '보관함에 저장됨' : '집계 완료', 'success', true);
  $('task-open').addEventListener('click', () => {
    state.period = data.key;
    switchScenario('analysis', true);
  });
}

const scenarios = { loading: showLoading, analysis: showAnalysis, search: showSearch, empty: showEmpty, success: showSuccess };
function switchScenario(id, focus = false) {
  clearTimeout(loadTimer);
  state.scenario = id;
  const control = document.querySelector(`input[name="scenario"][value="${id}"]`);
  control.checked = true;
  scenarios[id]();
  if (focus) control.focus();
}

for (const [id, text] of Object.entries(clipNames)) {
  const control = action(text, id, () => selectPose('clip', id));
  control.dataset.kind = 'clip';
  clipKeys.append(control);
}
$('play').addEventListener('click', () => frameState.playing ? player.pause() : player.play());
$('prev').addEventListener('click', () => seek(frameState.frame - 1));
$('next').addEventListener('click', () => seek(frameState.frame + 1));
timeline.addEventListener('click', event => {
  const target = event.target.closest('[data-frame]');
  if (target) seek(Number(target.dataset.frame));
});
$('mascot-visible').addEventListener('change', event => {
  applyVisibility(event.target.checked);
  save(settings.visible, String(state.visible));
});
document.addEventListener('change', event => {
  const { name, value } = event.target;
  if (name === 'theme') { applyTheme(value); save(settings.theme, state.theme); }
  if (name === 'scenario') switchScenario(value);
  if (name === 'size') {
    selectedSize = Number(value);
    sizeStage();
    player.setSize(selectedSize);
  }
});
window.addEventListener('storage', event => {
  if (event.key === null || event.key === settings.theme) applyTheme(preferredTheme());
  if (event.key === null || event.key === settings.visible) applyVisibility(read(settings.visible) !== 'false');
});

drawControls();
applyTheme(state.theme);
applyVisibility(state.visible);
switchScenario(state.scenario);

art = await loadMascot().catch(error => { artworkError = error; return null; });
if (art) {
  selectedSize = art.sizes.includes(64) ? 64 : art.defaultSize;
  for (const size of art.sizes) {
    const label = choice(size, 'size', size + 'px');
    label.firstElementChild.checked = size === selectedSize;
    $('sizes').append(label);
  }
  $('size-section').hidden = false;
  for (const [id, pose] of Object.entries(art.expressions)) {
    const control = action(pose.label || id, id, () => selectPose('expression', id));
    control.dataset.kind = 'expression';
    $('expressions').append(control);
  }
  $('expression-section').hidden = !Object.keys(art.expressions).length;
  for (const control of clipKeys.children) control.disabled = !Object.hasOwn(art.clips, control.dataset.pose);
  const attribution = mascotOriginLabel(art.origin);
  $('origin').textContent = art.origin.source ? attribution + ' · ' + art.origin.source : attribution;
  player = createAnimator(stage, art, { size: selectedSize, theme: state.theme, enabled: state.visible, onChange: showTransport });
  const previewSize = state.scenario === 'success' && art.sizes.includes(48) ? 48 : caseSize();
  caseArt.parentElement.style.setProperty('--baseline', art.baselines[previewSize] + 'px');
  casePlayer = createAnimator(caseArt, art, { size: previewSize, theme: state.theme, enabled: state.visible, onChange: info => {
    $('scenario-art').hidden = !info.ready || !info.enabled;
  } });
  casePlayer.setClip(caseClip, { autoplay: true });
  selectPose('clip', Object.hasOwn(art.clips, state.pose) ? state.pose : 'idle');
  sizeStage();
  new ResizeObserver(sizeStage).observe(stage.parentElement);
} else {
  applyVisibility(state.visible);
}
