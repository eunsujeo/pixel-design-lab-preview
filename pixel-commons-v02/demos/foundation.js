import { example } from '../lib/docs-example.js';
import { icon } from '../lib/icons.js';
import { specimen } from './specimens.js';

export function render(host) {
  const page = specimen(host);
  page.innerHTML = `<section><h2>표현 강도</h2>
    <p>같은 버튼과 이름표를 업무 화면과 브랜드 화면에 놓아 보세요. 강도를 바꾸면 테의 두께, 눌림 깊이, 제목 서체가 함께 바뀝니다.</p>
    <div class="spec-fields"><label>표현 강도<select class="pc-select" name="intensity"><option value="expressive">Expressive · 브랜드</option><option value="quiet">Quiet · 업무</option></select></label></div>
    <div class="spec-sample" data-pixel="expressive"><small>14:30 KST</small><h3>월간 리포트</h3><p>정산 기록 12개가 준비되었습니다.</p><button class="pc-button" data-variant="primary" type="button">리포트 열기</button><p class="spec-note" role="status"></p></div><p class="spec-note" data-material></p>
    </section><section><h2>픽셀 격자와 간격</h2><div class="spec-grid-stage"></div><div class="spec-list" data-scale></div></section>
    <section><h2>패키지 사용</h2><p>별도의 빌드 단계 없이 정적 HTML에서 사용할 수 있습니다. 배포 묶음의 <code>package/lib/</code>를 서비스의 <code>vendor/pixel-commons/</code>로 복사하세요.</p>
    <a class="pc-button" href="./downloads/pixel-commons-ui-0.2.0.tgz" download>v0.2.0 다운로드</a></section>`;
  const sample = page.querySelector('.spec-sample');
  sample.querySelector('h3').style.fontFamily = 'var(--pc-heading)';
  sample.style.borderWidth = 'var(--pc-edge)';
  sample.style.borderRadius = 'var(--pc-radius)';
  sample.style.boxShadow = 'var(--pc-drop) var(--pc-drop) 0 var(--pc-line-strong)';
  const select=page.querySelector('select');
  function showMaterial() {
    sample.dataset.pixel=select.value;
    const css=getComputedStyle(sample);
    page.querySelector('[data-material]').textContent=[
      ['테 두께','--pc-edge'], ['모서리','--pc-radius'], ['그림자 거리','--pc-drop']
    ].map(([label, token])=>label+' '+css.getPropertyValue(token).trim()).join(' · ');
  }
  select.onchange=showMaterial;
  showMaterial();
  const preview = sample.querySelector('button');
  preview.onclick = () => {
    const open = preview.getAttribute('aria-expanded') !== 'true';
    preview.setAttribute('aria-expanded', String(open));
    preview.textContent = open ? '리포트 닫기' : '리포트 열기';
    sample.querySelector('[role=status]').textContent = open ? '조회 기간 11월 1일–30일 · 거래 12건 · 미결산 0건' : '';
  };
  preview.setAttribute('aria-expanded','false');
  const grid = page.querySelector('.spec-grid-stage');
  grid.append(icon('grid',{size:48}),icon('grid',{size:24}),icon('grid',{size:16}));
  const label = document.createElement('strong');
  label.textContent = '8 × 8'; grid.append(label);
  const scale = page.querySelector('[data-scale]');
  for (let i=1; i<=8; i++) {
    const row = document.createElement('div');
    const variable = '--pc-space-'+i;
    const value = getComputedStyle(page).getPropertyValue(variable).trim();
    row.innerHTML = '<code></code><i aria-hidden="true"></i><small></small>';
    row.querySelector('code').textContent = variable;
    row.querySelector('i').style.width = 'var('+variable+')';
    row.querySelector('i').style.background = 'var(--pc-accent-ink)';
    row.querySelector('small').textContent = value;
    scale.append(row);
  }
  example(page, '설치한 패키지에서 가져오기',
    "import '@pixel-commons/ui/style.css';\nimport { enhance } from '@pixel-commons/ui/components';\n\nconst dispose = enhance(document.querySelector('main'));\n// 페이지를 제거할 때\n// dispose();");
  example(page, '정적 HTML에서 가져오기', `<link rel="stylesheet" href="./vendor/pixel-commons/pixel-commons.css">
<main data-pixel="quiet" data-accent="blue">
  <button class="pc-button" data-variant="primary">리포트 열기</button>
</main>
<script type="module">
  import { enhance } from './vendor/pixel-commons/components.js';
  enhance(document.querySelector('main'));
<\/script>`);
}
