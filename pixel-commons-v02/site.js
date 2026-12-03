// Pixel Commons 0.2 문서 셸.
// 해시 하나가 구역 하나다. demos/<id>.js의 render(host)를 부르고,
// 떠날 때 그 함수가 돌려준 정리 함수를 부른다.
import { character } from './lib/character.js';
import { icon } from './lib/icons.js';

const SECTIONS = [
  { id: 'foundation', label: '기초', icon: 'grid', lead: '팔레트, 테마, 강도, 액센트 네 속성과 4px 격자. 모든 화면이 여기서 시작합니다.' },
  { id: 'typography', label: '타이포그래피', icon: 'paper', lead: '본문은 Pretendard, 제목과 숫자는 Galmuri11. 픽셀 서체는 11px의 배수로 씁니다.' },
  { id: 'colors', label: '색', icon: 'sample', lead: '속성이 없으면 0.1의 색입니다. 블룸, 슬레이트, 애프리콧 세 분위기를 속성 하나로 고르고, 두 테마에서 같은 이름으로 씁니다.' },
  { id: 'components', label: '컴포넌트', icon: 'box', lead: '네이티브 마크업에 클래스를 얹는 부품 24종. 누르는 것은 키, 값을 넣는 것은 우물입니다.' },
  { id: 'icons', label: '아이콘', icon: 'search', lead: '작은 격자에 직접 그린 픽셀 아이콘. 이름 하나로 SVG를 받습니다.' },
  { id: 'characters', label: '캐릭터', icon: 'person', lead: '승인된 정면, 측면, 3/4 원화와 다섯 표정. 얼굴의 칸은 바꾸지 않습니다.' },
  { id: 'motion', label: '모션', icon: 'clock', lead: '열한 가지 동작과 화면 전환의 시간. 움직임 줄이기 설정을 따릅니다.' },
  { id: 'charts', label: '차트', icon: 'pulse', lead: '세는 숫자, 막대, 선, 면, 도넛. 캐릭터가 없어도 숫자가 먼저 읽힙니다.' },
  { id: 'templates', label: '템플릿', icon: 'folder', lead: '자산 관리, 운영 모니터링, 커뮤니티. 같은 부품으로 서로 다른 과업을 만듭니다.' },
];
const CAST = [
  ['idle', '대기'], ['walking', '걷기'], ['running', '달리기'], ['loading', '로딩'], ['working', '작업'], ['thinking', '생각'],
  ['searching', '검색'], ['sleeping', '잠듦'], ['success', '성공'], ['error', '오류'], ['celebration', '축하'],
];
const HOME_TITLE = 'Pixel Commons 0.2 · 픽셀 디자인 시스템';
const PALETTES = ['bloom', 'slate', 'apricot'];
const WALK_MS = 720; // 걷기 한 주기. 배경이 옮겨 가는 시간과 같다.

