(() => {
  const section = document.querySelector('#compare');
  if (!section) return;
  const archive = '../../reviews/evidence/LANG-01/';
  const screens = {
    'land01-hero': ['LAND-01 · 원본', '../LAND-01/'],
    'land02-hero': ['LAND-02 · 수강 랜딩', '../LAND-02/'],
    'new-hero': ['Expressive · 랜딩', './'],
    'old-product': ['LAND-02 · 도서관 분석', '../LAND-02/transfer.html#analytics'],
    'new-product': ['Product · 도서관 분석', 'product.html'],
  };
  const sets = {
    modes: ['new-hero', 'new-product'],
    landing: ['land01-hero', 'land02-hero', 'new-hero'],
    product: ['old-product', 'new-product'],
  };

  section.setAttribute('aria-labelledby', 'compare-title');
  section.innerHTML = `
    <h2 id="compare-title">두 모드의 공통 문법</h2>
    <div class="compare-controls">
      <label>비교 대상 <select id="compare-set">
        <option value="modes">Expressive와 Product</option>
        <option value="landing">랜딩 세 판</option><option value="product">도서관 분석 두 판</option>
      </select></label>
      <label>화면 크기 <select id="compare-width">
        <option value="1440">데스크톱 · 1440px</option><option value="390">모바일 · 390px</option>
      </select></label>
    </div>
    <div class="compare-frames"></div>
    <p class="compare-notes"></p>
    <table class="compare-grammar">
      <caption>화면에서 확인한 표현 차이</caption>
      <thead><tr><th scope="col">요소</th><th scope="col">Expressive</th><th scope="col">Product</th></tr></thead>
      <tbody>
        <tr><th scope="row">칸의 단위</th><td>밝은 창 여러 개가 기차 한 대를 이룬다.</td><td>책등 하나가 한 권이다. 밝은 책등으로 열 권씩 세고, 행 끝의 숫자로 확인한다.</td></tr>
        <tr><th scope="row">활자와 수치</th><td>제목의 ‘칸’ 한 글자에 빛을 주고 역 번호는 작게 둔다.</td><td>합계 420을 크게, 단위 ‘권’을 작게 쓴다. 요일별 권수는 오른쪽 끝에서 비교한다.</td></tr>
        <tr><th scope="row">표식</th><td>역의 진도를 빈 칸·반 칸·찬 칸으로 표시한다.</td><td>가장 많이 이용한 날을 깃발과 문구로 표시한다.</td></tr>
        <tr><th scope="row">선택과 반응</th><td>색을 바꾸면 같은 풍경의 명도가 어떻게 달라지는지 보인다.</td><td>기간이나 항목을 고르면 같은 120권 눈금 안에서 책등의 개수가 달라진다.</td></tr>
      </tbody>
    </table>
    <p><a href="product.html?font=system">일반 글꼴로 분석 화면 확인</a></p>
    <p class="compare-evidence"><a href="https://github.com/eunsujeo/pixel-design-lab-preview/blob/main/reviews/LANG-01.md">독립 리뷰</a> · <a href="https://github.com/eunsujeo/pixel-design-lab-preview/tree/main/reviews/evidence/LANG-01">전체 페이지 캡처</a></p>`;

  const width = section.querySelector('#compare-width');
  const set = section.querySelector('#compare-set');
  const frames = section.querySelector('.compare-frames');
  const notes = section.querySelector('.compare-notes');
  const grammar = section.querySelector('.compare-grammar');
  if (matchMedia('(max-width: 700px)').matches) width.value = '390';
  function refresh() {
    frames.dataset.width = width.value;
    frames.style.setProperty('--compare-count', String(sets[set.value].length));
    frames.innerHTML = sets[set.value].map(key => {
      const [name, url] = screens[key];
      const image = archive + width.value + '-' + key + '.webp';
      return `<figure><figcaption><strong>${name}</strong><a href="${url}">화면 열기</a></figcaption>
        <a href="${image}" target="_blank" rel="noopener" aria-label="${name} 캡처 원본 크기로 열기">
          <img src="${image}" width="${width.value}" height="${width.value === '390' ? 844 : 900}" alt="${name}의 첫 화면">
        </a></figure>`;
    }).join('');
    notes.textContent = findings[set.value];
    grammar.hidden = set.value !== 'modes';
  }
  const findings = {
    modes: '같은 크기의 칸을 풍경에서는 빛과 형태로, 서가에서는 셀 수 있는 양으로 읽는다.',
    landing: '같은 제목이 하늘을 얼마나 차지하는지, 읽고 난 시선이 시작 버튼과 세 장소 중 어디에 먼저 닿는지 비교할 수 있다.',
    product: '두 화면은 같은 주의 대출 420권을 보여 준다. 토요일 103권을 찾은 뒤 월요일과의 차이를 눈으로 따라가 볼 수 있다.',
  };
  set.addEventListener('change', refresh);
  width.addEventListener('change', refresh);
  refresh();
})();
