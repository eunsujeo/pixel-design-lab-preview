const kinds = [
  'counter',
  'digits',
  'bar',
  'line',
  'area',
  'donut',
  'sparkline',
  'heatmap',
  'progress',
  'timeline'
];
const statusNames = { done: '완료', active: '진행 중', pending: '대기', error: '오류' };
const mounted = new WeakMap();
const ns = 'http://www.w3.org/2000/svg';
const isNumber = Number.isFinite;
const amountTypes = new Set(['counter', 'digits', 'progress']);
const cartesian = new Set(['bar', 'line', 'area', 'sparkline']);

function options(raw) {
  const o = { ...raw };
  if (!kinds.includes(o.type) || !Array.isArray(o.values))
    throw new TypeError('Provide a chart type and a values array.');
  if (o.labels != null && (!Array.isArray(o.labels) || o.labels.length !== o.values.length))
    throw new RangeError('labels and values must have the same length.');
  if (o.pixel != null && !['quiet', 'expressive'].includes(o.pixel))
    throw new RangeError('Unknown pixel style.');
  if (!Number.isInteger(o.columns) || o.columns < 1)
    throw new RangeError('columns must be a positive integer.');
  if (o.precision != null && (!Number.isInteger(o.precision) || o.precision < 0 || o.precision > 20))
    throw new RangeError('precision must be between 0 and 20.');
  if (o.format != null && typeof o.format !== 'function') throw new TypeError('format must be a function.');
  if (o.type === 'progress' && (!isNumber(o.max) || o.max <= 0))
    throw new RangeError('Progress max must be positive and finite.');
  if (amountTypes.has(o.type) && o.values.length > 1) throw new RangeError('This chart shows one value.');
  o.values = Array.from(o.values, (v) => {
    if (o.type === 'timeline') {
      if (!v || typeof v.label !== 'string' || !Object.hasOwn(statusNames, v.status))
        throw new TypeError('A timeline entry needs a label and a supported status.');
      return { label: v.label, status: v.status, detail: String(v.detail ?? '') };
    }
    if (v !== null && (!isNumber(v) || (o.type === 'donut' && v < 0)))
      throw new RangeError('Invalid observation for this chart type.');
    return v;
  });
  if (o.labels) o.labels = Array.from(o.labels, String);
  return o;
}

