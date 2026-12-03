import { example } from '../lib/docs-example.js';
import { specimen } from './specimens.js';

const roles = {
  bg:'페이지 바탕', surface:'콘텐츠 면', soft:'보조 면', ink:'본문', muted:'보조 글자',
  accent:'선택 면', 'on-accent':'선택 면 위 글자', 'accent-ink':'강조 글자',
  success:'성공', warning:'주의', danger:'오류', line:'구분선', 'line-strong':'조작부 테', focus:'초점'
};
function colorValue(cssColor) {
  const rgb = cssColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  return rgb ? '#' + rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('').toUpperCase() : cssColor;
}
export function render(host) {
  const page = specimen(host);
  page.innerHTML = `<section><h2>역할별 팔레트</h2><p>강조색을 바꾸고 버튼 면과 그 위의 글자를 함께 확인하세요. 성공·주의·오류는 서비스의 강조색과 별개로 상태를 전달합니다.</p>
    <div class="spec-fields"><label>강조색<select class="pc-select"><option value="teal">청록</option><option value="amber">호박</option><option value="blue">파랑</option></select></label></div>
    <div class="spec-colors" data-accent="teal"></div></section>`;
  const deck=page.querySelector('.spec-colors');
  for(const [token,name] of Object.entries(roles)) {
    const swatch=document.createElement('div');
    swatch.className='spec-color';
    swatch.innerHTML='<i aria-hidden="true"></i><strong></strong><code></code><small></small>';
    swatch.querySelector('i').style.backgroundColor='var(--pc-'+token+')';
    swatch.querySelector('strong').textContent=name;
    swatch.querySelector('code').textContent='--pc-'+token;
    deck.append(swatch);
  }
  const sync=()=>{for(const card of deck.children)card.querySelector('small').textContent=colorValue(getComputedStyle(card.firstChild).backgroundColor);};
  const select=page.querySelector('select');
  select.onchange=()=>{deck.dataset.accent=select.value;sync();};
  const watch=new MutationObserver(sync);
  watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-accent']});
  sync();
  example(page,'서비스 강조색 범위',`<section data-accent="amber">
  <button class="pc-button" data-variant="primary">거래 확인</button>
</section>`);
  return ()=>watch.disconnect();
}
