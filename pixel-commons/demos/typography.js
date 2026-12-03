import { example } from '../lib/docs-example.js';
import { specimen } from './specimens.js';

export function render(host) {
  const page=specimen(host);
  page.innerHTML=`<section><h2>한글·영문 조판 견본</h2><div class="spec-fields">
    <label>문구<input class="pc-input" maxlength="80" value="오늘의 기록 Field Notes 04"></label>
    <label>제목 서체<select class="pc-select"><option value="--pc-display">Galmuri11 · Pixel</option><option value="--pc-font">Pretendard · Sans</option><option value="--pc-mono">시스템 고정폭</option></select></label>
    </div><div class="spec-type-wall"><small>Display / 제목</small><strong></strong><span>같은 정보도 화면에서 맡는 역할에 따라 다르게 읽힙니다. 이 본문은 긴 문장과 숫자 0123456789를 함께 담습니다.</span></div></section>
    <section><h2>텍스트 역할</h2><div class="spec-list"></div><p class="spec-note">한글과 영문은 같은 줄에서 확인하세요. 본문은 화면 폭이 충분할 때 68ch 안에 두고, 금액과 시각에는 고른 너비의 숫자를 사용합니다.</p></section>`;
  const input=page.querySelector('input'), select=page.querySelector('select'), output=page.querySelector('.spec-type-wall strong');
  const update=()=>{output.textContent=input.value||'가나다 ABC 0123';output.style.fontFamily='var('+select.value+')';};
  input.oninput=update;select.onchange=update;update();
  const list=page.querySelector('.spec-list');
  for(const [role,token,description] of [['브랜드·짧은 제목','--pc-display','Galmuri11 · 400 / 700'],['본문·조작부','--pc-font','Pretendard Variable'],['코드·측정값','--pc-mono','플랫폼 고정폭']]) {
    const row=document.createElement('div'),label=document.createElement('strong'),info=document.createElement('small');
    label.textContent=role;label.style.fontFamily='var('+token+')';info.textContent=token+' · '+description;row.append(label,info);list.append(row);
  }
  example(page,'제목·본문·금액',`.report h2 { font-family: var(--pc-heading); }
.report p { font-family: var(--pc-font); max-width: var(--pc-measure); }
.amount { font-variant-numeric: tabular-nums; }`);
}
