// Each row is one observation. A null value means no observation, while zero is measured.
const dates = ['월', '화', '수', '목', '금', '토', '일'];
const defaultStatuses = ['완료', '대기', '오류'];
const examples = [
  { label: '11.16 – 11.22', goal: 360, values: [[40, 8, 2], [32, 12, 1], [48, 6, 0], [56, 9, 2], [43, 7, 0], [39, 4, 1], [58, 5, 1]] },
  { label: '11.23 – 11.29', goal: 420, values: [[34, 8, 1], [52, 6, 0], [46, 7, 3], [68, 4, 0], [57, 10, 1], [74, 6, 2], [61, 5, 0]] },
  { label: '11.30 – 12.06', goal: 420, values: Array(7).fill(null) },
];

const number = new Intl.NumberFormat('ko-KR');
const percent = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const svgNS = 'http://www.w3.org/2000/svg';
const mounted = new WeakMap();

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function svgElement(tag, attributes, parent) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  parent.append(element);
  return element;
}

function option(select, label, value) {
  const item = el('option', null, label);
  item.value = value;
  select.append(item);
}

function field(label, input) {
  const wrapper = el('label', 'pm-field');
  wrapper.append(el('span', null, label), input);
  return wrapper;
}

function countInput(name, min) {
  const input = el('input');
  Object.assign(input, { name, type: 'number', min: String(min), max: '99999', step: '1', required: true, inputMode: 'numeric' });
  return input;
}

function scaleCeiling(peak) {
  if (peak <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(peak / 4));
  const step = [1, 2, 2.5, 5, 10].find(value => value * magnitude * 4 >= peak);
  return Math.max(4, Math.ceil(step * magnitude) * 4);
}

function createPlot(svg, labels) {
  const grids = Array.from({ length: 3 }, () => ({
    line: svgElement('line', { class: 'pm-grid' }, svg),
    tick: svgElement('text', { class: 'pm-axis', 'text-anchor': 'end' }, svg),
  }));
  const columns = labels.map(() => svgElement('rect', { class: 'pm-column' }, svg));
  const notches = svgElement('path', { class: 'pm-notches' }, svg);
  const line = svgElement('path', { class: 'pm-line' }, svg);
  const points = labels.map(() => svgElement('rect', { class: 'pm-point', width: 6, height: 6 }, svg));
  const values = labels.map(() => svgElement('text', { class: 'pm-value', 'text-anchor': 'middle' }, svg));
  const days = labels.map(label => {
    const day = svgElement('text', { class: 'pm-axis', 'text-anchor': 'middle' }, svg);
    day.textContent = label;
    return day;
  });
  return (data, present, max, width, mode) => {
    const height = 168;
    const left = Math.max(30, number.format(Math.round(max)).length * 7 + 8);
    const columnWidth = (width - left - 4) / labels.length;
    const barWidth = Math.max(2, Math.min(40, Math.floor(columnWidth * 0.59)));
    const floor = height - 26;
    const top = 23;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    for (let i = 0; i < grids.length; i++) {
      const y = Math.round(floor - (floor - top) * i / 2);
      const { line, tick } = grids[i];
      line.setAttribute('x1', left);
      line.setAttribute('x2', width - 2);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      tick.setAttribute('x', left - 7);
      tick.setAttribute('y', y + 3);
      tick.textContent = number.format(Math.round(max * i / 2));
    }
    let path = '';
    let notchPath = '';
    const notchStep = Math.max(1, Math.round(max / 8));
    for (let i = 0; i < labels.length; i++) {
      const x = Math.round(left + (i + 0.5) * columnWidth);
      const y = Math.round(floor - data[i] / max * (floor - top));
      const visible = present[i];
      columns[i].setAttribute('visibility', visible && mode === 'bar' ? 'visible' : 'hidden');
      columns[i].setAttribute('x', x - barWidth / 2);
      columns[i].setAttribute('width', barWidth);
      columns[i].setAttribute('y', y);
      columns[i].setAttribute('height', Math.max(0, floor - y));
      points[i].setAttribute('visibility', visible && mode === 'line' ? 'visible' : 'hidden');
      points[i].setAttribute('x', x - 3);
      points[i].setAttribute('y', y - 3);
      if (visible && mode === 'bar') {
        const right = x + barWidth / 2;
        for (let tick = notchStep; tick < data[i]; tick += notchStep) {
          const level = Math.round(floor - tick / max * (floor - top)) + 0.5;
          notchPath += ' M' + (right - Math.min(6, Math.floor(barWidth / 4))) + ' ' + level + ' H' + right;
        }
      }
      if (visible) path += (i && present[i - 1] ? ' L' : ' M') + x + ' ' + y;
      values[i].setAttribute('x', x);
      values[i].setAttribute('y', y - 9);
      const value = number.format(Math.round(data[i]));
      values[i].textContent = visible && value.length * 7 < columnWidth ? value : '';
      days[i].setAttribute('x', x);
      days[i].setAttribute('y', height - 5);
    }
    line.setAttribute('d', mode === 'line' ? path : '');
    notches.setAttribute('d', notchPath);
  };
}

