import { example } from '../lib/docs-example.js';
import { specimen } from './specimens.js';

const css = new URL('./type-proof.css', import.meta.url);
const available = new Set('한칸씩그리는픽셀아트도서관이용기록공방대출권주0123456789PIXEL· ');
const styles = [
  { id:'pixel', name:'Galmuri11', role:'표제·짧은 라벨', sizes:[22, 33], weight:400 },
  { id:'hand', name:'18칸 레터링', role:'한정 문구·워드마크', sizes:[18, 36], weight:400 },
  { id:'sans', name:'Pretendard', role:'본문·조작부', sizes:[20, 34], weight:620 }
];

export function render(host) {
  const page = specimen(host);
  page.innerHTML = `
    <link rel="stylesheet" href="${css}">
    <section class="pc-type-proof">
      <h2>같은 문구, 세 가지 활자</h2>
      <div class="pc-proof-controls">
        <label>비교 문구<input class="pc-input" data-phrase value="기록 PIXEL 02" maxlength="80"></label>
        <label>조판 크기<select class="pc-select" data-size>
          <option value="display">표제 · 서체별 크기</option><option value="small">작은 표기 · 서체별 크기</option><option value="equal">같은 크기 · 36px</option>
        </select></label>
        <label>Galmuri11 굵기<select class="pc-select" data-weight>
          <option value="400">보통 · 400</option><option value="700">굵게 · 700</option>
        </select></label>
      </div>
      <div class="pc-proof-lines">${styles.map(s => `
        <figure class="pc-proof-line" data-face="${s.id}">
          <figcaption><strong>${s.name}</strong><span>${s.role}</span><small></small></figcaption>
          <div class="pc-proof-ink"></div>
        </figure>`).join('')}
      </div>
      <p class="spec-note" data-scope role="status"></p>
      <p class="spec-note">Galmuri11의 기본 격자는 11px입니다. 자체 레터링은 LANG-01에서 18칸 높이로 그린 한글·영문·숫자·기호 39자를 담았습니다. <a href="../experiments/LANG-01/type.html">레터링 원도 보기</a></p>
    </section>
    <section><h2>제품 화면에 적용하기</h2>
      <div class="pc-type-ticket">
        <header><span>기록 보관함</span><span lang="en">Archive</span></header>
        <h3>주간 이용 기록</h3><p>이번 주에 저장한 항목을 모았습니다. 숫자와 단위는 목록 안에서 나란히 읽힙니다.</p>
        <dl><div><dt>저장한 기록</dt><dd>128 <small>건</small></dd></div><div><dt>지난주</dt><dd>104 <small>건</small></dd></div></dl>
      </div>
      <p class="spec-note">표제는 보통 굵기 Galmuri11 22px, 본문은 Pretendard 16px입니다. 작은 수치와 조작부에는 본문 서체를 사용합니다.</p>
    </section>`;
  const phrase = page.querySelector('[data-phrase]');
  const size = page.querySelector('[data-size]');
  const weight = page.querySelector('[data-weight]');
  const feedback = page.querySelector('[data-scope]');
  function update() {
    const text = phrase.value;
    styles.forEach(s => {
      const line = page.querySelector(`[data-face="${s.id}"]`);
      const height = size.value === 'equal' ? 36 : s.sizes[Number(size.value === 'display')];
      const w = s.id === 'pixel' ? Number(weight.value) : s.weight;
      line.style.setProperty('--proof-size', height + 'px');
      line.style.setProperty('--proof-weight', w);
      line.querySelector('.pc-proof-ink').textContent = text;
      line.querySelector('figcaption small').textContent = height + 'px · ' + w;
    });
    const fallback = [...new Set([...text].filter(ch => !available.has(ch)))];
    feedback.textContent = fallback.length
      ? '18칸 레터링에서 Pretendard로 보이는 글자 · ' + fallback.join(' ')
      : '이 문구는 18칸 레터링 원도에 있는 글자로 조판됩니다.';
    if (!text) feedback.textContent = '한글·영문·숫자를 입력해 세 줄을 비교하세요.';
  }
  phrase.addEventListener('input', update);
  size.addEventListener('change', update);
  weight.addEventListener('change', update);
  update();
  example(page, '표제와 본문', `.report h2 { font: 400 22px/1.4 var(--pc-display); }
.report p { font: 400 16px/1.65 var(--pc-font); max-width: var(--pc-measure); }
.amount { font-variant-numeric: tabular-nums; }`);
  example(page, '제한된 자체 활자를 가져오기', `@font-face {
  font-family: "PC Hand Study";
  src: url("./vendor/pixel-commons/assets/fonts/pc-hand-study.woff2") format("woff2");
  font-display: swap;
}
.wordmark { font: 400 36px/1.3 "PC Hand Study", var(--pc-font); }`);
}
