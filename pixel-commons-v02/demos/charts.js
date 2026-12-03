import { chart } from '../lib/charts.js';
import { example } from '../lib/docs-example.js';
import { specimen } from './specimens.js';

const labels = ['월', '화', '수', '목', '금', '토', '일'];
const starter = [
  [88000, 66000, -43000, 0, 78000, null, 96000],
  [116000, -25000, 64500, null, -17000, 99000, 163000],
  Array(7).fill(null)
];
const periods = ['11.16–11.22', '11.23–11.29', '기록 없는 주'];
function demoOptions(type, rows, period) {
  const week = rows[period],
    parts = week.filter((v) => v !== null),
    zero = parts.length === 0;
  const total = parts.reduce((a, b) => a + b, 0);
  const deposits = parts.reduce((a, b) => a + Math.max(b, 0), 0),
    costs = parts.reduce((a, b) => a + Math.max(-b, 0), 0);
  const base = { type, values: week, labels, unit: '원' };
  if (type === 'counter' || type === 'digits')
    return {
      type,
      values: [zero ? null : total],
      unit: '원',
      title: type === 'counter' ? '주간 순유입' : '같은 값 · 자리 전환'
    };
  if (type === 'donut')
    return {
      type,
      title: '거래액 구성',
      values: zero ? [null, null] : [deposits, costs],
      unit: '원',
      labels: ['유입', '유출']
    };
  if (type === 'progress')
    return { type, title: '순유입 목표', values: [zero ? null : total], max: 400000, unit: '원' };
  if (type === 'heatmap')
    return {
      type,
      title: '두 주의 흐름',
      values: rows.slice(0, 2).flat(),
      labels: rows.slice(0, 2).flatMap((_, i) => labels.map((day) => periods[i] + ' ' + day)),
      columns: 7,
      unit: '원'
    };
  if (type === 'timeline') {
    return {
      type,
      title: '정산 상태',
      values: [
        { label: '원장 도착', status: zero ? 'pending' : 'done' },
        {
          label: '거래 검토',
          status: zero ? 'pending' : costs > 50000 ? 'active' : 'done',
          detail: parts.length + '일의 기록'
        },
        { label: '월간 목표', status: zero ? 'pending' : total >= 400000 ? 'done' : 'pending' }
      ]
    };
  }
  const titles = {
    bar: '요일별 순유입',
    line: '선으로 읽기',
    area: '0선을 기준으로 채우기',
    sparkline: '일곱 날의 추세'
  };
  return { ...base, title: titles[type] };
}
function code(o) {
  return (
    "import '@pixel-commons/ui/style.css';\nimport { chart } from '@pixel-commons/ui/charts';\n\n" +
    "const host = document.createElement('div');\ndocument.body.append(host);\n" +
    'const graphic = chart(host, ' +
    JSON.stringify(o, null, 2) +
    ');\n' +
    '// 같은 인스턴스에서 표시 옵션을 변경합니다.\ngraphic.update({ motion: false });\n// 화면을 제거할 때\n// graphic.destroy();'
  );
}
export function render(host) {
  const page = specimen(host);
  const weeks = starter.map((w) => w.slice());
  page.innerHTML = `
    <section><h2>주간 현금 흐름</h2>
      <p>같은 원장으로 숫자와 차트를 비교합니다. 기간을 바꾸거나 하루의 순유입을 수정해 보세요.</p>
      <div class="spec-fields">
        <label>기록 기간<select class="pc-select" name="chart-week"></select></label>
        <label>표현 강도<select class="pc-select" name="chart-pixel"><option value="">문서 설정</option><option value="quiet">Quiet</option><option value="expressive">Expressive</option></select></label>
        <label>전환<select class="pc-select" name="chart-motion"><option value="on">움직임 켜기</option><option value="off">즉시 표시</option></select></label>
      </div>
      <p class="spec-note" data-reduce hidden>시스템 동작 줄이기가 적용되어 값이 즉시 표시됩니다.</p>
      <div data-stage></div>
      <details class="pc-panel" style="margin-block:var(--pc-space-4);padding:var(--pc-space-3)"><summary>원자료 편집</summary><form class="spec-fields">
        <label>요일<select class="pc-select" name="chart-day"></select></label>
        <label>순유입(원)<input class="pc-input" name="chart-amount" type="number" step="0.1" min="-99999999" max="99999999" placeholder="미수집"></label>
        <button class="pc-button" type="submit">적용</button></form><p class="spec-note" role="status" data-feedback></p></details>
    </section>`;
  const q = (s) => page.querySelector(s);
  const week = q('[name=chart-week]'),
    day = q('[name=chart-day]'),
    amount = q('[name=chart-amount]');
  function add(select, values) {
    values.forEach((v, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = v;
      select.append(opt);
    });
  }
  add(week, periods);
  week.value = 1;
  add(day, labels);
  const panels = new Map();
  function grid(node, min) {
    Object.assign(node.style, {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%, ' + min + 'px),1fr))',
      gap: 'var(--pc-space-3,12px)',
      alignItems: 'start'
    });
  }
  function mount(parent, type) {
    const article = document.createElement('article');
    article.className = 'pc-panel';
    Object.assign(article.style, { minWidth: '0', padding: 'var(--pc-space-4,16px)' });
    const target = document.createElement('div');
    article.append(target);
    parent.append(article);
    const opts = demoOptions(type, weeks, 1);
    panels.set(type, chart(target, opts));
    example(article, type + ' 코드', code(opts));
  }
  const stage = q('[data-stage]');
  grid(stage, 265);
  mount(stage, 'counter');
  mount(stage, 'digits');
  for (const [heading, types, min] of [
    ['크기와 추세', ['bar', 'line', 'area', 'sparkline'], 410],
    ['구성과 분포', ['donut', 'heatmap'], 270],
    ['진행과 상태', ['progress', 'timeline'], 270]
  ]) {
    const section = document.createElement('section'),
      title = document.createElement('h2'),
      samples = document.createElement('div');
    title.textContent = heading;
    section.append(title, samples);
    page.append(section);
    grid(samples, min);
    types.forEach((type) => mount(samples, type));
  }
  function editor() {
    amount.value = weeks[Number(week.value)][Number(day.value)] ?? '';
    q('[data-feedback]').textContent = '';
  }
  function update() {
    const pixel = q('[name=chart-pixel]').value || null;
    const motion = q('[name=chart-motion]').value === 'on';
    for (const [type, handle] of panels)
      handle.update({ ...demoOptions(type, weeks, Number(week.value)), pixel, motion });
  }
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  const showPref = () => {
    q('[data-reduce]').hidden = !pref.matches;
  };
  pref.addEventListener('change', showPref);
  showPref();
  editor();
  week.addEventListener('change', () => {
    editor();
    update();
  });
  day.addEventListener('change', editor);
  q('[name=chart-pixel]').addEventListener('change', update);
  q('[name=chart-motion]').addEventListener('change', update);
  q('form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!ev.currentTarget.reportValidity()) return;
    weeks[Number(week.value)][Number(day.value)] = amount.value === '' ? null : amount.valueAsNumber;
    update();
    q('[data-feedback]').textContent =
      periods[week.value] + ' ' + labels[day.value] + '요일 기록을 적용했습니다.';
  });
  return () => {
    pref.removeEventListener('change', showPref);
    for (const h of panels.values()) h.destroy();
  };
}
