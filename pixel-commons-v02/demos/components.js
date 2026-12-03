import { enhance, INTERACTION_STATES, setCurrent, setInteractionState, setStatus, showToast } from '../lib/components.js';
import { example } from '../lib/docs-example.js';
import { icon } from '../lib/icons.js';
import { demos, states, errorMessages, specimenSource } from './component-examples.js';

const groups = [
  ['controls', '입력과 선택'],
  ['structure', '구조와 탐색'],
  ['feedback', '상태와 피드백'],
];

const names = {
  button: 'Button', 'icon-button': 'Icon Button', dropdown: 'Dropdown', input: 'Input',
  textarea: 'Textarea', select: 'Select', checkbox: 'Checkbox', radio: 'Radio', switch: 'Switch',
  sidebar: 'Sidebar', navigation: 'Navigation', panel: 'Panel', table: 'Table', tabs: 'Tabs',
  accordion: 'Accordion', dialog: 'Dialog', pagination: 'Pagination', 'empty-state': 'Empty State',
  badge: 'Badge', tooltip: 'Tooltip', toast: 'Toast', alert: 'Alert', progress: 'Progress', skeleton: 'Skeleton',
};
const translations = {
  dropdown: '드롭 다운 메뉴 정렬', select: '셀렉트 선택', input: '인풋 입력창',
  radio: '라디오 버튼', dialog: '다이얼로그 모달', tabs: '탭 메뉴', navigation: '네비게이션 메뉴',
  panel: '패널', progress: '프로그레스 진행률', alert: '경고 오류', switch: '토글',
  toast: '알림 팝업', textarea: '텍스트 영역', checkbox: '체크 박스', pagination: '페이지네이션',
};
const byId = new Map(demos.map(demo => [demo.id, demo]));

function componentURL(id) {
  const url = new URL(window.location.href);
  url.searchParams.set('component', id);
  url.hash = 'components';
  return url;
}

function normalize(text) {
  return text.normalize('NFKC').toLocaleLowerCase().replace(/[\s_-]/g, '');
}

function samplePane(demo, markup, theme, signal) {
  const pane = document.createElement('div');
  pane.className = 'catalog-pane';
  pane.dataset.theme = theme;
  const label = theme === 'light' ? '라이트' : '다크';
  pane.innerHTML = `<div class="catalog-pane-label"><span></span> ${label}</div>
    <div class="catalog-interaction pc-interaction" data-pc-interaction data-interaction-state="default">
      <div role="group" aria-label="${label} · ${demo.name} 견본" data-demo="${demo.id}" data-pc-interaction-content>${markup}</div>
      <p data-pc-interaction-message></p>
    </div>`;
  pane.querySelector('.catalog-pane-label span').append(icon(theme === 'light' ? 'sun' : 'moon', { size: 16 }));
  // Every ID, ID reference, radio group and named accordion belongs to its theme's specimen.
  for (const element of pane.querySelectorAll('*')) {
    for (const attr of [...element.attributes]) {
      if (attr.value.includes('pc-demo-')) {
        element.setAttribute(attr.name, attr.value.replaceAll('pc-demo-', 'pc-demo-' + theme + '-'));
      }
    }
  }
  demo.bind?.(pane.querySelector('[data-demo]'), { setCurrent, setStatus, showToast, signal });
  return pane;
}

