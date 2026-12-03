import { example } from '../lib/docs-example.js';
import { icon } from '../lib/icons.js';

const templates=[
 {id:'finance',name:'모아 장부',description:'기간별 자산 흐름을 읽고 보유 자산과 개별 거래 명세를 엽니다.',media:'finance-preview.webp'},
 {id:'monitoring',name:'신호 관제실',description:'수집 중인 세 지표와 이벤트 로그를 대조하고 장애 대응 단계를 갱신합니다.',media:'monitoring-preview.webp'},
 {id:'community',name:'모눈 광장',description:'작품과 작가를 발견하고 댓글, 보관함, 알림을 사용합니다.',media:'community-preview.webp'},
];
export function render(host){
  const section=document.createElement('section');section.className='pc-template-gallery';section.setAttribute('aria-label','서비스 템플릿');
  const intro=document.createElement('p');intro.textContent='같은 버튼, 표, 차트와 상태 표시를 세 서비스에 적용했습니다. 각 화면의 설정에서 테마와 픽셀 강도를 바꿔 보세요.';section.append(intro);
  const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:var(--pc-space-4,16px);margin-block:var(--pc-space-5,20px)';
  for(const t of templates){
    const card=document.createElement('section');card.className='pc-panel';card.style.cssText='display:grid;align-content:start;gap:12px;min-width:0';
    const img=document.createElement('img');img.src='templates/assets/'+t.media;img.alt=t.name+' 화면 미리보기';img.width=600;img.height=350;img.style.cssText='display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:contain;object-position:center;background:var(--pc-bg)';
    const title=document.createElement('h2');title.textContent=t.name;const text=document.createElement('p');text.textContent=t.description;
    const a=document.createElement('a');a.href='templates/'+t.id+'.html';a.className='pc-button';a.dataset.variant='secondary';a.style.justifySelf='start';a.setAttribute('aria-label',t.name+' 템플릿 열기');a.append('템플릿 열기',icon('arrow'));
    card.append(img,title,text,a);grid.append(card);
  }
  section.append(grid);host.append(section);
  const consumer=document.createElement('section');
  consumer.innerHTML='<h2>겹 인쇄공방</h2><p>별도 프로젝트에서 v0.2 패키지와 Skill로 만든 인쇄 교정실입니다. 교정지의 잉크를 확인하고 승인하거나 수정 의견을 남겨 보세요.</p><p><a class="pc-button" data-variant="primary" href="./consumer/">교정실 열기</a> <a class="pc-button" href="./downloads/gyeop-print-proof-desk-source.tar.gz" download>독립 소스 받기</a></p>';
  host.append(consumer);
  example(section,'서비스에서 차트 연결',`<link rel="stylesheet" href="./lib/pixel-commons.css">
<section class="pc-panel" data-pixel="quiet">
  <h2>자산 흐름</h2><div id="trend"></div>
</section>
<script type="module">
  import { chart } from './lib/charts.js';
  chart(document.querySelector('#trend'), {
    type: 'area', labels: ['10.31', '11.30'],
    values: [0, 860000], unit: '원', title: '첫날 대비 평가액 변화'
  });
</script>`);
}
