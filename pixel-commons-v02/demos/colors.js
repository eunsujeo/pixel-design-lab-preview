import { example } from '../lib/docs-example.js';
import { specimen } from './specimens.js';

const paletteNames = { bloom: '블룸', slate: '슬레이트', apricot: '애프리콧' };
const roles = {
  bg:'페이지 바탕', surface:'콘텐츠 면', soft:'보조 면', well:'입력 바닥',
  ink:'본문', muted:'보조 글자', line:'구분선', 'line-strong':'조작부 테', key:'키 아랫면',
  accent:'강조 면', 'on-accent':'강조 면 위 글자', 'accent-ink':'강조 글자',
  'accent-deep':'강조 아랫면', 'accent-tint':'선택 면',
  success:'성공', 'success-tint':'성공 바탕', warning:'주의', 'warning-tint':'주의 바탕',
  danger:'오류', 'danger-tint':'오류 바탕', focus:'초점', pop:'보조 장식색'
};

const accentFamilies = { teal:'청록', amber:'호박', blue:'파랑' };
const accentRoles = { '':'채움', '-on':'채움 위 글자', '-deep':'아랫면', '-tint':'옅은 면', '-ink':'강조 글자' };
const contrastPairs = [
  ['본문 / 콘텐츠 면','ink','surface',4.5],
  ['강조 면 위 글자','on-accent','accent',4.5],
  ['오류 글자 / 오류 면','danger','danger-tint',4.5],
  ['조작부 테 / 입력 바닥','line-strong','well',3],
  ['초점 / 페이지 바탕','focus','bg',3]
];