const root = document.documentElement;
const $ = id => document.getElementById(id);
const index = new Map(SECTIONS.map((section, i) => [section.id, i]));
const pad = n => String(n).padStart(2, '0');
const prefs = {
  // 0.1 문서와 같은 주소에서 열려도 설정이 섞이지 않게 키를 따로 쓴다.
  get(key) { try { return localStorage.getItem('pc.v02.' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('pc.v02.' + key, value); } catch { /* 저장소를 못 써도 화면은 바뀐다 */ } },
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function glyph(name, size) {
  try { return icon(name, { size }); } catch { return document.createTextNode(''); }
}

/* ---------- 보기 설정 ---------- */

let motionOn = prefs.get('motion') !== 'off';
let walker = null;
const castPlayers = new Map();

function paintTheme() {
  const dark = root.dataset.theme === 'dark';
  const button = $('dial-theme');
  button.setAttribute('aria-pressed', String(dark));
  $('dial-theme-icon').replaceChildren(glyph(dark ? 'moon' : 'sun', 16));
  $('dial-theme-text').textContent = '어두운 테마';
  walker?.setOutline(dark);
  for (const player of castPlayers.values()) player.setOutline(dark);
}

function paintMotion() {
  const still = !motionOn;
  root.dataset.motion = still ? 'off' : 'on';
  const button = $('motion-toggle');
  button.setAttribute('aria-pressed', String(still));
  button.hidden = reducedMotion.matches;
}

// 머리띠의 칸과 홈의 분위기 카드가 같은 값을 가리키게 한다.
function paintDials() {
  for (const name of ['palette', 'pixel', 'accent']) {
    for (const input of document.querySelectorAll(`input[name="${name}"]`)) input.checked = input.value === root.dataset[name];
  }
  for (const card of document.querySelectorAll('[data-set-palette]')) {
    card.setAttribute('aria-pressed', String(card.dataset.setPalette === root.dataset.palette));
    // 팔레트를 건 요소는 액센트가 청록으로 돌아간다. 카드 안의 견본은 지금 고른 액센트를 따라가게 한다.
    card.querySelector('[data-palette]').dataset.accent = root.dataset.accent;
  }
}

function setDial(name, value) {
  root.dataset[name] = value;
  prefs.set(name, value);
  paintDials();
}

function bindDials() {
  for (const name of ['palette', 'pixel', 'accent']) {
    for (const input of document.querySelectorAll(`input[name="${name}"]`)) {
      input.addEventListener('change', () => setDial(name, input.value));
    }
  }
  for (const card of document.querySelectorAll('[data-set-palette]')) {
    card.addEventListener('click', () => { if (PALETTES.includes(card.dataset.setPalette)) setDial('palette', card.dataset.setPalette); });
  }
  paintDials();
  $('dial-theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    prefs.set('theme', root.dataset.theme);
    paintTheme();
  });
  $('motion-toggle').addEventListener('click', () => {
    motionOn = !motionOn;
    prefs.set('motion', motionOn ? 'on' : 'off');
    paintMotion();
    act('idle');
  });
  reducedMotion.addEventListener('change', paintMotion);
  for (const node of document.querySelectorAll('[data-icon]')) node.replaceChildren(glyph(node.dataset.icon, Number(node.dataset.iconSize) || 16));
  paintTheme();
  paintMotion();
}

/* ---------- 산책로의 캐릭터 ---------- */

let walkTimer = 0;

async function mountWalker() {
  try {
    walker = await character($('walker'), {
      state: 'idle', size: 64, autoplay: motionOn, outline: root.dataset.theme === 'dark',
    });
  } catch {
    $('walker').hidden = true; // 그림이 없어도 문서는 읽힌다.
  }
}

function act(state, { play = motionOn } = {}) {
  clearTimeout(walkTimer);
  walker?.setClip(state, { autoplay: play });
}

function walkThenIdle() {
  if (!motionOn || reducedMotion.matches) return act('idle');
  act('walking');
  walkTimer = setTimeout(() => act('idle'), WALK_MS);
}

/* ---------- 홈의 목록 ---------- */

function buildRail() {
  $('rail').replaceChildren(...SECTIONS.map((section, i) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + section.id;
    link.dataset.route = section.id;
    const number = document.createElement('i');
    number.textContent = pad(i + 1);
    number.setAttribute('aria-hidden', 'true');
    link.append(number, section.label);
    item.append(link);
    return item;
  }));
}

function buildMap() {
  $('map').replaceChildren(...SECTIONS.map((section, i) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + section.id;
    const picture = document.createElement('span');
    picture.className = 'site-map-icon';
    picture.append(glyph(section.icon, 28));
    const name = document.createElement('b');
    const number = document.createElement('i');
    number.textContent = pad(i + 1);
    number.setAttribute('aria-hidden', 'true');
    name.append(number, section.label);
    const text = document.createElement('span');
    text.textContent = section.lead;
    link.append(picture, name, text);
    item.append(link);
    return item;
  }));
}

function mountCast() {
  const list = $('cast');
  if (list.childElementCount) return;
  for (const [state, label] of CAST) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    canvas.setAttribute('aria-hidden', 'true');
    const blank = document.createElement('span');
    blank.className = 'site-cast-blank';
    button.append(blank, canvas, label);
    item.append(button);
    list.append(item);
    character(canvas, { state, size: 64, autoplay: false, outline: root.dataset.theme === 'dark' }).then(player => {
      blank.remove();
      if (!list.isConnected || !button.isConnected) return player.destroy();
      castPlayers.set(state, player);
      const start = () => player.setClip(state, { autoplay: true });
      const rest = () => { if (document.activeElement !== button) player.setClip(state, { autoplay: false }); };
      button.addEventListener('pointerenter', start);
      button.addEventListener('focus', start);
      button.addEventListener('click', start);
      button.addEventListener('pointerleave', rest);
      button.addEventListener('blur', () => player.setClip(state, { autoplay: false }));
    }).catch(() => { /* 그림이 없으면 이름만 남는다 */ });
  }
}