function formatter(o) {
  const number = new Intl.NumberFormat(o.locale, {
    minimumFractionDigits: o.precision ?? 0,
    maximumFractionDigits: o.precision ?? 20
  });
  const compact = new Intl.NumberFormat(o.locale, { notation: 'compact', maximumFractionDigits: 1 });
  const fractional = new Intl.NumberFormat(o.locale, { maximumSignificantDigits: 3 });
  const exact = (v) => {
    if (v == null) return '미수집';
    if (o.format) return String(o.format(v));
    const tiny = o.precision == null && v !== 0 && Math.abs(v) < 1e-20;
    return (tiny ? String(v) : number.format(v)) + o.unit;
  };
  const tick = (v) => {
    if (v === 0) return compact.format(0);
    if (Math.abs(v) < 0.001 || Math.abs(v) >= 1e18) return v.toExponential(1);
    if (Math.abs(v) < 1) return fractional.format(v);
    const parts = compact.formatToParts(v);
    const digits = parts
      .filter((p) => p.type === 'integer' || p.type === 'fraction')
      .map((p) => p.value)
      .join('');
    const zeros = compact.formatToParts(0).find((p) => p.type === 'integer')?.value;
    if (v < 0 && zeros && digits && [...digits].every((c) => c === zeros)) return compact.format(0);
    return parts.map((p) => p.value).join('');
  };
  return { exact, tick };
}
const mix = (a, b, t) => (t === 1 ? b : a * (1 - t) + b * t);
const bounded = (v) => Math.max(0, Math.min(1, v));
const pt = (n) => Math.round(n * 100) / 100;
function magnitudeBound(x) {
  if (!x) return 0;
  const step = 10 ** Math.floor(Math.log10(x));
  if (!step) return x;
  const multiple = [1, 2, 2.5, 5, 10].find((v) => v >= x / step);
  const result = step * multiple;
  return isNumber(result) ? Math.max(x, result) : x;
}
function domain(values) {
  let low = 0,
    high = 0;
  for (const v of values) {
    if (v !== null) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  return [low === 0 ? 0 : -magnitudeBound(-low), magnitudeBound(high) || (!low ? 1 : 0)];
}
function dom(name, cls, text) {
  const el = document.createElement(name);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
function svg(name, cls, parent) {
  const el = document.createElementNS(ns, name);
  if (cls) el.setAttribute('class', cls);
  parent.append(el);
  return el;
}
function attrs(node, props) {
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, String(value));
}
function addGraphic(parent, cls) {
  const graphic = document.createElementNS(ns, 'svg');
  attrs(graphic, { class: cls, 'aria-hidden': 'true' });
  parent.append(graphic);
  return graphic;
}

function makePlot(parent) {
  const graphic = addGraphic(parent, 'pc-chart-plot');
  const grid = Array.from({ length: 3 }, () => [
    svg('line', 'pc-chart-grid', graphic),
    svg('text', 'pc-chart-axis', graphic)
  ]);
  const shade = svg('path', 'pc-chart-area', graphic);
  const columns = [
    svg('path', 'pc-chart-bars', graphic),
    svg('path', 'pc-chart-bars pc-chart-loss', graphic)
  ];
  const notches = svg('path', 'pc-chart-notches', graphic);
  const trace = svg('path', 'pc-chart-trace', graphic);
  const dots = svg('path', 'pc-chart-dots', graphic);
  const labels = svg('g', 'pc-chart-x', graphic);
  return (o, fmt, values, ext, width) => {
    const small = o.type === 'sparkline';
    const height = small ? 48 : 176;
    const [lo, hi] = ext;
    const stepPeak = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
    const extent = hi / stepPeak - lo / stepPeak;
    const left = small ? 4 : Math.max(29, Math.max(fmt.tick(lo).length, fmt.tick(hi).length) * 7 + 7);
    const right = small ? width - 4 : width - 5;
    const yTop = small ? 5 : 11,
      bottom = small ? height - 5 : height - 24;
    const y = (v) => pt(yTop + ((hi / stepPeak - v / stepPeak) / extent) * (bottom - yTop));
    const base = y(0),
      step = Math.max(1, right - left) / Math.max(values.length, 1);
    const half = Math.min(25, step * 0.31);
    attrs(graphic, { viewBox: '0 0 ' + width + ' ' + height });
    const tickValues = lo < 0 && hi > 0 ? [lo, 0, hi] : [lo, mix(lo, hi, 0.5), hi];
    grid.forEach(([line, label], i) => {
      const v = tickValues[i],
        yy = y(v);
      attrs(line, {
        x1: left,
        x2: right,
        y1: yy,
        y2: yy,
        visibility: small ? 'hidden' : 'visible',
        'data-zero': String(v === 0)
      });
      attrs(label, {
        x: left - 5,
        y: yy + 4,
        'text-anchor': 'end',
        visibility: small ? 'hidden' : 'visible'
      });
      label.textContent = fmt.tick(v);
    });
    const xMarkCount = small ? 0 : Math.max(1, Math.floor((right - left) / 48));
    const interval = Math.max(1, Math.ceil(values.length / xMarkCount));
    const xTicks = small ? [] : values.map((_, i) => i).filter((i) => i % interval === 0);
    while (labels.childElementCount > xTicks.length) labels.lastElementChild.remove();
    while (labels.childElementCount < xTicks.length) svg('text', 'pc-chart-axis', labels);
    xTicks.forEach((i, j) => {
      const node = labels.children[j];
      attrs(node, { x: pt(left + (i + 0.5) * step), y: height - 5, 'text-anchor': 'middle' });
      node.textContent = String(o.labels?.[i] ?? i + 1);
    });
    const runs = [];
    let run = [];
    const bars = ['', ''];
    let markers = '',
      cuts = '';
    for (let i = 0; i < values.length; i++) {
      if (o.values[i] === null) {
        if (run.length) {
          runs.push(run);
          run = [];
        }
        continue;
      }
      const v = values[i],
        x = pt(left + (i + 0.5) * step),
        yy = y(v);
      run.push([x, yy]);
      const w = pt(2 * half),
        xLeft = pt(x - half);
      bars[Number(v < 0)] += 'M' + xLeft + ' ' + base + 'V' + yy + 'h' + w + 'V' + base + 'Z';
      if (o.type === 'bar') {
        const size = Math.abs(base - yy);
        if (size > 10) {
          const dir = v < 0 ? 1 : -1;
          for (let n = 9; n < size; n += 9)
            cuts +=
              'M' + pt(x + half - Math.min(4, half)) + ' ' + pt(base + n * dir) + 'h' + pt(Math.min(4, half));
        }
      }
      if (o.type !== 'bar' || v === 0) {
        const r = small ? 1.6 : 2.6;
        markers +=
          'M' + pt(x - r) + ' ' + pt(yy - r) + 'h' + pt(r * 2) + 'v' + pt(r * 2) + 'h-' + pt(r * 2) + 'Z';
      }
    }
    if (run.length) runs.push(run);
    const segment = (s) => s.map(([x, yy], i) => (i ? 'L' : 'M') + x + ' ' + yy).join('');
    const linePath = runs.map(segment).join('');
    const areaPath =
      o.type === 'area'
        ? runs
            .filter((s) => s.length > 1)
            .map((s) => segment(s) + 'L' + s.at(-1)[0] + ' ' + base + 'H' + s[0][0] + 'Z')
            .join('')
        : '';
    [0, 1].forEach((i) => attrs(columns[i], { d: o.type === 'bar' ? bars[i] : '' }));
    attrs(shade, { d: areaPath });
    attrs(trace, { d: o.type === 'bar' ? '' : linePath });
    attrs(dots, { d: markers });
    attrs(notches, { d: cuts });
  };
}

function makeDonut(parent) {
  const graphic = addGraphic(parent, 'pc-chart-donut-plot');
  attrs(graphic, { viewBox: '0 0 120 120' });
  const back = svg('circle', 'pc-chart-ring-back', graphic);
  attrs(back, { cx: 60, cy: 60, r: 46 });
  const rings = svg('g', 'pc-chart-rings', graphic);
  const center = svg('text', 'pc-chart-ring-caption', graphic);
  attrs(center, { x: 60, y: 62, 'text-anchor': 'middle' });
  const legend = dom('ul', 'pc-chart-legend');
  parent.append(legend);
  return (o, fmt, values) => {
    const peak = values.reduce((a, n) => Math.max(a, n), 0);
    const total = peak ? values.reduce((a, n) => a + n / peak, 0) : 0;
    const finalPeak = o.values.reduce((a, n) => Math.max(a, n ?? 0), 0);
    const finalSum = finalPeak ? o.values.reduce((a, n) => a + (n ?? 0) / finalPeak, 0) : 0;
    while (rings.children.length > values.length) {
      rings.lastElementChild.remove();
      legend.lastElementChild.remove();
    }
    while (rings.children.length < values.length) {
      const i = rings.children.length,
        ring = svg('circle', 'pc-chart-ring', rings);
      attrs(ring, {
        cx: 60,
        cy: 60,
        r: 46,
        pathLength: 100,
        transform: 'rotate(-90 60 60)',
        'data-tone': i % 6
      });
      const row = dom('li');
      const mark = dom('i', 'pc-chart-swatch');
      mark.dataset.tone = i % 6;
      mark.setAttribute('aria-hidden', 'true');
      row.append(mark, dom('span'), dom('strong'), dom('small'));
      legend.append(row);
    }
    let offset = 0;
    values.forEach((n, i) => {
      const part = total && o.values[i] !== null ? (n / peak / total) * 100 : 0;
      const ring = rings.children[i];
      attrs(ring, {
        'stroke-dasharray': part + ' ' + Math.max(0, 100 - part),
        'stroke-dashoffset': -offset,
        visibility: part ? 'visible' : 'hidden'
      });
      offset += part;
      const row = legend.children[i],
        value = o.values[i];
      row.children[1].textContent = o.labels?.[i] ?? String(i + 1);
      row.children[2].textContent = value == null ? '—' : fmt.exact(value);
      row.children[3].textContent =
        value == null
          ? '미수집'
          : (finalSum ? Math.round((value / finalPeak / finalSum) * 1000) / 10 : 0) + '%';
    });
    center.textContent = finalSum ? '100%' : o.values.some((v) => v !== null) ? '0' : '—';
  };
}

function digitPowers(text, decimal) {
  const pos = text.indexOf(decimal);
  let power = [...text.slice(0, pos < 0 ? text.length : pos)].filter((v) => /\p{Nd}/u.test(v)).length - 1;
  return [...text].map((c) => {
    if (c === decimal) {
      power = -1;
      return null;
    }
    return /\p{Nd}/u.test(c) ? power-- : null;
  });
}
function writeReels(display, oldText, newText, decimal, up, play, timing) {
  for (const animation of display.getAnimations({ subtree: true })) animation.cancel();
  const oldKeys = digitPowers(oldText, decimal);
  const newKeys = digitPowers(newText, decimal);
  const previous = new Map([...oldText].map((ch, i) => [oldKeys[i], ch]));
  const fragment = document.createDocumentFragment();
  [...newText].forEach((ch, i) => {
    const cell = dom('span', 'pc-chart-digit', ch);
    const place = newKeys[i];
    if (play && place !== null && previous.get(place) !== ch) {
      // The new numeral is readable immediately, even during another update.
      const glyph = dom('span', 'pc-chart-reel', ch);
      cell.replaceChildren(glyph);
      const tempo = timing.duration * (0.76 + 0.04 * Math.min(6, Math.abs(place)));
      glyph.animate([
        { transform: 'translateY(' + (up ? '0.14em' : '-0.14em') + ')', color: 'var(--pc-accent-ink)' },
        { transform: 'translateY(0)', color: 'var(--pc-ink)' }
      ], { duration: tempo, easing: timing.easing });
    }
    fragment.append(cell);
  });
  display.replaceChildren(fragment);
}

function chartTiming(figure) {
  const css = getComputedStyle(figure);
  const time = css.getPropertyValue('--pc-time-base').trim();
  const milliseconds = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  const duration = Number.isFinite(milliseconds) ? milliseconds : 240;
  return {
    duration,
    easing: css.getPropertyValue('--pc-ease').trim() || 'ease-out',
    stepped: figure.closest('[data-pixel]')?.dataset.pixel === 'expressive'
  };
}

function renderReadings(records, o, fmt) {
  records.hidden = o.compact || !o.values.length || !cartesian.has(o.type);
  if (records.hidden) {
    records.replaceChildren();
    return;
  }
  if (!records.firstElementChild) records.append(dom('summary', null, '데이터 표'));
  const table = dom('table');
  const head = table.createTHead().insertRow();
  for (const s of ['항목', '값']) {
    const h = dom('th', null, s);
    h.scope = 'col';
    head.append(h);
  }
  const body = table.createTBody();
  o.values.forEach((v, i) => {
    const tr = body.insertRow(),
      name = dom('th', null, o.labels?.[i] ?? String(i + 1));
    name.scope = 'row';
    tr.append(name);
    tr.insertCell().textContent = fmt.exact(v);
  });
  records.querySelector('table')?.remove();
  records.append(table);
}

export function chart(host, config = {}) {
  if (!host?.replaceChildren || !host.ownerDocument) throw new TypeError('chart requires a host element.');
  let o = options({
    type: 'bar',
    values: [],
    unit: '',
    columns: 7,
    max: 100,
    motion: true,
    locale: 'ko-KR',
    ...config
  });
  let fmt = formatter(o);
  mounted.get(host)?.destroy();
  const figure = dom('figure', 'pc-chart'),
    cap = dom('figcaption', 'pc-chart-caption');
  const visual = dom('div', 'pc-chart-visual'),
    empty = dom('p', 'pc-chart-empty', '기록 없음');
  const live = dom('output', 'pc-chart-live'),
    records = dom('details', 'pc-chart-records');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  figure.append(cap, visual, empty, live, records);
  host.replaceChildren(figure);
  const preferences = matchMedia('(prefers-reduced-motion: reduce)');
  let currentKind = '',
    frame = 0,
    disposed = false,
    drawGraphic,
    display,
    progressBar,
    progressInfo;
  let oldDigits = '',
    lastScalar = 0,
    drawn = [],
    extent = [0, 1],
    heatIndex = 0,
    lastUnit, lastLabels = [], lastValues = [];
  let width = Math.max(1, visual.getBoundingClientRect().width);
  const root = host.ownerDocument.documentElement;
  const isActive = () => o.motion !== false && !preferences.matches && root.dataset.motion !== 'off';
  const nameAt = (i) => String(o.labels?.[i] ?? i + 1);
  function setup() {
    for (const a of visual.getAnimations({ subtree: true })) a.cancel();
    visual.replaceChildren();
    currentKind = o.type;
    drawGraphic = null;
    drawn = [];
    oldDigits = '';
    lastLabels = [];
    lastValues = [];
    if (cartesian.has(o.type)) drawGraphic = makePlot(visual);
    else if (o.type === 'donut') drawGraphic = makeDonut(visual);
    else if (o.type === 'counter' || o.type === 'digits') {
      display = dom('strong', 'pc-chart-number');
      display.setAttribute('aria-hidden', 'true');
      visual.append(display);
    } else if (o.type === 'progress') {
      progressInfo = dom('p', 'pc-chart-progress-value');
      const track = dom('div', 'pc-chart-track');
      progressBar = dom('i');
      track.append(progressBar);
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-label', o.title || '진행률');
      visual.append(progressInfo, track);
    }
  }
  function paint() {
    if (drawGraphic) drawGraphic(o, fmt, drawn, extent, width);
    else if (o.type === 'progress') progressBar.style.width = bounded((drawn[0] ?? 0) / o.max) * 100 + '%';
    else if (o.type === 'counter') {
      const v = o.values[0] == null ? null : drawn[0];
      const final = o.values[0];
      const n =
        v === null ? null : Number.isInteger(final) && Number.isInteger(lastScalar) ? Math.round(v) : v;
      display.textContent = fmt.exact(n === final || n == null ? n : Number(n.toPrecision(8)));
    }
  }
  function heat(play, timing) {
    const grid = dom('div', 'pc-chart-heat'),
      readout = dom('p', 'pc-chart-cell-value');
    const count = o.values.length;
    const columns = Math.min(o.columns, Math.max(1, count));
    grid.style.setProperty('--pc-heat-columns', columns);
    let peak = 0;
    for (const v of o.values) peak = Math.max(peak, Math.abs(v ?? 0));
    const select = (i) => {
      heatIndex = i;
      [...grid.children].forEach((button, j) => {
        button.tabIndex = i === j ? 0 : -1;
        button.setAttribute('aria-pressed', String(i === j));
      });
      readout.textContent = nameAt(i) + ' · ' + fmt.exact(o.values[i]);
    };
    const oldLevels = [...visual.querySelectorAll('.pc-chart-heat button')].map((b) =>
      getComputedStyle(b).getPropertyValue('--pc-heat-strength')
    );
    o.values.forEach((v, i) => {
      const b = dom('button');
      b.type = 'button';
      b.dataset.sign = v == null ? 'missing' : v < 0 ? 'loss' : 'gain';
      const strength = v == null ? 0 : peak ? Math.abs(v) / peak : 0;
      const final = 12 + strength * 78 + '%';
      b.style.setProperty('--pc-heat-strength', final);
      b.setAttribute('aria-label', nameAt(i) + ' · ' + fmt.exact(v));
      b.title = b.getAttribute('aria-label');
      b.addEventListener('focus', () => select(i));
      b.addEventListener('click', () => select(i));
      b.addEventListener('keydown', (ev) => {
        const offset = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[ev.key];
        if (offset) {
          ev.preventDefault();
          grid.children[Math.max(0, Math.min(count - 1, i + offset))].focus();
        }
      });
      grid.append(b);
      if (play && oldLevels[i] && oldLevels[i] !== final)
        b.animate([{ '--pc-heat-strength': oldLevels[i] }, { '--pc-heat-strength': final }], {
          duration: timing.duration,
          easing: timing.easing
        });
    });
    const wasFocused = visual.contains(document.activeElement);
    visual.replaceChildren(grid, readout);
    if (count) {
      select(Math.min(heatIndex, count - 1));
      if (wasFocused) grid.children[heatIndex].focus();
    }
  }
  function timeline(animate, timing) {
    const old = new Map([...visual.querySelectorAll('li')].map((li) => [li.dataset.key, li.dataset.state]));
    const list = dom('ol', 'pc-chart-timeline');
    o.values.forEach((r, i) => {
      const li = dom('li'),
        dot = dom('i', 'pc-chart-node');
      dot.setAttribute('aria-hidden', 'true');
      const key = i + ' ' + r.label;
      li.dataset.key = key;
      li.dataset.state = r.status;
      li.append(dot, dom('b', null, r.label), dom('span', null, statusNames[r.status]));
      if (r.detail) li.append(dom('small', null, r.detail));
      list.append(li);
      if (animate && old.has(key) && old.get(key) !== r.status)
        dot.animate([{ clipPath: 'inset(100% 0 0)' }, { clipPath: 'inset(0)' }], {
          duration: timing.duration,
          easing: timing.easing
        });
    });
    visual.replaceChildren(list);
  }
  function refresh(animate) {
    cancelAnimationFrame(frame);
    const replaced = currentKind !== o.type;
    if (replaced) setup();
    figure.dataset.type = o.type;
    if (o.pixel) figure.dataset.pixel = o.pixel;
    else delete figure.dataset.pixel;
    figure.dataset.compact = String(Boolean(o.compact));
    figure.dataset.motion = String(isActive());
    cap.textContent = o.title || '';
    cap.hidden = !o.title;
    const has = o.type === 'timeline' ? o.values.length > 0 : o.values.some((n) => n !== null);
    const showEmpty = !has && !amountTypes.has(o.type);
    empty.hidden = !showEmpty;
    visual.hidden = showEmpty;
    const play = animate && isActive() && !replaced && has && o.unit === lastUnit;
    const timing = chartTiming(figure);
    lastUnit = o.unit;
    live.classList.toggle('pc-chart-sr', true);
    if (o.type === 'timeline') {
      records.hidden = true;
      timeline(play, timing);
      live.textContent =
        o.values.map((r) => r.label + ' ' + statusNames[r.status]).join(' · ') || '기록 없음';
      return;
    }
    renderReadings(records, o, fmt);
    if (o.type === 'heatmap') {
      heat(play, timing);
      live.textContent = has ? '관측 ' + o.values.filter((n) => n !== null).length + '칸' : '기록 없음';
      return;
    }
    const target = o.values.map((n) => n ?? 0),
      to = domain(o.values),
      scalar = o.values[0] ?? null;
    if (amountTypes.has(o.type)) {
      const text = fmt.exact(scalar);
      live.textContent = (o.title ? o.title + ' · ' : '') + text;
      if (o.type === 'digits') {
        const decimal =
          new Intl.NumberFormat(o.locale).formatToParts(1.2).find((p) => p.type === 'decimal')?.value ?? '.';
        writeReels(display, oldDigits, text, decimal, scalar >= lastScalar, play, timing);
        oldDigits = text;
      }
      if (o.type === 'progress') {
        const rate = scalar === null ? null : (scalar / o.max) * 100;
        const percentage =
          rate === null
            ? '미수집'
            : isNumber(rate)
              ? new Intl.NumberFormat(o.locale, { maximumFractionDigits: 2 }).format(rate) + '%'
              : '범위 초과';
        progressInfo.textContent = fmt.exact(scalar) + ' / ' + fmt.exact(o.max) + ' · ' + percentage;
        const bar = progressBar.parentElement;
        attrs(bar, {
          'aria-label': o.title || '진행률',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuetext': progressInfo.textContent
        });
        if (scalar === null) bar.removeAttribute('aria-valuenow');
        else bar.setAttribute('aria-valuenow', String(bounded(scalar / o.max) * 100));
      } else if (o.type === 'counter' && play && lastScalar !== scalar) {
        live.classList.remove('pc-chart-sr');
      }
    } else {
      const last = o.values.findLastIndex((v) => v !== null);
      live.textContent = last < 0 ? '기록 없음' : '최근 ' + nameAt(last) + ' · ' + fmt.exact(o.values[last]);
    }
    const labels = o.labels ?? target.map((_, index) => index);
    // Repeated labels are distinct observations. Carry them by occurrence.
    const byLabel = new Map();
    lastLabels.forEach((label, i) => {
      if (!byLabel.has(label)) byLabel.set(label, { values: [], next: 0 });
      byLabel.get(label).values.push(lastValues[i] == null ? null : drawn[i]);
    });
    const before = labels.map((label, i) => {
      const prior = byLabel.get(label);
      return prior ? prior.values[prior.next++] ?? target[i] : target[i];
    });
    lastLabels = labels;
    lastValues = o.values;
    lastScalar = scalar ?? 0;
    extent = to;
    const setFinal = () => {
      drawn = target;
      paint();
      live.classList.add('pc-chart-sr');
    };
    if (!play || o.type === 'digits' || !target.some((v, i) => v !== before[i])) {
      setFinal();
      return;
    }

    const start = performance.now();
    const duration = Math.max(1, timing.duration);
    // Use the new axis from the first frame. Values outside the new domain
    // start at its boundary instead of sending a point through the axis labels.
    if (cartesian.has(o.type)) {
      before.forEach((v, i) => { before[i] = Math.max(to[0], Math.min(to[1], v)); });
    }
    drawn = before;
    paint();
    function tick(now) {
      const phase = bounded((now - start) / duration);
      if (phase === 1) {
        setFinal();
        return;
      }
      const eased = 1 - (1 - phase) ** 3;
      const progress = timing.stepped ? Math.floor(eased * 8) / 8 : eased;
      drawn = target.map((v, i) => mix(before[i], v, progress));
      paint();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  const observer = new ResizeObserver(() => {
    width = Math.max(1, visual.getBoundingClientRect().width);
    if (currentKind && !disposed) paint();
  });
  function preferenceChanged() {
    refresh(false);
  }
  const motionSetting = new MutationObserver(preferenceChanged);
  motionSetting.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  observer.observe(visual);
  preferences.addEventListener('change', preferenceChanged);
  const handle = {
    update(next = {}) {
      if (disposed) return;
      const proposed = options({ ...o, ...next });
      const newFmt = formatter(proposed);
      o = proposed;
      fmt = newFmt;
      refresh(true);
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      motionSetting.disconnect();
      preferences.removeEventListener('change', preferenceChanged);
      for (const a of figure.getAnimations({ subtree: true })) a.cancel();
      figure.remove();
      mounted.delete(host);
    }
  };
  mounted.set(host, handle);
  refresh(false);
  return handle;
}
export const chartTypes = Object.freeze(kinds.slice());
