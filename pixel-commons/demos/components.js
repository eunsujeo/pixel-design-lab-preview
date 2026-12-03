import { enhance, INTERACTION_STATES, setCurrent, setStatus, showToast } from '../lib/components.js';
import { example } from '../lib/docs-example.js';
import { icon } from '../lib/icons.js';

const groups = [
  ['controls', '입력과 선택', '양식, 필터, 자주 쓰는 단일 작업에 사용합니다.'],
  ['structure', '구조와 탐색', '기록을 읽고 다른 보기나 세부 작업으로 이동합니다.'],
  ['feedback', '상태와 피드백', '처리 중인 작업과 다음에 할 일을 알립니다.'],
];

const states = {
  default: '기본', hover: '호버', active: '활성', focus: '포커스',
  disabled: '비활성', loading: '로딩', error: '오류',
};

const errorMessages = {
  button: '초안을 저장하지 못했습니다. 기본 상태로 돌아가 다시 저장하세요.',
  'icon-button': '보관함과 연결할 수 없습니다. 연결을 확인하고 다시 추가하세요.',
  input: '거래 검색에 실패했습니다. 거래 코드와 연결을 확인하세요.',
  textarea: '메모를 동기화하지 못했습니다. 입력한 내용은 이 화면에 남아 있습니다.',
  select: '선택한 기간의 집계를 열 수 없습니다. 다른 기간을 골라 보세요.',
  checkbox: '내보낼 열을 불러오지 못했습니다. 목록을 다시 요청하세요.',
  radio: '알림 채널을 저장하지 못했습니다. 채널을 다시 선택하세요.',
  switch: '수집 설정이 반영되지 않았습니다. 연결을 확인하고 다시 바꾸세요.',
  panel: '이 화면에서 보유 자산을 열 수 없습니다. 잠시 후 다시 조회하세요.',
  table: '정산 내역을 갱신하지 못했습니다. 표에 이전 자료가 남아 있습니다.',
  tabs: '선택한 지표를 가져오지 못했습니다. 다시 열거나 다른 지표를 확인하세요.',
  accordion: '청구 안내의 최신 버전을 불러오지 못했습니다. 아래에는 이전 안내가 남아 있습니다.',
  dialog: '명세를 만들 수 없습니다. 다시 열기 전에 내역을 확인하세요.',
  pagination: '다음 페이지를 불러오지 못했습니다. 현재 페이지에서 다시 시도하세요.',
  badge: '동기화 결과를 확인할 수 없습니다. 배지는 마지막으로 확인한 상태를 표시합니다.',
  tooltip: '도움말을 갱신하지 못했습니다. 같은 용어를 지표 안내에서 확인할 수 있습니다.',
  toast: '알림을 보내지 못했습니다. 저장 결과를 화면에서 확인하세요.',
  alert: '연결 복구를 완료하지 못했습니다. 리전 연결을 다시 확인하세요.',
  progress: '내보내기가 중단되었습니다. 완료한 건수를 확인한 뒤 다시 시작하세요.',
  skeleton: '작업 기록을 불러오지 못했습니다. 목록을 다시 조회하세요.',
  dropdown: '기록을 다시 정렬하지 못했습니다. 현재 표시 순서를 확인하세요.',
  sidebar: '선택한 운영 화면을 열지 못했습니다. 잠시 후 다시 시도하세요.',
  navigation: '선택한 서비스 페이지를 찾을 수 없습니다. 현재 페이지를 계속 볼 수 있습니다.',
  'empty-state': '검색 결과를 확인할 수 없습니다. 연결을 확인하고 다시 검색하세요.',
};

const styles = `
.pc-catalog {
  display: grid;
  gap: var(--pc-space-7);
}
.pc-catalog h2, .pc-catalog h3 {
  margin: 0;
}
.pc-catalog h2 {
  font: var(--pc-heading-weight) var(--pc-text-xl)/1.3 var(--pc-heading);
  letter-spacing: var(--pc-heading-tracking);
}
.pc-catalog h3 {
  font-size: var(--pc-text-lg);
}
.pc-catalog-group > p, .pc-specimen header p {
  margin: 4px 0 0;
  color: var(--pc-muted);
  font-size: var(--pc-text-sm);
  line-height: 1.5;
}
.pc-specimens {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--pc-space-5) var(--pc-space-6);
  margin-block-start: var(--pc-space-4);
}
.pc-specimen {
  border-block-start: var(--pc-edge) solid var(--pc-line-strong);
  padding-block-start: var(--pc-space-3);
  min-inline-size: 0;
}
.pc-specimen-live {
  margin-block-start: var(--pc-space-3);
  min-inline-size: 0;
}
.pc-specimen-live [data-demo] :where(p, ul, h4) {
  margin-block: 0;
}
.pc-specimen-live :where(ul) {
  padding-inline-start: 1.35em;
}
.pc-specimen-live :where(.pc-badge, .pc-help) {
  align-self: center;
}
.pc-catalog .demo-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--pc-space-2);
}
.pc-catalog .demo-stack {
  display: grid;
  gap: var(--pc-space-2);
}
.pc-specimen-live .pc-table-wrap { max-block-size: 190px; }
.pc-specimen-live .pc-table caption { font-size: var(--pc-text-sm); }
.pc-specimen-live .pc-dialog [role="status"] { min-block-size: 1.4em; }
.pc-catalog .pc-code-example { margin: var(--pc-space-2) 0 0; }
.pc-catalog .pc-code-example summary { min-height: 44px; align-content: center; }
@media (max-width: 940px) {
  .pc-specimens { grid-template-columns: minmax(0, 1fr); }
}
`;