/**
 * Mount a self-contained count report. Periods contain a label, a positive goal and
 * one row per day label. Each measured row contains three non-negative integer counts.
 * Series zero drives the chart, counter and goal. The table exposes all three series.
 */
export function mountMetrics(root, {
  periods = examples, labels = dates, statuses = defaultStatuses, unit = '건', initialPeriod = 1,
} = {}) {
  if (mounted.has(root)) return mounted.get(root);
  const records = structuredClone(periods);
  const validCount = value => Number.isSafeInteger(value) && value >= 0 && value <= 99999;
  if (labels.length === 0 || statuses.length !== 3 || !records.length || records.some(period =>
    !validCount(period.goal) || period.goal === 0 || period.values.length !== labels.length ||
    period.values.some(row => row !== null && (!Array.isArray(row) || row.length !== 3 || !row.every(validCount))))) {
    throw new RangeError('Counts and goals must be integer observations between 0 and 99999; the goal must be positive.');
  }

  let selected = Math.min(Math.max(0, initialPeriod), records.length - 1);
  let mode = 'bar';
  let frame = 0;
  let drawn = labels.map(() => 0);
  let targetRatio = 0;
  const wrapper = el('div', 'pm');
  const header = el('div', 'pm-header');
  const title = el('h2', 'pm-title', root.dataset.metricsTitle || '활동 기록');
  const picker = el('select', 'pm-period');
  picker.name = 'period';
  picker.setAttribute('aria-label', '기록 기간');
  records.forEach((record, index) => option(picker, record.label, index));
  picker.value = String(selected);
  header.append(title, picker);

  const surface = el('div', 'pm-surface');
  const summary = el('div', 'pm-readout');
  summary.append(el('div', 'pm-caption', '주간 ' + statuses[0]));
  const totalLine = el('div', 'pm-total-line');
  const counter = el('strong', 'pm-total');
  counter.dataset.total = '';
  totalLine.append(counter, el('span', 'pm-unit', unit));
  summary.append(totalLine);
  const goalLine = el('div', 'pm-goal-line');
  const goalLabel = el('span');
  const goalPct = el('strong', 'pm-pct');
  goalLine.append(goalLabel, goalPct);
  const gauge = el('div', 'pm-gauge');
  gauge.setAttribute('role', 'meter');
  gauge.setAttribute('aria-label', '목표 달성률');
  gauge.setAttribute('aria-valuemin', '0');
  gauge.setAttribute('aria-valuemax', '100');
  const fill = el('div', 'pm-fill');
  gauge.append(fill);
  const goal = el('div', 'pm-goal');
  goal.append(goalLine, gauge);
  summary.append(goal);

  const plot = el('div', 'pm-plot');
  const plotHead = el('div', 'pm-subhead');
  const plotCaption = el('div', 'pm-plot-caption');
  const scaleNote = el('small', 'pm-scale-note');
  plotCaption.append(el('h3', 'pm-caption', '일별 ' + statuses[0]), scaleNote);
  plotHead.append(plotCaption);
  const switcher = el('div', 'pm-switch');
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', '그래프 표시 방식');
  const modeButtons = ['막대', '선'].map((label, i) => {
    const button = el('button', null, label);
    button.type = 'button';
    button.dataset.plot = ['bar', 'line'][i];
    button.setAttribute('aria-pressed', String(i === 0));
    button.addEventListener('click', () => {
      mode = button.dataset.plot;
      for (const item of modeButtons) item.setAttribute('aria-pressed', String(item === button));
      draw();
    });
    switcher.append(button);
    return button;
  });
  plotHead.append(switcher);
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'pm-chart');
  svg.setAttribute('aria-hidden', 'true'); // All observations and missing values are also in the table.
  const paint = createPlot(svg, labels);
  const empty = el('p', 'pm-empty', '아직 기록이 없습니다.');
  const plotArea = el('div', 'pm-plot-area');
  plotArea.append(svg, empty);
  plot.append(plotHead, plotArea);
  surface.append(summary, plot);

  const heat = el('div', 'pm-heat');
  const heatHead = el('div', 'pm-subhead');
  heatHead.append(el('h3', 'pm-caption', '상태 분포'), el('span', 'pm-heat-key', '행별 최댓값 기준'));
  const table = el('table', 'pm-table');
  table.append(el('caption', 'pm-sr', '요일별 상태와 건수. 기록이 없는 날은 대시로 표시합니다.'));
  const tableHead = table.createTHead().insertRow();
  for (const name of ['상태', ...labels]) {
    const th = el('th', null, name);
    th.scope = 'col';
    tableHead.append(th);
  }
  const tbody = table.createTBody();
  const cells = statuses.map((name, series) => {
    const row = tbody.insertRow();
    row.dataset.series = String(series);
    const label = el('th', null, name);
    label.scope = 'row';
    row.append(label);
    return labels.map(() => {
      const cell = row.insertCell();
      const figure = el('span');
      cell.append(figure);
      return figure;
    });
  });
  heat.append(heatHead, table);

  const editor = el('details', 'pm-editor');
  editor.append(el('summary', null, '데이터 편집'));
  const form = el('form', 'pm-form');
  const day = el('select');
  day.name = 'day';
  labels.forEach((label, i) => option(day, label, i));
  const inputs = statuses.map((_, i) => countInput('series-' + i, 0));
  const goalInput = countInput('goal', 1);
  const submit = el('button', 'pm-apply', '적용');
  submit.type = 'submit';
  form.append(field('요일', day), ...inputs.map((input, i) => field(statuses[i] + ' (' + unit + ')', input)), field('주간 목표 (' + unit + ')', goalInput), submit);
  const announcement = el('p', 'pm-feedback');
  announcement.setAttribute('role', 'status');
  editor.append(form, announcement);
  wrapper.append(header, surface, heat, editor);
  root.replaceChildren(wrapper);

  let chartWidth = Math.max(1, svg.getBoundingClientRect().width);
  let ceiling = 4;
  let present = [];
  let ratio = 0;
  function fillEditor() {
    const record = records[selected];
    const row = record.values[Number(day.value)];
    inputs.forEach((input, i) => { input.value = row ? String(row[i]) : ''; });
    goalInput.value = String(record.goal);
  }

  function draw() {
    paint(drawn, present, ceiling, chartWidth, mode);
    const showTicks = mode === 'bar' && present.some(Boolean);
    const tickLabel = '작은 눈금 ' + number.format(Math.max(1, Math.round(ceiling / 8))) + unit;
    scaleNote.textContent = showTicks ? '선택 기간 기준 · ' + tickLabel : '선택 기간 기준';
    const total = drawn.reduce((sum, n) => sum + n, 0);
    counter.textContent = present.some(Boolean) ? number.format(Math.round(total)) : '—';
    goalPct.textContent = present.some(Boolean) ? percent.format(ratio) + '%' : '—';
    fill.style.width = Math.min(100, Math.max(0, ratio)) + '%';
  }

  function update(animate) {
    cancelAnimationFrame(frame);
    const record = records[selected];
    present = record.values.map(row => row !== null);
    const target = record.values.map(row => row?.[0] ?? 0);
    const nextCeiling = scaleCeiling(Math.max(0, ...target));
    const total = target.reduce((sum, n) => sum + n, 0);
    const hasRows = present.some(Boolean);
    targetRatio = total / record.goal * 100;
    goalLabel.textContent = '목표 ' + number.format(record.goal) + unit;
    gauge.setAttribute('aria-valuenow', String(Math.min(100, targetRatio)));
    gauge.setAttribute('aria-valuetext', hasRows ? number.format(total) + unit + ', ' + percent.format(targetRatio) + '% 달성' : '기록 없음');
    empty.hidden = hasRows;
    for (let series = 0; series < statuses.length; series++) {
      const max = Math.max(1, ...record.values.map(row => row?.[series] ?? 0));
      cells[series].forEach((cell, index) => {
        const n = record.values[index]?.[series];
        cell.textContent = n === undefined ? '—' : number.format(n);
        cell.dataset.tone = n === undefined ? 'none' : String(Math.ceil(n / max * 4));
        const text = n === undefined ? '기록 없음' : number.format(n) + unit;
        cell.parentElement.setAttribute('aria-label', labels[index] + ' ' + statuses[series] + ' ' + text);
      });
    }
    if (!animate || !hasRows || reducedMotion.matches || !wrapper.isConnected) {
      drawn = target;
      ceiling = nextCeiling;
      ratio = targetRatio;
      draw();
      return;
    }
    const before = drawn.slice();
    const beforeCeiling = ceiling;
    const beforeRatio = ratio;
    const start = performance.now();
    function tick(now) {
      const fraction = Math.min(1, Math.max(0, (now - start) / 560));
      const t = 1 - (1 - fraction) ** 3;
      drawn = target.map((v, i) => before[i] + (v - before[i]) * t);
      ceiling = beforeCeiling + (nextCeiling - beforeCeiling) * t;
      ratio = beforeRatio + (targetRatio - beforeRatio) * t;
      draw();
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  picker.addEventListener('change', () => {
    selected = Number(picker.value);
    announcement.textContent = '';
    fillEditor();
    update(true);
  });
  day.addEventListener('change', () => { announcement.textContent = ''; fillEditor(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const record = records[selected];
    record.values[Number(day.value)] = inputs.map(input => input.valueAsNumber);
    record.goal = goalInput.valueAsNumber;
    update(true);
    announcement.textContent = record.label + ' · ' + labels[Number(day.value)] + '요일 기록을 적용했습니다.';
  });
  const resize = new ResizeObserver(entries => {
    chartWidth = Math.max(1, entries[0].contentRect.width);
    draw();
  });
  const motionChanged = () => { if (reducedMotion.matches) update(false); };
  resize.observe(svg);
  reducedMotion.addEventListener('change', motionChanged);
  const api = {
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      reducedMotion.removeEventListener('change', motionChanged);
      wrapper.remove();
      mounted.delete(root);
    },
  };
  mounted.set(root, api);
  fillEditor();
  update(false);
  return api;
}

for (const container of document.querySelectorAll('[data-pixel-metrics]')) mountMetrics(container);
