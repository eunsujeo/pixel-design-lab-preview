import { chart } from '../lib/charts.js';
import { icon } from '../lib/icons.js';

const css = new URL('./sync-motion.css', import.meta.url);
const batches = [8, 11, 5, 14, 10];
const phases = {
  loading: ['파일을 받고 있습니다', 'loading'],
  success: ['48개 파일을 저장했습니다', 'tick'],
  error: ['연결이 끊겼습니다 · 24개 파일 저장', 'error']
};

export function syncMotion(section) {
  section.innerHTML = `
    <link rel="stylesheet" href="${css}">
    <h2>파일 동기화</h2>
    <div class="pc-sync-panel pc-panel">
      <div class="pc-sync-readings">
        <div class="pc-sync-number" data-count></div>
        <div class="pc-sync-history" data-series></div>
      </div>
      <div class="pc-sync-progress" data-progress></div>
      <div class="pc-sync-footer">
        <div data-status role="status"></div>
        <div class="pc-sync-actions">
          <label>작업 결과<select class="pc-select" data-result><option value="success">저장 완료</option><option value="error">연결 오류</option></select></label>
          <button type="button" class="pc-button" data-variant="primary" data-run>동기화 재생</button>
        </div>
      </div>
    </div>`;
  const one = selector => section.querySelector(selector);
  const button = one('[data-run]');
  button.prepend(icon('reload'));
  const result = one('[data-result]');
  const status = one('[data-status]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => !reduce.matches && document.documentElement.dataset.motion !== 'off';
  const empty = batches.map(() => null);
  const count = chart(one('[data-count]'), { type:'digits', title:'보관한 파일', values:[984], unit:'개' });
  const series = chart(one('[data-series]'), {
    type:'bar', title:'회차별 수신', values:empty, unit:'개', labels:batches.map((_, i) => (i + 1) + '회')
  });
  const progress = chart(one('[data-progress]'), {
    type:'progress', title:'이번 동기화', values:[0], max:48, unit:'개'
  });
  let timer = 0;
  let running = false;
  let index = batches.length;
  let goal = 'success';

  function draw(stage, animate) {
    const values = batches.map((n, i) => i < index ? n : null);
    const received = values.reduce((sum, n) => sum + (n ?? 0), 0);
    const motion = animate && enabled();
    count.update({ values:[984 + received], motion });
    series.update({ values, motion });
    progress.update({ values:[received], motion });
    if (status.dataset.stage !== stage) {
      const [message, mark] = phases[stage];
      status.dataset.stage = stage;
      status.replaceChildren(icon(mark, { size:16 }), document.createTextNode(message));
    }
  }
  const finalIndex = () => goal === 'success' ? batches.length : 3;
  function finish() {
    clearTimeout(timer);
    running = false;
    index = finalIndex();
    draw(goal, true);
  }
  function tick() {
    index++;
    if (index === finalIndex()) return finish();
    draw('loading', true);
    timer = setTimeout(tick, 370);
  }
  function replay() {
    clearTimeout(timer);
    goal = result.value;
    index = 0;
    running = true;
    draw('loading', false);
    if (!enabled()) finish();
    else timer = setTimeout(tick, 210);
  }
  function preference() {
    if (enabled()) return;
    if (running) finish();
    else draw(status.dataset.stage, false);
  }
  const observer = new MutationObserver(preference);
  observer.observe(document.documentElement, { attributes:true, attributeFilter:['data-motion'] });
  reduce.addEventListener('change', preference);
  button.addEventListener('click', replay);
  draw('success', false);
  return () => {
    clearTimeout(timer);
    observer.disconnect();
    reduce.removeEventListener('change', preference);
    count.destroy();
    series.destroy();
    progress.destroy();
  };
}