function bindLocalNavigation(root, { setCurrent }) {
  const nav = root.querySelector('nav');
  const panels = [...root.querySelectorAll('[data-view]')];
  const status = root.querySelector('[role="status"]');
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const panel = panels.find(view => '#' + view.id === link.hash);
    if (!panel) return;
    event.preventDefault();
    setCurrent(nav, link, nav.matches('.pc-sidebar') ? 'location' : 'page');
    nav.querySelector('[data-pc-state-target]')?.removeAttribute('data-pc-state-target');
    link.setAttribute('data-pc-state-target', '');
    for (const view of panels) view.hidden = view !== panel;
    status.textContent = link.textContent.trim() + ' 화면을 표시했습니다.';
  });
}

const demos = [
  {
    group: 'controls', id: 'button', name: '버튼',
    description: '보고서 초안 저장, 다시 편집하기, 권한이 필요한 발행을 비교합니다.',
    markup: `
      <div class="demo-stack">
        <div class="demo-row">
          <button type="button" class="pc-button" data-variant="primary" data-pc-state-target>초안 저장</button>
          <button type="button" class="pc-button" data-variant="quiet">다시 편집</button>
          <button type="button" class="pc-button" disabled>발행 권한 필요</button>
        </div>
        <p role="status" class="pc-help">저장되지 않은 변경이 있습니다.</p>
      </div>`,
    bind: function(root) {
      const [save, edit] = root.querySelectorAll('button');
      const status = root.querySelector('[role="status"]');
      save.addEventListener('click', () => {
        status.textContent = '초안을 저장했습니다.';
        save.disabled = true;
        edit.focus();
      });
      edit.addEventListener('click', () => {
        status.textContent = '저장되지 않은 변경이 있습니다.';
        save.disabled = false;
        save.focus();
      });
    },
  },
  {
    group: 'controls', id: 'icon-button', name: '아이콘 버튼',
    description: '아이콘으로만 보이는 보관 버튼에도 이름과 눌림 상태를 제공합니다.',
    markup: () => `
      <div class="demo-row">
        <button type="button" class="pc-icon-button" aria-label="작품 보관" aria-pressed="false" data-pc-state-target>${icon('bookmark', {size: 20}).outerHTML}</button>
        <p role="status" class="pc-help">보관함에 없는 작품</p>
      </div>`,
    bind: function(root) {
      const button = root.querySelector('button');
      button.addEventListener('click', () => {
        const saved = button.getAttribute('aria-pressed') === 'false';
        button.setAttribute('aria-pressed', String(saved));
        root.querySelector('[role="status"]').textContent = saved ? '보관함에 추가했습니다.' : '보관함에서 뺐습니다.';
      });
    },
  },
  {
    group: 'controls', id: 'dropdown', name: '드롭다운',
    description: '기록 순서를 바꿉니다. 방향키로 이동하고 Escape로 메뉴를 닫습니다.',
    markup: () => `
      <div class="demo-stack">
        <div class="pc-dropdown">
          <button class="pc-button" type="button" id="pc-demo-sort-trigger" data-pc-menu-button data-pc-state-target
            aria-haspopup="menu" aria-expanded="false" aria-controls="pc-demo-sort-menu">기록 정렬 ${icon('chevron').outerHTML}</button>
          <div class="pc-dropdown-menu" id="pc-demo-sort-menu" role="menu"
            aria-labelledby="pc-demo-sort-trigger" hidden>
            <button type="button" role="menuitem" tabindex="-1" data-pc-action="recent">최신 기록 먼저</button>
            <button type="button" role="menuitem" tabindex="-1" disabled>담당자 기준 · 준비 중</button>
            <button type="button" role="menuitem" tabindex="-1" data-pc-action="oldest">오래된 기록 먼저</button>
          </div>
        </div>
        <ol>
          <li data-day="30">11월 30일 · 기록 발행</li>
          <li data-day="26">11월 26일 · 자료 보완</li>
          <li data-day="21">11월 21일 · 검토 요청</li>
        </ol>
        <p class="pc-help" role="status">최신 기록부터 표시합니다.</p>
      </div>`,
    bind: function(root) {
      const list = root.querySelector('ol');
      const status = root.querySelector('[role="status"]');
      root.addEventListener('pc:menuaction', ({ detail }) => {
        const recent = detail.action === 'recent';
        const order = recent ? -1 : 1;
        const entries = [...list.children].sort((a, b) => order * (Number(a.dataset.day) - Number(b.dataset.day)));
        list.append(...entries);
        status.textContent = recent ? '최신 기록부터 표시합니다.' : '오래된 기록부터 표시합니다.';
      });
    },
  },
  {
    group: 'controls', id: 'input', name: '텍스트 입력',
    description: '거래 코드를 검색합니다. 형식 오류는 입력 아래에 표시합니다.',
    markup: `
      <form class="demo-stack" novalidate>
        <div class="pc-field">
          <label for="pc-demo-code">거래 코드</label>
          <input class="pc-input" id="pc-demo-code" type="search" value="12" data-pc-state-target
            placeholder="A-101" aria-invalid="true" aria-describedby="pc-demo-code-note">
          <p class="pc-help" id="pc-demo-code-note" data-tone="danger" role="status">A-101과 같은 형식으로 입력하세요.</p>
        </div>
        <div><button type="submit" class="pc-button">검색</button></div>
      </form>`,
    bind: function(root) {
      const input = root.querySelector('input');
      const status = root.querySelector('[role="status"]');
      root.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        const code = input.value.trim().toUpperCase();
        const valid = /^[A-Z]-[0-9]{3}$/.test(code);
        input.setAttribute('aria-invalid', String(!valid));
        status.dataset.tone = valid ? 'neutral' : 'danger';
        status.textContent = !valid ? 'A-101과 같은 형식으로 입력하세요.'
          : code === 'A-101' ? 'A-101 · 운하 작업실 정산 42,000원' : '일치하는 거래가 없습니다.';
        if (!valid) input.focus();
      });
    },
  },
  {
    group: 'controls', id: 'textarea', name: '긴 글 입력',
    description: '검토 메모는 80자까지 입력할 수 있습니다.',
    markup: `
      <div class="pc-field">
        <label for="pc-demo-note">검토 메모</label>
        <textarea class="pc-textarea" id="pc-demo-note" maxlength="80" rows="3" aria-describedby="pc-demo-note-size" data-pc-state-target></textarea>
        <p class="pc-help" id="pc-demo-note-size"><output for="pc-demo-note" aria-live="off">0</output> / 80자</p>
      </div>`,
    bind: function(root) {
      const input = root.querySelector('textarea');
      input.addEventListener('input', () => { root.querySelector('output').value = input.value.length; });
    },
  },
  {
    group: 'controls', id: 'select', name: '선택 상자',
    description: '조회 기간을 바꾸면 합계가 갱신됩니다.',
    markup: `
      <div class="pc-field">
        <label for="pc-demo-period">조회 기간</label>
        <select class="pc-select" id="pc-demo-period" data-pc-state-target>
          <option value="124">이번 주</option><option value="109">지난주</option>
          <option disabled>지난달 · 집계 중</option>
        </select>
        <p class="pc-help" role="status">이번 주 처리 124건</p>
      </div>`,
    bind: function(root) {
      const select = root.querySelector('select');
      select.addEventListener('change', () => {
        root.querySelector('[role="status"]').textContent = select.selectedOptions[0].textContent + ' 처리 ' + select.value + '건';
      });
    },
  },
  {
    group: 'controls', id: 'checkbox', name: '체크박스',
    description: '내보낼 열을 고릅니다. 일부만 선택하면 전체 선택이 혼합 상태를 표시합니다.',
    markup: `
      <div role="group" aria-label="내보낼 열">
        <label class="pc-check"><input type="checkbox" name="all" data-pc-state-target> 전체 선택</label>
        <div class="demo-row">
          <label class="pc-check"><input type="checkbox" name="field" checked> 금액</label>
          <label class="pc-check"><input type="checkbox" name="field"> 거래처</label>
        </div>
      </div>`,
    bind: function(root) {
      const master = root.querySelector('[name="all"]');
      const fields = [...root.querySelectorAll('[name="field"]')];
      const update = () => {
        const checked = fields.filter(input => input.checked).length;
        master.checked = checked === fields.length;
        master.indeterminate = checked > 0 && checked < fields.length;
      };
      root.addEventListener('change', event => {
        if (event.target === master) fields.forEach(input => { input.checked = master.checked; });
        update();
      });
      update();
    },
  },
  {
    group: 'controls', id: 'radio', name: '라디오 그룹',
    description: '알림을 전달할 채널 하나를 고릅니다. 방향키를 사용할 수 있습니다.',
    markup: `
      <fieldset class="pc-radio-group">
        <legend>알림 채널</legend>
        <label class="pc-radio"><input type="radio" name="pc-demo-channel" value="이메일" checked data-pc-state-target> 이메일</label>
        <label class="pc-radio"><input type="radio" name="pc-demo-channel" value="앱 알림"> 앱 알림</label>
        <p class="pc-help" role="status">이메일로 받습니다.</p>
      </fieldset>`,
    bind: function(root) {
      root.addEventListener('change', event => {
        root.querySelector('[role="status"]').textContent = '선택한 채널은 ' + event.target.value + '입니다.';
      });
    },
  },
  {
    group: 'controls', id: 'switch', name: '스위치',
    description: '실시간 수집을 켜거나 끕니다.',
    markup: `
      <label class="pc-switch"><input type="checkbox" role="switch" checked data-pc-state-target> 실시간 수집</label>
      <p class="pc-help" role="status">새 표본을 수집하고 있습니다.</p>`,
    bind: function(root) {
      const sw = root.querySelector('input');
      sw.addEventListener('change', () => {
        root.querySelector('[role="status"]').textContent = sw.checked ? '새 표본을 수집하고 있습니다.' : '수집을 일시 정지했습니다.';
      });
    },
  },
  {
    group: 'structure', id: 'sidebar', name: '사이드바',
    description: '운영 화면의 현재 위치를 표시합니다. 작은 화면에서는 메뉴가 가로로 줄바꿈합니다.',
    uses: ['setCurrent'],
    markup: `
      <div class="demo-stack">
        <nav class="pc-sidebar" aria-label="운영 메뉴">
          <a href="#pc-demo-overview" aria-current="location" data-pc-state-target>시스템 개요</a>
          <a href="#pc-demo-incident">장애 대응</a>
          <a href="#pc-demo-events">이벤트 기록</a>
        </nav>
        <div id="pc-demo-overview" data-view>서버 3대가 정상 응답 중입니다.</div>
        <div id="pc-demo-incident" data-view hidden>연결 지연 1건을 검토 중입니다.</div>
        <div id="pc-demo-events" data-view hidden>09:20 · 정기 점검을 완료했습니다.</div>
        <p class="pc-help" role="status"></p>
      </div>`,
    bind: bindLocalNavigation,
  },
  {
    group: 'structure', id: 'navigation', name: '내비게이션',
    description: '서비스에서 현재 페이지를 확인하고 다른 페이지로 이동합니다.',
    uses: ['setCurrent'],
    markup: `
      <div class="demo-stack">
        <nav class="pc-nav" aria-label="광장 페이지">
          <a href="#pc-demo-discover" aria-current="page" data-pc-state-target>작품 발견</a>
          <a href="#pc-demo-saved">보관함</a>
          <a href="#pc-demo-profile">내 프로필</a>
        </nav>
        <div id="pc-demo-discover" data-view>이번 주에 올라온 작품 8점을 둘러봅니다.</div>
        <div id="pc-demo-saved" data-view hidden>보관한 작품 2점을 다시 볼 수 있습니다.</div>
        <div id="pc-demo-profile" data-view hidden>소개와 공개 작품 4점을 관리합니다.</div>
        <p class="pc-help" role="status"></p>
      </div>`,
    bind: bindLocalNavigation,
  },
  {
    group: 'structure', id: 'panel', name: '패널과 컨테이너 상태',
    description: '조회 상태를 바꾸면 같은 패널 안에서 결과, 비어 있음, 오류 안내를 확인할 수 있습니다.',
    uses: ['setStatus'],
    markup: `
      <div class="demo-stack">
        <div class="pc-field">
          <label for="pc-demo-panel-state">조회 상태</label>
          <select class="pc-select" id="pc-demo-panel-state" data-pc-state-target>
            <option value="ready">조회 완료</option>
            <option value="loading">불러오는 중</option>
            <option value="empty">비어 있음</option>
            <option value="error">연결 오류</option>
            <option value="success">내보내기 성공</option>
            <option value="disabled">편집 제한</option>
          </select>
        </div>
        <section class="pc-panel demo-stack" data-pc-container aria-labelledby="pc-demo-result">
          <h4 id="pc-demo-result">보유 자산 내역</h4>
          <p data-pc-status class="pc-help" role="status"></p>
          <div data-pc-content>
            <p data-pc-when="ready success">현금성 자산 · ₩1,240,000</p>
            <span data-pc-when="loading" class="pc-skeleton" aria-hidden="true" hidden></span>
            <p data-pc-when="empty" hidden>등록된 자산이 없습니다.</p>
            <button data-pc-when="error" class="pc-button" type="button" hidden>다시 조회</button>
            <fieldset data-pc-when="disabled" disabled hidden><button class="pc-button" type="button">자산 편집</button></fieldset>
          </div>
        </section>
      </div>`,
    bind: function(root, { setStatus }) {
      const select = root.querySelector('select');
      const panel = root.querySelector('[data-pc-container]');
      const messages = {
        ready: '11월 30일 거래 1건', loading: '자산을 불러오고 있습니다.',
        empty: '검색 조건에 맞는 거래가 없습니다.', error: '자산 목록과 연결할 수 없습니다.',
        success: '자산 명세를 내보냈습니다.', disabled: '보기 권한으로 열었습니다.',
      };
      const update = () => setStatus(panel, select.value, messages[select.value]);
      select.addEventListener('change', update);
      panel.querySelector('button').addEventListener('click', () => {
        select.value = 'ready';
        update();
        select.focus();
      });
      update();
    },
  },
  {
    group: 'structure', id: 'table', name: '표',
    description: '열 머리글의 금액 버튼으로 거래를 오름차순이나 내림차순으로 정렬합니다.',
    markup: `
      <div class="pc-table-wrap" tabindex="0" role="region" aria-label="정산 내역">
        <table class="pc-table">
          <caption>11월 정산 내역</caption>
          <thead><tr><th scope="col">거래</th><th scope="col" data-align="number" aria-sort="none">
            <button type="button" class="pc-button" data-variant="quiet" data-pc-state-target>금액</button>
          </th></tr></thead>
          <tbody>
            <tr data-amount="42000"><th scope="row">오전 정산</th><td data-align="number">42,000원</td></tr>
            <tr data-amount="28000"><th scope="row">정기 이체</th><td data-align="number">28,000원</td></tr>
            <tr data-amount="35000"><th scope="row">저녁 정산</th><td data-align="number">35,000원</td></tr>
          </tbody>
        </table>
      </div>`,
    bind: function(root) {
      const button = root.querySelector('button');
      const heading = button.closest('th');
      const body = root.querySelector('tbody');
      button.addEventListener('click', () => {
        const direction = heading.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
        heading.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
        button.textContent = direction === 1 ? '금액 ↑' : '금액 ↓';
        const rows = [...body.rows].sort((a, b) => direction * (Number(a.dataset.amount) - Number(b.dataset.amount)));
        body.append(...rows);
      });
    },
  },
  {
    group: 'structure', id: 'tabs', name: '탭',
    description: '방향키와 Home·End로 지표 보기를 바꿉니다.',
    uses: ['enhance'],
    markup: `
      <div class="pc-tabs" data-pc-tabs>
        <div class="pc-tablist" role="tablist" aria-label="시스템 지표">
          <button class="pc-tab" type="button" role="tab" id="pc-demo-tab-a" aria-controls="pc-demo-tabpanel-a" aria-selected="true">응답 시간</button>
          <button class="pc-tab" type="button" role="tab" id="pc-demo-tab-b" aria-controls="pc-demo-tabpanel-b" aria-selected="false" tabindex="-1" disabled>테스트 지표</button>
          <button class="pc-tab" type="button" role="tab" id="pc-demo-tab-c" aria-controls="pc-demo-tabpanel-c" aria-selected="false" tabindex="-1">오류율</button>
        </div>
        <div class="pc-tabpanel" role="tabpanel" id="pc-demo-tabpanel-a" aria-labelledby="pc-demo-tab-a" tabindex="0">중앙 응답 시간 153ms</div>
        <div class="pc-tabpanel" role="tabpanel" id="pc-demo-tabpanel-b" aria-labelledby="pc-demo-tab-b" tabindex="0" hidden>지표 집계 중</div>
        <div class="pc-tabpanel" role="tabpanel" id="pc-demo-tabpanel-c" aria-labelledby="pc-demo-tab-c" tabindex="0" hidden>최근 한 시간 오류율 0.8%</div>
      </div>`,
  },
  {
    group: 'structure', id: 'accordion', name: '아코디언',
    description: '청구 안내 두 항목을 한 번에 하나씩 엽니다.',
    markup: `
      <div class="demo-stack">
        <details class="pc-accordion" name="pc-demo-billing" open>
          <summary>결제 시간</summary><div class="pc-accordion-body">매월 첫 영업일 오전 9시에 청구합니다.</div>
        </details>
        <details class="pc-accordion" name="pc-demo-billing">
          <summary>영수증 확인</summary><div class="pc-accordion-body">결제 내역에서 영수증을 내려받을 수 있습니다.</div>
        </details>
      </div>`,
  },
  {
    group: 'structure', id: 'dialog', name: '대화상자',
    description: '명세 내보내기를 확인합니다. Escape로 닫으면 초점이 호출 버튼으로 돌아옵니다.',
    uses: ['enhance'],
    markup: `
      <div class="demo-stack">
        <div><button class="pc-button" type="button" data-pc-open="pc-demo-export" data-pc-state-target>명세 내보내기</button></div>
        <p class="pc-help" role="status">11월 명세에 거래 3건이 있습니다.</p>
        <dialog class="pc-dialog" id="pc-demo-export" aria-labelledby="pc-demo-export-title">
          <h3 id="pc-demo-export-title">11월 명세 내보내기</h3>
          <p>거래 3건을 CSV 명세에 넣습니다.</p>
          <form method="dialog" class="pc-dialog-actions">
            <button class="pc-button" value="cancel" autofocus>취소</button>
            <button class="pc-button" data-variant="primary" value="confirm">명세 만들기</button>
          </form>
        </dialog>
      </div>`,
    bind: function(root) {
      const dialog = root.querySelector('dialog');
      root.querySelector('[data-pc-open]').addEventListener('click', () => { dialog.returnValue = ''; });
      dialog.addEventListener('close', () => {
        if (dialog.returnValue === 'confirm') root.querySelector('[role="status"]').textContent = '11월 명세 3건을 준비했습니다.';
      });
    },
  },
  {
    group: 'structure', id: 'pagination', name: '페이지 탐색',
    description: '이벤트 목록을 세 페이지로 나눕니다. 첫 페이지의 이전 버튼은 비활성입니다.',
    markup: `
      <div class="demo-stack">
        <nav class="pc-pagination" aria-label="이벤트 페이지">
          <button type="button" data-move="-1" disabled>이전</button>
          <button type="button" data-page="1" aria-label="1페이지" aria-current="page">1</button>
          <button type="button" data-page="2" aria-label="2페이지">2</button>
          <button type="button" data-page="3" aria-label="3페이지">3</button>
          <button type="button" data-move="1">다음</button>
        </nav>
        <p class="pc-help" role="status">1 / 3페이지 · 분석 작업 시작</p>
      </div>`,
    bind: function(root) {
      const summaries = ['분석 작업 시작', '데이터 동기화 완료', '보고서 내보내기 완료'];
      const nav = root.querySelector('nav');
      const pages = [...nav.querySelectorAll('[data-page]')];
      let page = 1;
      nav.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        page = Number(button.dataset.page || page + Number(button.dataset.move));
        for (const link of pages) {
          if (Number(link.dataset.page) === page) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        }
        nav.querySelector('[data-move="-1"]').disabled = page === 1;
        nav.querySelector('[data-move="1"]').disabled = page === pages.length;
        if (button.disabled) pages[page - 1].focus();
        root.querySelector('[role="status"]').textContent = page + ' / ' + pages.length + '페이지 · ' + summaries[page - 1];
      });
    },
  },
  {
    group: 'feedback', id: 'empty-state', name: '빈 상태',
    description: '작품 검색 결과가 없을 때 안내하고, 전체 결과로 돌아올 수 있게 합니다.',
    markup: `
      <div class="demo-stack">
        <form class="demo-stack" role="search">
          <div class="pc-field">
            <label for="pc-demo-empty-query">작품 검색</label>
            <input id="pc-demo-empty-query" class="pc-input" type="search" value="설원">
          </div>
          <div><button class="pc-button" type="submit">작품 찾기</button></div>
        </form>
        <div class="pc-empty" aria-labelledby="pc-demo-empty-title">
          <h4 id="pc-demo-empty-title">일치하는 작품이 없습니다</h4>
          <p>검색어를 바꾸거나 전체 작품을 볼 수 있습니다.</p>
          <div class="pc-empty-actions"><button class="pc-button" type="button" data-reset data-pc-state-target>전체 작품 보기</button></div>
        </div>
        <ul aria-label="검색 결과" hidden>
          <li>운하의 오후</li><li>열린 창가</li><li>부두 산책</li>
        </ul>
        <p class="pc-help" role="status"></p>
      </div>`,
    bind: function(root) {
      const form = root.querySelector('form');
      const query = form.querySelector('input');
      const empty = root.querySelector('.pc-empty');
      const list = root.querySelector('ul');
      const status = root.querySelector('[role="status"]');
      const works = [...list.children];
      function search() {
        const value = query.value.trim();
        let found = 0;
        for (const work of works) {
          work.hidden = !work.textContent.includes(value);
          if (!work.hidden) found++;
        }
        empty.hidden = found > 0;
        list.hidden = found === 0;
        status.textContent = found > 0 ? '작품 ' + found + '점을 찾았습니다.' : '작품 0점';
      }
      form.addEventListener('submit', event => {
        event.preventDefault();
        search();
      });
      root.querySelector('[data-reset]').addEventListener('click', () => {
        query.value = '';
        search();
        query.focus();
      });
      search();
    },
  },
  {
    group: 'feedback', id: 'badge', name: '배지',
    description: '동기화 결과에 색과 상태 이름을 함께 표시합니다.',
    markup: `
      <div class="demo-row">
        <span class="pc-badge" data-tone="neutral">대기</span>
        <span class="pc-badge" data-tone="success">완료</span>
        <span class="pc-badge" data-tone="warning">검토 필요</span>
        <span class="pc-badge" data-tone="danger">실패</span>
        <span class="pc-badge" data-tone="accent">현재 보기</span>
      </div>`,
  },
  {
    group: 'feedback', id: 'tooltip', name: '툴팁',
    description: '키보드 초점으로 뜻을 보고 Escape로 닫을 수 있습니다.',
    uses: ['enhance'],
    markup: () => `
      <span class="pc-tooltip">
        <button type="button" class="pc-icon-button" aria-label="중앙 응답 시간 도움말" data-pc-state-target
          aria-describedby="pc-demo-median">${icon('info', {size: 20}).outerHTML}</button>
        <span id="pc-demo-median" class="pc-tooltip-text" role="tooltip">요청의 절반이 이 시간 안에 완료됐습니다.</span>
      </span>`,
  },
  {
    group: 'feedback', id: 'toast', name: '토스트',
    description: '저장 결과를 표시합니다. 닫기 버튼을 눌러도 화면의 작업 내용은 유지됩니다.',
    uses: ['showToast'],
    markup: `
      <div class="demo-stack">
        <div class="demo-row">
          <button type="button" class="pc-button" data-tone="success" data-pc-state-target>동기화 성공</button>
          <button type="button" class="pc-button" data-variant="danger" data-tone="danger">연결 실패</button>
        </div>
        <div class="pc-toasts" aria-label="동기화 알림" tabindex="-1"></div>
      </div>`,
    bind: function(root, { showToast }) {
      const region = root.querySelector('.pc-toasts');
      root.addEventListener('click', event => {
        const tone = event.target.closest('button[data-tone]')?.dataset.tone;
        if (!tone) return;
        const text = tone === 'success' ? '11월 명세를 동기화했습니다.' : '연결에 실패했습니다. 잠시 뒤 다시 시도하세요.';
        showToast(region, text, { tone });
      });
    },
  },
  {
    group: 'feedback', id: 'alert', name: '인라인 알림',
    description: '연결이 복구될 때까지 오류와 다음 행동을 같은 위치에 표시합니다.',
    markup: `
      <div class="demo-stack">
        <div class="pc-alert" data-tone="danger"><p role="status">동부 리전에서 표본을 가져올 수 없습니다.</p></div>
        <div><button type="button" class="pc-button" data-pc-state-target>다시 연결</button></div>
      </div>`,
    bind: function(root) {
      const button = root.querySelector('button');
      const alert = root.querySelector('.pc-alert');
      button.addEventListener('click', () => {
        alert.dataset.tone = 'success';
        alert.querySelector('p').textContent = '연결을 복구했습니다. 표본 수집을 재개합니다.';
        button.hidden = true;
        const result = alert.querySelector('p');
        result.tabIndex = -1;
        result.focus();
      });
    },
  },
  {
    group: 'feedback', id: 'progress', name: '진행 표시',
    description: '분량을 아는 내보내기 작업과 완료 시간을 모르는 응답 대기를 함께 보여 줍니다.',
    markup: `
      <div class="demo-stack">
        <label for="pc-demo-progress">CSV 내보내기</label>
        <progress class="pc-progress" id="pc-demo-progress" value="7" max="10"></progress>
        <p class="pc-help" role="status">10건 중 7건</p>
        <div><button type="button" class="pc-button" data-pc-state-target>다음 1건 처리</button></div>
        <label for="pc-demo-pending">서버 응답 대기</label>
        <progress class="pc-progress" id="pc-demo-pending"></progress>
      </div>`,
    bind: function(root) {
      const progress = root.querySelector('progress');
      const button = root.querySelector('button');
      button.addEventListener('click', () => {
        progress.value++;
        const done = progress.value === progress.max;
        const result = root.querySelector('[role="status"]');
        result.textContent = done ? 'CSV 10건 처리 완료' : '10건 중 ' + progress.value + '건';
        if (done) {
          button.disabled = true;
          result.tabIndex = -1;
          result.focus();
        }
      });
    },
  },
  {
    group: 'feedback', id: 'skeleton', name: '스켈레톤',
    description: '다시 조회하는 동안 결과가 들어갈 자리를 남깁니다.',
    uses: ['setStatus'],
    markup: `
      <div class="demo-stack" data-pc-container>
        <div><button type="button" class="pc-button" data-pc-state-target>목록 다시 조회</button></div>
        <p class="pc-help" data-pc-status role="status">조회 완료</p>
        <div data-pc-content>
          <span data-pc-when="loading" class="pc-skeleton" aria-hidden="true" hidden></span>
          <p data-pc-when="ready">작업 기록 9건을 찾았습니다.</p>
        </div>
      </div>`,
    bind: function(root, { setStatus, signal }) {
      const container = root.querySelector('[data-pc-container]');
      const button = root.querySelector('button');
      let timer;
      button.addEventListener('click', () => {
        if (button.hasAttribute('aria-disabled')) return;
        button.setAttribute('aria-disabled', 'true');
        setStatus(container, 'loading', '작업 기록을 불러오고 있습니다.');
        timer = setTimeout(() => {
          setStatus(container, 'ready', '조회 완료');
          button.removeAttribute('aria-disabled');
        }, 500);
      });
      signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    },
  },
];