function unmountCast() {
  for (const player of castPlayers.values()) player.destroy();
  castPlayers.clear();
  $('cast').replaceChildren();
}

/* ---------- 라우터 ---------- */

let current = null;   // 'home' 또는 구역 id
let cleanup = null;
let visit = 0;
let retries = 0;
let firstVisit = true;

function leave() {
  const done = cleanup;
  cleanup = null;
  if (typeof done === 'function') {
    try { done(); } catch (error) { console.error(error); }
  }
  $('doc-body').replaceChildren();
  $('doc-status').textContent = '';
}

function markRail(id) {
  for (const link of document.querySelectorAll('#rail a')) {
    if (link.dataset.route === id) {
      link.setAttribute('aria-current', 'page');
      link.scrollIntoView({ block: 'nearest', inline: 'center' });
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function showHome() {
  $('scene').dataset.view = 'home';
  $('scene').style.setProperty('--pan', '0.5');
  $('doc').hidden = true;
  $('home-view').hidden = false;
  document.title = HOME_TITLE;
  markRail(null);
  mountCast();
  act('idle');
}

function pagerLink(section, rel, caption) {
  const link = document.createElement('a');
  link.href = '#' + section.id;
  link.rel = rel;
  const small = document.createElement('small');
  small.textContent = caption;
  link.append(small, section.label);
  return link;
}

async function showSection(id, from) {
  const mine = visit;
  const i = index.get(id);
  const section = SECTIONS[i];
  const host = $('doc-body');
  $('scene').dataset.view = 'doc';
  $('scene').style.setProperty('--pan', String(i / (SECTIONS.length - 1)));
  $('home-view').hidden = true;
  unmountCast();
  $('doc').hidden = false;
  $('doc-eyebrow').textContent = `${pad(i + 1)} / ${pad(SECTIONS.length)}`;
  $('doc-title').textContent = section.label;
  $('doc-lead').textContent = section.lead;
  document.title = `${section.label} · Pixel Commons`;
  markRail(id);
  const pager = [];
  if (i > 0) pager.push(pagerLink(SECTIONS[i - 1], 'prev', '이전'));
  if (i < SECTIONS.length - 1) pager.push(pagerLink(SECTIONS[i + 1], 'next', '다음'));
  $('pager').replaceChildren(...pager);

  // 앞 구역으로 갈 때만 걷는다. 뒤로 갈 때는 그림만 옮긴다(캐릭터를 뒤집지 않는다).
  const forward = from === 'home' || (index.has(from) && index.get(from) < i);
  if (forward && !firstVisit) walkThenIdle(); else act('idle');

  host.setAttribute('aria-busy', 'true');
  const slow = setTimeout(() => {
    if (mine !== visit) return;
    $('doc-status').textContent = `${section.label} 구역을 불러오는 중입니다.`;
    act('loading');
  }, 400);
  try {
    const module = await import(`./demos/${id}.js${retries ? `?retry=${retries}` : ''}`);
    if (typeof module.render !== 'function') throw new TypeError(`demos/${id}.js에 render(host)가 없습니다.`);
    if (mine !== visit) return;
    const result = await module.render(host);
    if (mine !== visit) {
      if (typeof result === 'function') result();
      return;
    }
    cleanup = result;
    if ($('doc-status').textContent) { $('doc-status').textContent = ''; act('idle'); }
  } catch (error) {
    if (mine !== visit) return;
    console.error(error);
    $('doc-status').textContent = '';
    const panel = document.createElement('div');
    panel.className = 'site-fail';
    panel.setAttribute('role', 'alert');
    const title = document.createElement('h2');
    title.textContent = `${section.label} 구역을 불러오지 못했습니다`;
    const text = document.createElement('p');
    text.textContent = '연결을 확인하고 다시 시도해 주세요. 다른 구역은 그대로 볼 수 있습니다.';
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'site-button';
    again.textContent = '다시 시도';
    again.addEventListener('click', () => { retries += 1; current = null; route(); });
    panel.append(title, text, again);
    host.replaceChildren(panel);
    act('error', { play: motionOn });
  } finally {
    clearTimeout(slow);
    if (mine === visit) host.removeAttribute('aria-busy');
  }
}

function route() {
  const raw = decodeURIComponent(location.hash.slice(1));
  const anchor = raw && raw !== 'home' && !index.has(raw) ? document.getElementById(raw) : null;
  const target = index.has(raw) ? raw : (anchor && !$('home-view').contains(anchor) && current ? current : 'home');
  const from = current;
  // 컴포넌트 구역은 고른 부품을 ?component=에 적는다(문서 담당의 계약). 셸은 그 값을 읽거나 쓰지 않고,
  // 다른 구역으로 나갈 때 남은 값만 주소에서 지운다. 구역이 그대로면 주소를 건드리지 않는다.
  if (target !== 'components' && location.search) {
    const url = new URL(location.href);
    if (url.searchParams.has('component')) {
      url.searchParams.delete('component');
      history.replaceState(history.state, '', url);
    }
  }
  if (target !== current) {
    visit += 1;
    leave();
    current = target;
    if (target === 'home') showHome(); else showSection(target, from);
    if (!firstVisit && !anchor) {
      window.scrollTo(0, 0);
      (target === 'home' ? $('hero-title') : $('doc-title')).focus({ preventScroll: true });
    }
  }
  if (anchor && $('home-view').contains(anchor)) {
    anchor.scrollIntoView();
    if (!firstVisit) anchor.focus({ preventScroll: true });
  }
  firstVisit = false;
}

function bindGettingStarted() {
  const start = $('start');
  for (const button of start.querySelectorAll('[data-copy-target]')) {
    button.addEventListener('click', async () => {
      const target = $(button.dataset.copyTarget);
      const text = button.hasAttribute('data-copy-href')
        ? new URL(target.getAttribute('href'), document.querySelector('link[rel="canonical"]').href).href
        : target.textContent;
      const group = button.closest('[data-copy-group]');
      const status = group.querySelector('[role="status"]');
      group.querySelector('.site-manual-copy')?.remove();
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = button.textContent + ' 완료';
      } catch {
        const field = document.createElement('textarea');
        field.className = 'site-manual-copy';
        field.setAttribute('aria-label', button.textContent + '용 텍스트');
        field.readOnly = true;
        field.value = text;
        group.append(field);
        field.focus();
        field.select();
        status.textContent = '복사할 내용을 선택했습니다. 기기의 복사 단축키나 선택 메뉴를 사용하세요.';
      }
    });
  }

  const samples = start.querySelectorAll('[data-sample]');
  const reader = $('sample-reader');
  let request;
  for (const button of samples) {
    button.addEventListener('click', async () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      request?.abort();
      for (const option of samples) option.setAttribute('aria-expanded', String(open && option === button));
      reader.hidden = !open;
      $('sample-content').hidden = true;
      $('sample-content').querySelector('.site-manual-copy')?.remove();
      $('sample-content').querySelector('[role="status"]').textContent = '';
      if (!open) return;

      const controller = new AbortController();
      request = controller;
      const label = button.textContent;
      $('sample-status').textContent = label + ' 예제를 불러오는 중입니다.';
      try {
        const response = await fetch(button.dataset.sample, { signal: controller.signal });
        if (!response.ok) throw new Error('Example unavailable');
        const code = await response.text();
        if (controller.signal.aborted) return;
        $('sample-code').textContent = code;
        $('sample-title').textContent = label + ' · ' + button.dataset.sample.split('/').pop();
        $('sample-content').hidden = false;
        $('sample-status').textContent = label + ' 예제를 열었습니다.';
      } catch {
        if (!controller.signal.aborted) $('sample-status').textContent = '예제를 불러오지 못했습니다. 예제 이름을 닫았다 다시 열어 주세요.';
      }
    });
  }
}

buildRail();
bindGettingStarted();
buildMap();
bindDials();
window.addEventListener('hashchange', route);
// 뒤로·앞으로 갈 때 query까지 달라지면(?component=가 지워진 항목과 남은 항목 사이) hashchange가 오지 않는다.
// 구역이 그대로면 route()는 아무것도 다시 그리지 않으므로 부품 선택은 문서 쪽 popstate가 그대로 맡는다.
window.addEventListener('popstate', route);
route();
mountWalker().then(paintTheme); // 그림을 기다리지 않고 문서를 먼저 연다.