function luminance(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(pair => {
    const value = parseInt(pair,16) / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}

function hexColor(element) {
  const rgb = getComputedStyle(element).backgroundColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  return rgb ? '#' + rgb.slice(1).map(n => Number(n).toString(16).padStart(2,'0')).join('').toUpperCase()
    : getComputedStyle(element).backgroundColor;
}

function printSample(palette, theme) {
  const themeName = theme === 'dark' ? '어두운 바탕' : '밝은 바탕';
  return `<figure class="pc-color-proof" data-palette="${palette}" data-theme="${theme}">
    <figcaption>${themeName}</figcaption>
    <div class="pc-queue-sample">
      <span class="pc-queue-name">주간 검수</span>
      <div class="pc-queue-count"><strong>12</strong> 건</div>
      <div class="pc-queue-bars" role="img" aria-label="최근 5일 검수 4, 6, 3, 8, 12건">
        ${[4,6,3,8,12].map(n => `<i style="--items:${n}"></i>`).join('')}
      </div>
      <span class="pc-queue-status">접수 중</span>
    </div>
  </figure>`;
}

export function render(host) {
  const page = specimen(host);
  page.innerHTML = `<link rel="stylesheet" href="${new URL('./colors-v02.css',import.meta.url)}">
    <section><h2>세 팔레트의 밝고 어두운 면</h2>
      <div class="pc-color-collection">${Object.entries(paletteNames).map(([palette, name]) => `
        <article class="pc-color-family"><h3>${name} <small lang="en">${palette}</small></h3>
          <div class="pc-color-pair">${printSample(palette,'light')}${printSample(palette,'dark')}</div>
        </article>`).join('')}</div>
      <p class="spec-note"><a href="./compare.html">v0.1 기준색으로 같은 보고서 비교하기</a></p>
    </section>
    <section><h2>역할별 색상표</h2>
      <div class="spec-fields"><label>강조색<select class="pc-select">
        <option value="">문서 설정</option><option value="teal">청록</option>
        <option value="amber">호박</option><option value="blue">파랑</option>
      </select></label><p class="spec-note" data-palette-caption></p></div>
      <div data-color-scope>
        <div class="pc-color-material pc-panel">
          <div class="pc-color-choice" role="group" aria-label="검수 대상">
            <button class="pc-button" data-choice aria-pressed="true" type="button">표지</button>
            <button class="pc-button" data-choice aria-pressed="false" type="button">본문</button>
          </div>
          <label class="pc-field">교정지 이름<input class="pc-input" data-proof-name value="" required
            aria-invalid="true" aria-describedby="pc-proof-hint"></label>
          <p id="pc-proof-hint" data-hint role="status">이름이 비어 있습니다. 교정지 이름을 입력하세요.</p>
          <div class="pc-color-actions">
            <button class="pc-button" type="button" data-save data-variant="primary">검수 요청</button>
            <button class="pc-button" type="button" data-reset>다시 작성</button>
          </div>
        </div>
        <dl class="pc-color-ratios"></dl>
        <div class="spec-colors"></div>
        <details class="pc-color-inks"><summary>세 강조색의 기본 토큰 15개</summary><div class="spec-colors" data-base-inks></div></details>
        <p class="pc-pop-note"><span class="pc-pop-dot" aria-hidden="true"></span>보조 장식색은 그림의 작은 색점에 씁니다.
          <span class="pc-pop-misuse"><i aria-hidden="true">오류</i> 글자·상태에 쓰면 대비와 의미가 달라집니다.</span></p>
      </div>
    </section>`;
  const deck = page.querySelector('.spec-colors');
  const scope = page.querySelector('[data-color-scope]');
  const baseDeck = page.querySelector('[data-base-inks]');
  const chips = new Map();
  function appendColor(target,token,name) {
    const swatch = document.createElement('div');
    swatch.className = 'spec-color';
    swatch.innerHTML = '<i aria-hidden="true"></i><strong></strong><code></code><small></small>';
    swatch.querySelector('i').style.backgroundColor = 'var(--pc-' + token + ')';
    swatch.querySelector('strong').textContent = name;
    swatch.querySelector('code').textContent = '--pc-' + token;
    target.append(swatch);
    chips.set(token,swatch);
  }
  for (const [token,name] of Object.entries(roles)) appendColor(deck,token,name);
  for (const [tone,toneName] of Object.entries(accentFamilies)) {
    for (const [suffix,name] of Object.entries(accentRoles)) appendColor(baseDeck,tone + suffix,toneName + ' ' + name);
  }
  const ratios = page.querySelector('.pc-color-ratios');
  const outputs = contrastPairs.map(([name,,,minimum]) => {
    const row = document.createElement('div');
    row.innerHTML = '<dt></dt><dd></dd><small></small>';
    row.firstChild.textContent = name;
    row.lastChild.textContent = '기준 ' + minimum + ':1';
    ratios.append(row);
    return row.querySelector('dd');
  });
  const input = scope.querySelector('[data-proof-name]');
  const hint = scope.querySelector('[data-hint]');
  const choices = [...scope.querySelectorAll('[data-choice]')];
  const needsName = () => {
    const missing = !input.value.trim();
    input.setAttribute('aria-invalid', String(missing));
    hint.textContent = missing ? '이름이 비어 있습니다. 교정지 이름을 입력하세요.' : '';
    return missing;
  };
  for (const option of choices) option.onclick = () => {
    choices.forEach(item => item.setAttribute('aria-pressed',String(item === option)));
  };
  input.oninput = needsName;
  scope.querySelector('[data-save]').onclick = () => {
    if (needsName()) { input.focus(); return; }
    hint.textContent = input.value.trim() + ' · ' + choices.find(item => item.getAttribute('aria-pressed') === 'true').textContent + ' 검수를 요청했습니다.';
  };
  scope.querySelector('[data-reset]').onclick = () => {
    input.value = '';
    needsName();
    input.focus();
  };
  const root = document.documentElement;
  const select = page.querySelector('select');
  const caption = page.querySelector('[data-palette-caption]');
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  function sync() {
    const accent = select.value;
    if (accent) scope.dataset.accent = deck.dataset.accent = accent;
    else { delete scope.dataset.accent; delete deck.dataset.accent; }
    const values = new Map();
    for (const [token,card] of chips) {
      const value = hexColor(card.firstChild);
      card.querySelector('small').textContent = value;
      values.set(token,value);
    }
    contrastPairs.forEach(([,fg,bg],i) => {
      const a = luminance(values.get(fg)), b = luminance(values.get(bg));
      outputs[i].textContent = ((Math.max(a,b) + .05) / (Math.min(a,b) + .05)).toFixed(2) + ':1';
    });
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : scheme.matches;
    caption.textContent = (paletteNames[root.dataset.palette] || '기준색') + ' · ' + (dark ? '어두운 바탕' : '밝은 바탕');
  }
  select.addEventListener('change', sync);
  scheme.addEventListener('change', sync);
  const watch = new MutationObserver(sync);
  watch.observe(root, {attributes:true, attributeFilter:['data-theme','data-palette','data-accent']});
  sync();
  example(page,'팔레트·테마·강조색 적용 코드', `<section class="pc-panel" data-palette="apricot" data-theme="dark" data-accent="blue">
  <h2>주간 검수</h2>
  <span class="pc-badge" data-tone="success">접수 중</span>
  <button class="pc-button" data-variant="primary" type="button">검수 시작</button>
</section>`);
  return () => {
    watch.disconnect();
    scheme.removeEventListener('change', sync);
  };
}