function specimenSource(demo, markup) {
  const names = ['enhance', ...(demo.uses || []).filter(name => name !== 'enhance')];
  const imports = 'import { ' + names.join(', ') + ' } from "./lib/components.js";\n';
  const root = 'const root = document.querySelector(\'[data-demo="' + demo.id + '"]\');\n';
  const setup = 'enhance(root.closest("[data-pc-interaction]"));\n';
  const binding = demo.bind
    ? '(' + demo.bind.toString() + ')(root, { ' + names.filter(name => name !== 'enhance').concat('signal: new AbortController().signal').join(', ') + ' });\n'
    : '';
  const module = '\n<script type="module">\n' + imports + root + setup + binding + '</script>';
  const scope = '[data-demo="' + demo.id + '"]';
  const layout = [
    markup.includes('demo-row') && scope + ' .demo-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--pc-space-2); }',
    markup.includes('demo-stack') && scope + ' .demo-stack { display: grid; gap: var(--pc-space-2); }',
  ].filter(Boolean);
  const style = layout.length ? '<style>\n' + layout.join('\n') + '\n</style>\n' : '';
  return '<link rel="stylesheet" href="./lib/pixel-commons.css">\n'
    + style + '<div class="pc-interaction" data-pc-interaction data-interaction-state="default">\n'
    + interactionMarkup(demo, markup) + '\n</div>' + module;
}

