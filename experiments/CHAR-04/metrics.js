// A missing interval stays null throughout aggregation, plotting and editing.
const weekLabels = ['11.16–11.22', '11.23–11.29', '11.30–12.06'];
const days = ['월', '화', '수', '목', '금', '토', '일'];
const slots = ['오전', '오후', '저녁'];
const nf = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 3 });
const oneDecimal = (n) => Math.round((n + Number.EPSILON) * 10) / 10;
const multiply = (week, n) => week.map((row) => row.map((v) => (v === null ? null : v * n)));
const blankWeek = () => days.map(() => [null, null, null]);
const sample = {
  finance: {
    name: '자산 관리',
    title: '주간 입금액',
    daily: '일별 입금액',
    unit: '원',
    threshold: 800000,
    weeks: [
      multiply(
        [
          [36, 17, 15],
          [49, 26, 18],
          [12, 0, 15],
          [58, 30, 13],
          [42, 53, 30],
          [18, 22, 7],
          [71, 28, 31]
        ],
        1000
      ),
      multiply(
        [
          [42, 28, 35],
          [36, 24, 21],
          [65, 42, 48],
          [0, 0, 0],
          [89, 37, 51],
          [58, 43, 39],
          [76, 32, 64]
        ],
        1000
      ),
      blankWeek()
    ]
  },
  monitoring: {
    name: '운영 모니터링',
    title: '평균 CPU 사용률',
    daily: '일별 CPU 사용률',
    unit: '%',
    weeks: [
      [
        [70, 81, 66],
        [79, 85, 73],
        [73, 87, 71],
        [74, 88, 82],
        [70, 79, 72],
        [62, 73, 59],
        [71, 81, 65]
      ],
      [
        [35, 64, 47],
        [52, 78, 44],
        [null, null, null],
        [42, 68, 53],
        [59, 83, 61],
        [33, 47, 38],
        [41, 56, 39]
      ],
      blankWeek()
    ]
  },
  content: {
    name: '콘텐츠 탐색',
    title: '주간 열람 수',
    daily: '일별 열람 수',
    unit: '회',
    threshold: 3400,
    weeks: [
      [
        [72, 166, 102],
        [98, 180, 119],
        [143, 226, 102],
        [62, 140, 96],
        [172, 185, 100],
        [121, 152, 91],
        [78, 181, 138]
      ],
      [
        [151, 187, 130],
        [192, 209, 141],
        [215, 244, 207],
        [null, null, null],
        [113, 132, 85],
        [204, 267, 143],
        [189, 251, 183]
      ],
      blankWeek()
    ]
  }
};
const mounts = new WeakMap();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const modes = { bar: '막대', line: '선', area: '영역' };
const svgNS = 'http://www.w3.org/2000/svg';

function buildModel(domain, rows) {
  const meta = sample[domain];
  const readings = rows.flat().filter((n) => n !== null);
  const sum = readings.reduce((a, b) => a + b, 0);
  const average = domain === 'monitoring';
  const aggregate = (values) =>
    average ? values.reduce((a, b) => a + b, 0) / values.length : values.reduce((a, b) => a + b, 0);
  const series = rows.map((row) => {
    const values = row.filter((n) => n !== null);
    return values.length ? aggregate(values) : null;
  });
  const headline = readings.length ? (average ? oneDecimal(sum / readings.length) : sum) : null;
  const progress = average ? readings.length / (days.length * slots.length) : sum / meta.threshold;
  let status = ['empty', '자료 없음'];
  if (readings.length) {
    if (average)
      status =
        headline >= 85
          ? ['high', '사용률 높음']
          : headline >= 70
            ? ['watch', '사용률 주의']
            : ['steady', '정상 범위'];
    else status = progress >= 1 ? ['done', '목표 달성'] : ['steady', '집계 중'];
  }
  return { series, headline, progress, status, measured: readings.length };
}

