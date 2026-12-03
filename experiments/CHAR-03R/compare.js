import { mountMetrics } from '../CHAR-02/metrics.js';

const $ = id => document.getElementById(id);
const poses = {
  front: ['정면', '개선판은 화면 왼쪽 손을 주머니에 넣고 오른쪽 손을 내렸습니다. 허리의 검은 띠를 줄이고 발목과 신발을 나눴습니다.'],
  side: ['오른측면', '개선판은 가까운 팔을 주머니 쪽으로 접고, 두 신발을 앞뒤로 놓아 발끝 높이를 구분했습니다.'],
  'three-quarter': ['3/4', '개선판은 뒤통수 쪽 폭을 넓혔습니다. 가까운 손은 주머니에 넣고 두 신발은 앞뒤로 어긋나게 놓았습니다.'],
};
const expressions = {
  neutral: ['기본', '기본 얼굴 그림은 두 판이 같습니다. 낮은 눈선과 다문 입은 나머지 표정을 읽는 기준입니다.'],
  smile: ['미소', '개선판은 눈동자를 낮게 눌러 그리고 다문 입의 양끝을 올렸습니다.'],
  thinking: ['생각', '개선판은 화면 오른쪽 눈선을 위로 올리고 입을 오른쪽으로 옮겼습니다.'],
  sleepy: ['졸림', '졸림 표정 그림은 두 판이 같습니다. 감은 눈의 가로선과 입 모양을 그대로 살렸습니다.'],
  flustered: ['당황', '개선판은 눈동자를 작게 그리고 양 볼의 홍조를 더 진하고 넓게 잡았습니다.'],
};
const sizes = [32, 48, 64, 128];
const backdrops = { theme: '테마 연동', light: '밝게', dark: '어둡게', original: '원본 파랑', transparent: '투명' };
const state = { pose: 'front', size: 64, backdrop: 'theme' };
const pair = $('pair');
const settings = { theme: 'char-03r.theme' };
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const plates = [
  { root: $('baseline'), path: '../CHAR-03/art/', label: '기준 CHAR-03' },
  { root: $('revision'), path: './art/', label: '개선 시안' },
].map(plate => ({
  ...plate, visible: true,
  image: plate.root.querySelector('img'),
  note: plate.root.querySelector('.stage-note'),
  stage: plate.root.querySelector('.stage'),
  button: plate.root.querySelector('button'),
}));
const files = new Map();
let revision = 0;

const icons = {
  mark: ['01110','11001','10101','10011','01110'],
  compare: ['0000111111000000','0000100001000000','1111100001111110','1000100001000010','1011100001111010','1010000000010010','1010000000010010','1010111111010010','1010100001010010','1010101101010010','1010101101010010','1010100001010010','1010111111010010','1010000000010010','1111110001111110','0000000000000000'],
  sun: ['0001000','0101010','0011100','1111111','0011100','0101010','0001000'],
  moon: ['0011100','0110000','1100000','1100000','1100001','0110011','0011110'],
  eye: ['0000000','0011100','0100010','1001001','0100010','0011100','0000000'],
  eyesOff: ['1000000','0111100','0110010','1001001','0100110','0011110','0000001'],
  image: ['1111111','1000001','1010001','1000101','1001011','1011111','1111111'],
  meter: ['1000000','1000011','1000011','1001011','1001011','1101011','1111111'],
};