function interactionMarkup(demo, markup) {
  const control = 'pc-demo-state-' + demo.id;
  const status = control + '-message';
  const options = INTERACTION_STATES.map(state => {
    const message = state === 'error' ? ' data-message="' + errorMessages[demo.id] + '"' : '';
    return '<option value="' + state + '"' + message + '>' + states[state] + '</option>';
  }).join('\n      ');
  return `  <div data-pc-interaction-tools>
    <label for="${control}">상태 보기</label>
    <select id="${control}" class="pc-select" data-pc-interaction-select aria-label="${demo.name} 상태 보기">
      ${options}
    </select>
  </div>
  <div data-demo="${demo.id}" data-pc-interaction-content role="group" aria-label="${demo.name} 견본" aria-describedby="${status}">
    ${markup}
  </div>
  <p id="${status}" data-pc-interaction-message role="status"></p>`;
}

function addSpecimen(list, demo, signal) {
  const markup = (typeof demo.markup === 'function' ? demo.markup() : demo.markup).trim();
  const article = document.createElement('article');
  article.className = 'pc-specimen';
  article.dataset.component = demo.id;
  const heading = document.createElement('header');
  const name = document.createElement('h3');
  name.textContent = demo.name;
  const description = document.createElement('p');
  description.textContent = demo.description;
  heading.append(name, description);
  const live = document.createElement('div');
  live.className = 'pc-specimen-live pc-interaction';
  live.setAttribute('data-pc-interaction', '');
  live.dataset.interactionState = 'default';
  live.innerHTML = interactionMarkup(demo, markup);
  article.append(heading, live);
  list.append(article);
  demo.bind?.(live.querySelector('[data-pc-interaction-content]'), { setCurrent, setStatus, showToast, signal });
  example(article, '사용 예제 코드', specimenSource(demo, markup));
}

export function render(host) {
  const events = new AbortController();
  const catalog = document.createElement('div');
  catalog.className = 'pc-catalog';
  const style = document.createElement('style');
  style.textContent = styles;
  catalog.append(style);
  for (const [id, title, description] of groups) {
    const section = document.createElement('section');
    section.className = 'pc-catalog-group';
    section.setAttribute('aria-labelledby', 'pc-catalog-' + id);
    const heading = document.createElement('h2');
    heading.id = 'pc-catalog-' + id;
    heading.textContent = title;
    const intro = document.createElement('p');
    intro.textContent = description;
    const list = document.createElement('div');
    list.className = 'pc-specimens';
    section.append(heading, intro, list);
    catalog.append(section);
    for (const demo of demos.filter(item => item.group === id)) addSpecimen(list, demo, events.signal);
  }
  host.replaceChildren(catalog);
  const detach = enhance(catalog);
  return () => {
    events.abort();
    detach();
    catalog.remove();
  };
}