function formatValue(n, domain) {
  if (n === null) return '—';
  return nf.format(domain === 'monitoring' ? oneDecimal(n) : n);
}
function axisMax(peak, domain) {
  if (domain === 'monitoring') return 100;
  if (peak <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  const step = [1, 2, 2.5, 4, 5, 8, 10].find((v) => v * magnitude >= peak);
  return Math.ceil(step * magnitude);
}
function svgNode(tag, cls, parent) {
  const node = document.createElementNS(svgNS, tag);
  if (cls) node.setAttribute('class', cls);
  parent.append(node);
  return node;
}
function attrs(el, props) {
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
}

function makePlot(svg) {
  const grid = Array.from({ length: 3 }, () => [
    svgNode('line', 'dm-axis-line', svg),
    svgNode('text', 'dm-axis-text', svg)
  ]);
  const area = svgNode('path', 'dm-area', svg);
  const bars = days.map(() => svgNode('rect', 'dm-bar', svg));
  const ticks = svgNode('path', 'dm-bar-ticks', svg);
  const line = svgNode('path', 'dm-line', svg);
  line.setAttribute('pathLength', '1');
  const points = days.map(() => svgNode('rect', 'dm-point', svg));
  const numbers = days.map(() => svgNode('text', 'dm-data-label', svg));
  const dayLabels = days.map((day) => {
    const node = svgNode('text', 'dm-day', svg);
    node.textContent = day;
    return node;
  });
  return ({ values, visible, max, divisor, mode, width, domain }) => {
    const height = 202,
      yBase = height - 28,
      yTop = 25;
    const axisLabel = (n) => nf.format(oneDecimal(n / divisor));
    const digits = axisLabel(max).length;
    const left = Math.max(26, digits * 7 + 8);
    const step = (width - left - 5) / days.length;
    const halfBar = Math.max(1, Math.min(24, Math.round(step * 0.29)));
    attrs(svg, { viewBox: '0 0 ' + width + ' ' + height });
    grid.forEach(([rule, label], i) => {
      const y = Math.round(yBase - ((yBase - yTop) * i) / 2) + 0.5;
      attrs(rule, { x1: left, y1: y, x2: width - 2, y2: y });
      attrs(label, { x: left - 6, y: y + 4, 'text-anchor': 'end' });
      label.textContent = axisLabel((max * i) / 2);
    });
    const segments = [];
    let segment = [];
    let notches = '';
    values.forEach((v, i) => {
      const x = Math.round(left + (i + 0.5) * step);
      const y = Math.round(yBase - (v / max) * (yBase - yTop));
      const shown = visible[i];
      attrs(bars[i], {
        x: x - halfBar,
        y,
        width: halfBar * 2,
        height: Math.max(0, yBase - y),
        visibility: shown && mode === 'bar' ? 'visible' : 'hidden'
      });
      attrs(points[i], {
        x: x - 3,
        y: y - 3,
        width: 6,
        height: 6,
        visibility: shown && (mode !== 'bar' || v === 0) ? 'visible' : 'hidden'
      });
      if (shown) {
        segment.push([x, y]);
        if (mode === 'bar')
          for (let n = 1; n < 8 && (max * n) / 8 < v; n++) {
            const yy = Math.round(yBase - ((yBase - yTop) * n) / 8) + 0.5;
            notches += 'M' + (x + halfBar - 5) + ' ' + yy + 'h5';
          }
      } else if (segment.length) {
        segments.push(segment);
        segment = [];
      }
      attrs(numbers[i], { x, y: y - 9, 'text-anchor': 'middle' });
      const val = domain === 'monitoring' ? nf.format(oneDecimal(v)) : nf.format(Math.round(v) / divisor);
      numbers[i].textContent = shown && val.length * 6.5 < step ? val : '';
      attrs(dayLabels[i], { x, y: height - 6, 'text-anchor': 'middle' });
    });
    if (segment.length) segments.push(segment);
    const path = (s) => s.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
    const outline = segments.map(path).join(' ');
    const fill = segments
      .filter((s) => s.length > 1)
      .map((s) => path(s) + 'L' + s.at(-1)[0] + ' ' + yBase + 'H' + s[0][0] + 'Z')
      .join(' ');
    attrs(line, { d: mode === 'bar' ? '' : outline });
    attrs(area, { d: mode === 'area' ? fill : '' });
    attrs(ticks, { d: notches });
  };
}

// Index a glyph by its decimal power so fractions and thousands separators never
// shift an unchanged digit into the neighbouring reel during an interruption.
function placeKeys(text) {
  const mark = text.indexOf('.');
  const integerEnd = mark < 0 ? text.length : mark;
  let power = text.slice(0, integerEnd).replaceAll(',', '').length - 1;
  return [...text].map((char) => {
    if (char === ',') return null;
    if (char === '.') {
      power = -1;
      return null;
    }
    return power--;
  });
}
function buildCounter(host) {
  let settled = '';
  let reels = [];
  function currentText() {
    return reels
      .map(({ node, old, next, animation }) => {
        const fraction = animation?.effect.getComputedTiming().progress;
        return node.isConnected && typeof fraction === 'number' && fraction < 0.5 ? old : next;
      })
      .join('');
  }
  return (value, play) => {
    const next = value;
    if (next === settled && play) return;
    const previous = currentText() || settled;
    for (const r of reels) r.animation?.cancel();
    reels = [];
    settled = next;
    const fragment = document.createDocumentFragment();
    const beforeKeys = placeKeys(previous),
      nextKeys = placeKeys(next);
    const glyphAt = new Map([...previous].map((glyph, i) => [beforeKeys[i], glyph]));
    const up = Number(next.replaceAll(',', '')) >= Number(previous.replaceAll(',', ''));
    [...next].forEach((char, i) => {
      const cell = document.createElement('span');
      cell.className = 'dm-place';
      const strip = document.createElement('span');
      strip.className = 'dm-reel';
      const before = glyphAt.get(nextKeys[i]) || ' ';
      const animate = play && before !== char && /\d/.test(char);
      if (!animate) strip.textContent = char;
      else
        for (const glyph of up ? [before, char] : [char, before]) {
          const item = document.createElement('span');
          item.textContent = glyph.trim() || '\u00a0';
          strip.append(item);
        }
      cell.append(strip);
      fragment.append(cell);
      const animation = animate
        ? strip.animate(
            [
              { transform: up ? 'translateY(0)' : 'translateY(-50%)' },
              { transform: up ? 'translateY(-50%)' : 'translateY(0)' }
            ],
            { duration: 400 + (next.length - i) * 9, easing: 'cubic-bezier(.2,.65,.25,1)', fill: 'forwards' }
          )
        : null;
      if (animation)
        animation.onfinish = () => {
          if (!strip.isConnected) return;
          strip.textContent = char;
          animation.cancel();
        };
      reels.push({ node: strip, old: before, next: char, animation });
    });
    host.replaceChildren(fragment);
  };
}

const panelHTML = `
  <header class="dm-head"><div><span class="dm-period-heading"></span><h2 class="dm-title"></h2></div>
    <label class="dm-period-label"><span>기록 기간</span><select name="period"></select></label></header>
  <div class="dm-instrument">
    <div class="dm-readout"><div class="dm-status"><b class="dm-status-window" aria-hidden="true"><i></i></b><span></span></div>
      <div class="dm-count-line" aria-hidden="true"><strong class="dm-counter"></strong><b class="dm-unit"></b></div>
      <p class="dm-coverage"></p>
      <div class="dm-goal"><div><span class="dm-goal-title"></span><strong class="dm-percent"></strong></div><div class="dm-meter" role="meter" aria-label="진행률" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>
    </div>
    <div class="dm-trace"><div class="dm-plot-head"><div><h3></h3><small class="dm-scale"></small></div>
      <div class="dm-modes" role="group" aria-label="그래프 종류"></div></div>
      <div class="dm-chart-wrap"><svg class="dm-chart" aria-hidden="true"></svg><p class="dm-no-data" hidden>이 기간에 관측된 값이 없습니다.</p></div>
    </div>
  </div>
  <div class="dm-frequency"><div class="dm-heat-head"><h3>시간대별 분포</h3><span class="dm-heat-key"></span></div>
    <div class="dm-ledger-scroll"><table class="dm-ledger"><caption class="dm-sr">요일·시간대별 실제 관측값. 대시는 미수집입니다.</caption><thead></thead><tbody></tbody></table></div></div>
  <details class="dm-editor"><summary>원자료 편집</summary>
    <form><label>요일<select name="day"></select></label><div class="dm-inputs"></div><button type="submit">적용</button></form>
    <small class="dm-edit-note"></small><p class="dm-feedback" role="status"></p></details>
  <p class="dm-exact dm-sr" role="status" aria-atomic="true"></p>`;
function option(select, label, value) {
  const opt = document.createElement('option');
  opt.textContent = label;
  opt.value = value;
  select.append(opt);
}

// The mount keeps independent mock records per host. All setters cancel/rebase in-flight motion.
export function mountDataPanel(
  root,
  { domain = 'finance', compact = false, motion = true, period = 1 } = {}
) {
  if (!root || !Object.hasOwn(sample, domain)) throw new TypeError('Unknown domain or missing panel host');
  if (mounts.has(root)) return mounts.get(root);
  const records = structuredClone(sample);
  const panel = document.createElement('section');
  panel.className = 'dm-panel';
  panel.dataset.compact = String(compact);
  panel.setAttribute('aria-label', '기간별 데이터');
  panel.innerHTML = panelHTML;
  root.replaceChildren(panel);
  const $ = (s) => panel.querySelector(s);
  const picker = $('[name=period]'),
    day = $('[name=day]');
  weekLabels.forEach((v, i) => option(picker, v, i));
  days.forEach((v, i) => option(day, v + '요일', i));
  const chart = $('.dm-chart'),
    paint = makePlot(chart),
    writeCounter = buildCounter($('.dm-counter'));
  let frame = 0,
    mode = 'bar',
    visible = [],
    values = [],
    max = 1,
    divisor = 1,
    ratio = 0,
    width = Math.max(1, chart.getBoundingClientRect().width);
  let index = Number.isInteger(period) && period >= 0 && period < weekLabels.length ? period : 1;
  picker.value = index;
  for (const [id, label] of Object.entries(modes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.chart = id;
    button.textContent = label;
    $('.dm-modes').append(button);
    button.addEventListener('click', () => setChart(id));
  }
  const headings = $('thead').insertRow();
  for (const title of ['시간대', ...days]) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = title;
    headings.append(th);
  }
  const cells = slots.map((name) => {
    const row = $('tbody').insertRow();
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = name;
    row.append(th);
    return days.map(() => row.insertCell());
  });
  const inputs = slots.map((name, i) => {
    const label = document.createElement('label');
    label.textContent = name;
    const input = document.createElement('input');
    input.name = 'slot-' + i;
    input.type = 'number';
    input.min = 0;
    input.placeholder = '미수집';
    label.append(input);
    $('.dm-inputs').append(label);
    return input;
  });
  const prefersMotion = () => motion && !reduced.matches;
  function setChart(id) {
    if (!Object.hasOwn(modes, id)) throw new RangeError('Unknown chart mode');
    const previous = mode;
    mode = id;
    const line = $('.dm-line'),
      area = $('.dm-area');
    for (const node of [line, area]) node.getAnimations().forEach((animation) => animation.cancel());
    if (previous !== id && prefersMotion() && visible.some(Boolean)) {
      if (id !== 'bar')
        line.animate(
          [
            { strokeDasharray: '1', strokeDashoffset: '1' },
            { strokeDasharray: '1', strokeDashoffset: '0' }
          ],
          { duration: 290, easing: 'ease-out' }
        );
      if (id === 'area')
        area.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    }
    panel
      .querySelectorAll('[data-chart]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.chart === mode)));
    draw();
  }
  function draw() {
    paint({ values, visible, max, divisor, mode, width, domain });
    $('.dm-meter i').style.width = Math.min(100, Math.max(0, ratio * 100)) + '%';
  }
  function fillInputs() {
    const monitoring = domain === 'monitoring';
    const row = records[domain].weeks[index][Number(day.value)];
    inputs.forEach((input, i) => {
      input.value = row[i] ?? '';
      input.max = monitoring ? '100' : '9999999';
      input.step = monitoring ? '0.1' : '1';
      input.inputMode = monitoring ? 'decimal' : 'numeric';
    });
    $('.dm-edit-note').textContent = '단위 ' + sample[domain].unit + ' · 빈칸은 미수집으로 저장합니다.';
  }
  function refresh(allowMotion) {
    cancelAnimationFrame(frame);
    const meta = sample[domain],
      rows = records[domain].weeks[index],
      data = buildModel(domain, rows);
    const target = data.series.map((n) => n ?? 0),
      to = axisMax(Math.max(...target), domain);
    const play = allowMotion && prefersMotion();
    const has = data.measured > 0;
    const axisUnit = domain === 'finance' && to >= 10000 ? '천 원' : meta.unit;
    divisor = axisUnit === '천 원' ? 1000 : 1;
    visible = data.series.map((n) => n !== null);
    panel.dataset.domain = domain;
    panel.dataset.motion = prefersMotion() ? 'on' : 'off';
    const title = meta.title,
      amount = formatValue(data.headline, domain);
    panel.dataset.longCounter = String(amount.length >= 10);
    $('.dm-count-line').style.setProperty('--dm-width-factor', String(Math.max(1, amount.length * 0.69)));
    $('.dm-title').textContent = title;
    $('.dm-period-heading').textContent = meta.name;
    $('.dm-unit').textContent = meta.unit;
    const coverage = $('.dm-coverage');
    const coverageLabel = '관측 ' + data.measured + ' / 21구간';
    coverage.textContent = play && has ? '현재 ' + amount + meta.unit : coverageLabel;
    const stateWindow = $('.dm-status-window');
    stateWindow.getAnimations().forEach((animation) => animation.cancel());
    if (play && $('.dm-status').dataset.status !== data.status[0]) {
      stateWindow.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
        duration: 240,
        easing: 'steps(4,end)'
      });
    }
    if (!play)
      for (const node of [$('.dm-line'), $('.dm-area')])
        node.getAnimations().forEach((animation) => animation.cancel());
    $('.dm-status').dataset.status = data.status[0];
    $('.dm-status span').textContent = data.status[1];
    $('.dm-plot-head h3').textContent = meta.daily;
    $('.dm-scale').textContent =
      (domain === 'monitoring' ? '0–100% 기준' : '선택 기간 기준') + ' · ' + axisUnit;
    $('.dm-no-data').hidden = has;
    $('.dm-goal-title').textContent =
      domain === 'monitoring' ? '구간 수집률' : '목표 ' + nf.format(meta.threshold) + meta.unit;
    $('.dm-percent').textContent =
      has || domain === 'monitoring' ? nf.format(oneDecimal(data.progress * 100)) + '%' : '—';
    const meter = $('.dm-meter');
    meter.setAttribute('aria-valuenow', String(Math.min(100, oneDecimal(data.progress * 100))));
    meter.setAttribute(
      'aria-valuetext',
      has || domain === 'monitoring' ? nf.format(oneDecimal(data.progress * 100)) + '%' : '자료 없음'
    );
    const heatDivisor =
      domain === 'finance' && rows.flat().every((n) => n === null || n % 1000 === 0) ? 1000 : 1;
    const maxCell = Math.max(1, ...rows.flat().filter((n) => n !== null));
    let longest = 1;
    cells.forEach((series, s) =>
      series.forEach((td, i) => {
        const n = rows[i][s];
        const val = n === null ? '—' : nf.format(n / heatDivisor);
        td.textContent = val;
        td.dataset.level = n === null ? 'none' : String(Math.ceil((n / maxCell) * 4));
        td.setAttribute(
          'aria-label',
          days[i] + '요일 ' + slots[s] + ' ' + (n === null ? '미수집' : nf.format(n) + meta.unit)
        );
        longest = Math.max(longest, val.length);
      })
    );
    $('.dm-ledger').style.minWidth = longest > 5 ? (longest * 7 + 12) * 7 + 44 + 'px' : '';
    $('.dm-heat-key').textContent = '전체 최댓값 기준 · ' + (heatDivisor === 1000 ? '천 원' : meta.unit);
    const instant =
      weekLabels[index] +
      ' ' +
      title +
      ' ' +
      (has ? amount + meta.unit : '자료 없음') +
      ' · ' +
      data.status[1];
    $('.dm-exact').textContent = instant;
    writeCounter(amount, play);
    if (!play || !has || !values.length) {
      values = target;
      max = to;
      ratio = data.progress;
      draw();
      coverage.textContent = coverageLabel;
    } else {
      const from = values.slice(),
        initialMax = max,
        initialRatio = ratio,
        start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, Math.max(0, (now - start) / 560)),
          t = 1 - (1 - progress) ** 3;
        values = target.map((v, i) => from[i] + (v - from[i]) * t);
        max = initialMax + (to - initialMax) * t;
        ratio = initialRatio + (data.progress - initialRatio) * t;
        draw();
        if (progress < 1) frame = requestAnimationFrame(tick);
        else coverage.textContent = coverageLabel;
      };
      frame = requestAnimationFrame(tick);
    }
    root.dispatchEvent(
      new CustomEvent('datachange', {
        bubbles: true,
        detail: { domain, period: index, ...data, unit: meta.unit }
      })
    );
  }
  function update(i) {
    if (!Number.isInteger(i) || i < 0 || i >= weekLabels.length) throw new RangeError('Unknown period');
    index = i;
    picker.value = i;
    $('.dm-feedback').textContent = '';
    fillInputs();
    refresh(true);
  }
  function setWeek(i, rows) {
    const monitoring = domain === 'monitoring';
    const validValue = (n) =>
      n === null ||
      (Number.isFinite(n) &&
        n >= 0 &&
        (monitoring ? n <= 100 && Math.round(n * 10) / 10 === n : n <= 9999999 && Number.isInteger(n)));
    if (!Number.isInteger(i) || i < 0 || i >= weekLabels.length) throw new RangeError('Unknown period');
    if (
      !Array.isArray(rows) ||
      rows.length !== days.length ||
      !Array.from(rows).every(
        (row) => Array.isArray(row) && row.length === slots.length && Array.from(row).every(validValue)
      )
    ) {
      throw new RangeError('Provide seven days with three valid readings or null per day.');
    }
    records[domain].weeks[i] = rows.map((row) => row.slice());
    if (i === index) {
      fillInputs();
      refresh(true);
    }
  }
  function setDomain(id) {
    if (!Object.hasOwn(sample, id)) throw new RangeError('Unknown domain');
    if (id === domain) return;
    domain = id;
    $('.dm-feedback').textContent = '';
    fillInputs();
    refresh(false);
  }
  function setMotion(enabled) {
    motion = Boolean(enabled);
    refresh(false);
  }
  picker.addEventListener('change', () => update(Number(picker.value)));
  day.addEventListener('change', () => {
    fillInputs();
    $('.dm-feedback').textContent = '';
  });
  $('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!$('form').reportValidity()) return;
    records[domain].weeks[index][Number(day.value)] = inputs.map((input) =>
      input.value === '' ? null : input.valueAsNumber
    );
    refresh(true);
    $('.dm-feedback').textContent =
      weekLabels[index] + ' ' + days[Number(day.value)] + '요일 기록을 적용했습니다.';
  });
  const resize = new ResizeObserver((entries) => {
    width = Math.max(1, entries[0].contentRect.width);
    draw();
  });
  const motionChange = () => refresh(false);
  resize.observe(chart);
  reduced.addEventListener('change', motionChange);
  fillInputs();
  refresh(false);
  setChart('bar');
  const api = {
    setDomain,
    setMotion,
    update,
    setChart,
    setWeek,
    destroy() {
      cancelAnimationFrame(frame);
      writeCounter('', false);
      resize.disconnect();
      reduced.removeEventListener('change', motionChange);
      panel.remove();
      mounts.delete(root);
    }
  };
  mounts.set(root, api);
  return api;
}