function paintIcon(host, key) {
  const rows = icons[key];
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');
  svg.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`);
  const cells = rows.flatMap((row, y) => [...row].map((cell, x) => cell === '1' ? `M${x} ${y}h1v1h-1z` : ''));
  path.setAttribute('d', cells.join(''));
  svg.append(path);
  host.replaceChildren(svg);
}

for (const host of document.querySelectorAll('[data-icon]')) paintIcon(host, host.dataset.icon);

function choice(id, name, label, checked) {
  const item = document.createElement('label');
  item.className = 'choice';
  const input = Object.assign(document.createElement('input'), { type: 'radio', name, value: id, checked });
  const text = document.createElement('span');
  text.textContent = label;
  item.append(input, text);
  return item;
}
for (const [id, [label]] of Object.entries(poses)) $('poses').append(choice(id, 'pose', label, id === state.pose));
for (const [id, [label]] of Object.entries(expressions)) $('expressions').append(choice(id, 'pose', label, false));
for (const size of sizes) $('sizes').append(choice(size, 'size', size + 'px', size === state.size));
for (const [id, label] of Object.entries(backdrops)) $('backdrops').append(choice(id, 'backdrop', label, id === state.backdrop));

function fit() {
  const available = Math.min(...plates.map(({ stage }) => Math.min(stage.clientWidth, stage.clientHeight) - 14));
  const zoom = $('native').checked ? 1 : Math.max(1, Math.min(6, Math.floor(available / state.size)));
  for (const { image } of plates) {
    image.style.width = image.style.height = state.size * zoom + 'px';
  }
  pair.dataset.zoom = zoom;
  const [label] = poses[state.pose] || expressions[state.pose];
  $('readout').textContent = `${label} · ${state.size} × ${state.size}px · ${zoom}배`;
}

function bitmap(path, size) {
  if (!files.has(path)) {
    const image = new Image();
    image.decoding = 'async';
    image.src = path;
    files.set(path, image.decode().then(() => {
      if (image.naturalWidth !== size || image.naturalHeight !== size) {
        throw new RangeError('PNG dimensions do not match the requested size');
      }
      return image;
    }).catch(error => {
      files.delete(path);
      throw error;
    }));
  }
  return files.get(path);
}

function present(plate) {
  plate.root.dataset.state = plate.status;
  plate.image.hidden = !plate.visible || plate.status !== 'ready';
  plate.note.hidden = !plate.image.hidden;
  if (!plate.visible) plate.note.textContent = '이 원화를 숨겼습니다.';
  else if (plate.status === 'loading') plate.note.textContent = '원화를 불러오는 중입니다.';
  else if (plate.status === 'missing') plate.note.textContent = '원화를 불러올 수 없습니다.';
  else if (plate.status === 'invalid') plate.note.textContent = 'PNG 크기가 원도와 일치하지 않습니다.';
  plate.button.setAttribute('aria-pressed', String(plate.visible));
  plate.button.querySelector('span').textContent = plate.visible ? '원화 숨기기' : '원화 보기';
  paintIcon(plate.button.querySelector('i'), plate.visible ? 'eye' : 'eyesOff');
}

async function compare() {
  const request = ++revision;
  const { pose, size } = state;
  const dark = pair.dataset.backdrop === 'dark';
  const [label, note] = poses[pose] || expressions[pose];
  const filename = pose + '-' + size + '.png';
  for (const plate of plates) {
    plate.status = 'loading';
    present(plate);
  }
  fit();
  const results = await Promise.allSettled(plates.map(({ path }, index) =>
    bitmap(path + (index === 1 && dark ? 'dark/' : '') + filename, size)));
  if (request !== revision) return;
  results.forEach((result, index) => {
    const plate = plates[index];
    if (result.status === 'fulfilled') {
      result.value.alt = `${plate.label} · ${label} · ${size}px`;
      result.value.className = 'sprite';
      plate.image.replaceWith(result.value);
      plate.image = result.value;
      plate.status = 'ready';
    } else {
      plate.status = result.reason instanceof RangeError ? 'invalid' : 'missing';
    }
    present(plate);
  });
  pair.dataset.pose = pose;
  pair.dataset.size = size;
  $('observation').textContent = results.every(result => result.status === 'fulfilled')
    ? note + (dark ? ' 어두운 무대에서는 개선판에 테 한 칸이 더해집니다.' : '')
    : '두 원화가 모두 표시되면 이 조건에서 차이를 확인할 수 있습니다.';
  fit();
}

function setBackdrop() {
  const wasDark = pair.dataset.backdrop === 'dark';
  const backdrop = state.backdrop === 'theme' ? document.documentElement.dataset.theme : state.backdrop;
  pair.dataset.backdrop = backdrop;
  return wasDark !== (backdrop === 'dark');
}

const resize = new ResizeObserver(fit);
for (const plate of plates) {
  resize.observe(plate.stage);
  plate.button.addEventListener('click', () => {
    plate.visible = !plate.visible;
    present(plate);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const button = $('theme-switch');
  button.setAttribute('aria-pressed', String(theme === 'dark'));
  paintIcon(button.querySelector('i'), theme === 'dark' ? 'moon' : 'sun');
  return setBackdrop();
}
function themePreference() {
  try { return localStorage.getItem(settings.theme); }
  catch { return null; }
}
function defaultTheme() {
  const saved = themePreference();
  return saved === 'dark' || saved !== 'light' && systemTheme.matches ? 'dark' : 'light';
}
applyTheme(defaultTheme());
function updateTheme(theme) {
  if (applyTheme(theme)) compare();
}
systemTheme.addEventListener('change', () => updateTheme(defaultTheme()));
window.addEventListener('storage', event => {
  if (event.key === settings.theme || event.key === null) updateTheme(defaultTheme());
});
$('theme-switch').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  updateTheme(next);
  try { localStorage.setItem(settings.theme, next); }
  catch { /* The selected theme remains active on this page. */ }
});

document.addEventListener('change', ({ target }) => {
  if (target.name === 'pose') {
    state.pose = target.value;
    compare();
  }
  if (target.name === 'size') {
    state.size = Number(target.value);
    compare();
  }
  if (target.name === 'backdrop') {
    state.backdrop = target.value;
    if (setBackdrop()) compare();
  }
  if (target.id === 'native') fit();
});

compare();

const metrics = $('metrics');
mountMetrics(metrics, {
  labels: ['월', '화', '수', '목', '금'],
  statuses: ['완료', '검토', '수정'],
  periods: [
    { label: '1주차', goal: 110, values: [[12, 4, 1], [18, 4, 0], [24, 2, 0], [20, 3, 1], [30, 2, 0]] },
    { label: '2주차', goal: 130, values: [[18, 3, 0], [25, 5, 1], [22, 2, 0], [31, 4, 0], [36, 2, 1]] },
    { label: '3주차', goal: 130, values: [null, null, null, null, null] },
  ],
});

const notice = $('data-status');
const message = $('motion-status');
const empty = metrics.querySelector('.pm-empty');
const total = metrics.querySelector('[data-total]');
const period = metrics.querySelector('.pm-period');
let settleTimer;
function settled() {
  clearTimeout(settleTimer);
  notice.dataset.state = empty.hidden ? 'ready' : 'empty';
  message.textContent = period.selectedOptions[0].textContent + (empty.hidden ? ' 집계 완료' : ' · 기록 없음');
}
function scheduleSettle() {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settled, 120);
}
function updating() {
  if (reduced.matches || !empty.hidden) {
    settled();
    return;
  }
  notice.dataset.state = 'updating';
  message.textContent = period.selectedOptions[0].textContent + ' 집계 중';
  scheduleSettle();
}
const progress = new MutationObserver(() => {
  if (notice.dataset.state === 'updating') scheduleSettle();
});
progress.observe(total, { childList: true });
period.addEventListener('change', updating);
metrics.querySelector('form').addEventListener('submit', updating);
reduced.addEventListener('change', () => { if (reduced.matches) settled(); });
settled();