function detail(host, demo, stylePreference) {
  const scope = new AbortController();
  const { signal } = scope;
  const markup = (typeof demo.markup === 'function' ? demo.markup() : demo.markup).trim();
  const article = document.createElement('article');
  article.className = 'catalog-detail';
  article.dataset.component = demo.id;
  article.innerHTML = `
    <header class="catalog-detail-heading">
      <div class="catalog-heading-line"><h2 lang="en" tabindex="-1">${names[demo.id]}</h2><span lang="ko">${demo.name}</span></div>
      <p>${demo.description}</p>
    </header>
    <div class="catalog-stage">
      <div class="catalog-toolbar">
        <label class="catalog-state-control">상태
          <select class="pc-select" data-catalog-state aria-label="${demo.name} 상태">${INTERACTION_STATES.map(s => '<option value="' + s + '">' + states[s] + '</option>').join('')}</select>
        </label>
        <label class="catalog-state-control">표현
          <select class="pc-select" data-catalog-strength aria-label="견본 표현 강도">
            <option value="">문서 설정</option><option value="quiet">절제형</option><option value="expressive">표현형</option>
          </select>
        </label>
        <button class="catalog-play" type="button" aria-pressed="false"><span aria-hidden="true"></span><b>모션 재생</b></button>
      </div>
      <div class="catalog-pair"></div>
    </div>
    <span class="site-sr" role="status" data-catalog-notice></span>`;
  const pair = article.querySelector('.catalog-pair');
  const panes = ['light', 'dark'].map(theme => samplePane(demo, markup, theme, signal));
  const groups = panes.map(pane => pane.querySelector('[data-pc-interaction]'));
  pair.append(...panes);
  const state = article.querySelector('[data-catalog-state]');
  const strength = article.querySelector('[data-catalog-strength]');
  const play = article.querySelector('.catalog-play');
  const notice = article.querySelector('[data-catalog-notice]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer = 0;
  function apply(stateId) {
    state.value = stateId;
    for (const group of groups) setInteractionState(group, stateId, stateId === 'error' ? errorMessages[demo.id] : undefined);
    notice.textContent = states[stateId] + ' 상태';
  }
  function stop() {
    clearTimeout(timer);
    play.setAttribute('aria-pressed', 'false');
    play.querySelector('b').textContent = reduced.matches ? '다음 상태' : '모션 재생';
  }
  function reflectStyle() {
    for (const pane of panes) {
      const root = document.documentElement;
      const palette = root.dataset.palette;
      if (palette) pane.dataset.palette = palette;
      else delete pane.dataset.palette;
      if (root.dataset.accent) pane.dataset.accent = root.dataset.accent;
      else delete pane.dataset.accent;
      pane.dataset.pixel = stylePreference.value || root.dataset.pixel || 'quiet';
    }
  }
  strength.value = stylePreference.value;
  reflectStyle();
  const observer = new MutationObserver(reflectStyle);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette', 'data-accent', 'data-pixel'] });
  strength.onchange = () => { stylePreference.value = strength.value; reflectStyle(); };
  state.onchange = () => { stop(); apply(state.value); };
  // A single user-triggered pass gives hover, press and wait long enough to be inspected.
  play.onclick = () => {
    if (play.getAttribute('aria-pressed') === 'true') { stop(); return; }
    if (reduced.matches) {
      const next = (INTERACTION_STATES.indexOf(state.value) + 1) % INTERACTION_STATES.length;
      apply(INTERACTION_STATES[next]);
      return;
    }
    const sequence = [['hover', 640], ['active', 320], ['loading', 950], ['default', 0]];
    play.setAttribute('aria-pressed', 'true');
    play.querySelector('b').textContent = '일시 정지';
    function step(index) {
      apply(sequence[index][0]);
      if (index + 1 === sequence.length) stop();
      else timer = setTimeout(() => step(index + 1), sequence[index][1]);
    }
    step(0);
  };
  function motionPreference() {
    stop();
    play.setAttribute('aria-label', reduced.matches ? '움직임 줄이기 · 다음 상태' : '모션 재생 또는 일시 정지');
  }
  reduced.addEventListener('change', motionPreference, {signal});
  motionPreference();
  host.replaceChildren(article);
  const detach = enhance(pair);
  example(article, '사용 예제 코드', specimenSource(demo, markup));
  return () => { stop(); observer.disconnect(); scope.abort(); detach(); };
}

export function render(host) {
  const events = new AbortController();
  const { signal } = events;
  const list = document.createElement('div');
  list.className = 'pc-catalog';
  list.innerHTML = `
    <aside class="catalog-finder" aria-label="컴포넌트 찾기">
      <label class="catalog-search"><span></span><input type="search" name="component-search" placeholder="컴포넌트 검색" aria-label="한국어 또는 영어로 컴포넌트 검색" autocomplete="off"></label>
      <button type="button" class="catalog-index-toggle" aria-controls="catalog-groups" aria-expanded="false">분류별 목록 <span aria-hidden="true"></span></button>
      <nav id="catalog-groups" aria-label="분류별 컴포넌트"></nav>
      <div class="catalog-no-results" hidden><p>일치하는 컴포넌트가 없습니다.</p><button type="button" class="pc-button">검색 지우기</button></div>
      <span class="site-sr" data-count role="status"></span>
    </aside>
    <div class="catalog-page"></div>`;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./component-browser.css', import.meta.url);
  list.prepend(stylesheet);
  list.querySelector('.catalog-search span').append(icon('search', { size: 16 }));
  list.querySelector('.catalog-index-toggle span').append(icon('chevron', { size: 16 }));
  const nav = list.querySelector('nav');
  const find = list.querySelector('input[type=search]');
  const toggle = list.querySelector('.catalog-index-toggle');
  const page = list.querySelector('.catalog-page');
  const count = list.querySelector('[data-count]');
  const empty = list.querySelector('.catalog-no-results');
  const stylePreference = { value: '' };
  const compact = matchMedia('(max-width: 767px)');
  let current;
  let unmount;
  for (const [id, title] of groups) {
    const group = document.createElement('details');
    group.className = 'catalog-group';
    group.dataset.group = id;
    const summary = document.createElement('summary');
    summary.textContent = title;
    const links = document.createElement('div');
    for (const demo of demos.filter(d => d.group === id)) {
      const link = document.createElement('a');
      link.href = componentURL(demo.id);
      link.dataset.id = demo.id;
      link.textContent = names[demo.id];
      link.lang = 'en';
      link.setAttribute('aria-label', names[demo.id] + ' · ' + demo.name);
      links.append(link);
    }
    group.append(summary, links);
    nav.append(group);
  }

  function toggleIndex(open) {
    nav.hidden = compact.matches && !open;
    toggle.setAttribute('aria-expanded', String(!nav.hidden));
  }
  function filter() {
    const query = normalize(find.value.trim());
    let matches = 0;
    for (const group of nav.children) {
      let visible = 0;
      for (const link of group.querySelectorAll('a')) {
        const demo = byId.get(link.dataset.id);
        const terms = [demo.name, names[demo.id], translations[demo.id] || ''];
        link.hidden = !terms.some(term => normalize(term).includes(query));
        if (!link.hidden) visible++;
      }
      matches += visible;
      group.hidden = visible === 0;
      group.open = visible > 0 && (Boolean(query) || group.dataset.group === current.group);
    }
    empty.hidden = matches > 0;
    count.textContent = matches + '개의 컴포넌트';
  }
  function select(id, moveFocus) {
    const demo = byId.get(id) || demos[0];
    if (demo === current) return;
    unmount?.();
    current = demo;
    unmount = detail(page, demo, stylePreference);
    for (const link of nav.querySelectorAll('a')) {
      if (link.dataset.id === demo.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    filter();
    if (moveFocus) {
      toggleIndex(false);
      const heading = page.querySelector('h2');
      heading.focus({ preventScroll: true });
      if (compact.matches || heading.getBoundingClientRect().top < 0) heading.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  function choose(id) {
    if (id !== current.id) history.pushState(history.state, '', componentURL(id));
    if (id === current.id) {
      toggleIndex(false);
      page.querySelector('h2').focus();
    } else select(id, true);
  }
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[data-id]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    choose(link.dataset.id);
  });
  find.oninput = () => { filter(); toggleIndex(true); };
  find.onkeydown = event => {
    if (event.isComposing) return;
    const first = nav.querySelector('details:not([hidden]) a:not([hidden])');
    if (event.key === 'ArrowDown' && first) {
      event.preventDefault();
      toggleIndex(true);
      first.closest('details').open = true;
      first.focus();
    } else if (event.key === 'Enter' && first) {
      event.preventDefault();
      choose(first.dataset.id);
    }
  };
  empty.querySelector('button').onclick = () => { find.value = ''; filter(); toggleIndex(true); find.focus(); };
  toggle.onclick = () => toggleIndex(nav.hidden);
  compact.addEventListener('change', () => toggleIndex(Boolean(find.value)), {signal});
  window.addEventListener('popstate', () => {
    if (location.hash === '#components') select(new URL(location.href).searchParams.get('component'), false);
  }, {signal});

  host.replaceChildren(list);
  select(new URL(location.href).searchParams.get('component'), false);
  toggleIndex(false);
  return () => { events.abort(); unmount?.(); list.remove(); };
}
