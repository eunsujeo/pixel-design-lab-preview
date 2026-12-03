import { example } from '../lib/docs-example.js';
import { icon,iconNames } from '../lib/icons.js';
import { specimen } from './specimens.js';

export function render(host) {
  const page=specimen(host);
  page.innerHTML=`<section><h2>아이콘 도감</h2><p>아이콘을 선택해 실제 크기와 호출 코드를 확인하세요. 한 칸은 16px에서 두 픽셀, 24px에서 세 픽셀을 차지합니다.</p>
  <label>아이콘 찾기<input class="pc-input" type="search" placeholder="예: search, wallet, bell" aria-controls="pc-icon-catalog"></label>
  <ul class="spec-icons" id="pc-icon-catalog"></ul><p class="spec-note" role="status"></p>
  <div class="spec-grid-stage" aria-label="선택한 아이콘의 16·24·48px 견본"></div><div class="spec-example"></div></section>`;
  const catalog=page.querySelector('ul'), input=page.querySelector('input'), stage=page.querySelector('.spec-grid-stage'), code=page.querySelector('.spec-example'), status=page.querySelector('[role=status]');
  let selected='search';
  function choose(name) {
    selected=name;
    for(const button of catalog.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.name===name));
    stage.replaceChildren(...[16,24,48].map(size=>icon(name,{size})));
    const title=document.createElement('strong');title.textContent=name;stage.append(title);
    code.replaceChildren();
    example(code,'선택한 아이콘 사용',`import { icon } from '@pixel-commons/ui/icons';\n\n// 버튼 이름은 버튼에, 기호는 장식으로 둡니다.\nconst button = document.querySelector('.pc-icon-button');\nbutton.append(icon('${name}', { size: 16 }));`);
  }
  function filter() {
    catalog.replaceChildren();
    const names=iconNames.filter(name=>name.includes(input.value.trim().toLowerCase()));
    for(const name of names) {
      const item=document.createElement('li'),button=document.createElement('button'),label=document.createElement('code');
      button.type='button';button.dataset.name=name;label.textContent=name;
      button.append(icon(name,{size:24}),label);button.onclick=()=>choose(name);item.append(button);catalog.append(item);
    }
    status.textContent=names.length ? names.length+'개 아이콘' : '일치하는 아이콘이 없습니다.';
    stage.hidden=code.hidden=names.length===0;
    if(names.length)choose(names.includes(selected)?selected:names[0]);
  }
  input.oninput=filter;filter();
}
