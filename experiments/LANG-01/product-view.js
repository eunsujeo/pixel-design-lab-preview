// LANG-01 · Product 화면의 보이는 부분: 수치, 서가 그림, 표, 상태 문장.
// 값은 Engineer의 product-data.js에서만 가져온다.
import * as DATA from './product-data.js';

const { periods, metrics, getReport } = DATA;
const unit = DATA.unit || '권';
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sel = { period: (DATA.defaults && DATA.defaults.period) || periods[periods.length - 1].id, metric: (DATA.defaults && DATA.defaults.metric) || metrics[0].id };

const css = name => getComputedStyle(document.body).getPropertyValue(name).trim();
const hash = (s, i) => { let h = 2166136261 ^ i; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

/* 서가 한 줄. 칸 단위로 그린다: 책등 sw칸 = 1권, 서가 폭 = scale권 */
const PAD = 2, ROWS = 20, BOARD = 18;
function drawShelf(cv, o) {
  const { sw, cell, scale, shown, seed, pal } = o, cols = scale * sw + PAD * 2;
  if (cv.width !== cols) { cv.width = cols; cv.height = ROWS; }
  cv.style.width = cols * cell + 'px'; cv.style.height = ROWS * cell + 'px';
  const g = cv.getContext('2d'); g.clearRect(0, 0, cols, ROWS);
  // 선반과 눈금
  g.fillStyle = pal.wood; g.fillRect(0, BOARD, cols, 1);
  g.fillStyle = pal.woodD; g.fillRect(0, BOARD + 1, cols, 1);
  for (let k = 0; k <= scale; k += 10) { g.fillStyle = pal.muted; const x = Math.min(cols - 1, PAD + k * sw - (k === scale ? 1 : 0)); g.fillRect(x, BOARD, 1, k % 60 === 0 ? 2 : 1); }
  // 책
  let tone = 0;
  for (let i = 0; i < shown; i++) {
    const h = hash(seed, i), ten = i % 10 === 9, last = o.peak && i === o.value - 1;
    tone = (tone + 1 + (h >>> 3) % 2) % 3;
    const tall = ten ? 15 : 10 + h % 4, x = PAD + i * sw, y = BOARD - tall;
    const c = last ? pal.light : ten ? pal.ramp[3] : pal.ramp[tone];
    g.fillStyle = c; g.fillRect(x, y, sw, tall);
    if (sw > 1) {
      g.fillStyle = mix(c, pal.surface, .38); g.fillRect(x + sw - 1, y, 1, tall);
      if (!ten && !last && (h >>> 7) % 3 === 0) { g.fillStyle = mix(c, pal.surface, .5); g.fillRect(x, y + 2 + (h >>> 11) % 3, sw, 1); }
    }
    if (last) { g.fillStyle = pal.light; g.fillRect(x, 0, 1, y); g.fillRect(x + 1, 0, 3, 3); g.clearRect(x + 3, 1, 1, 1); }
  }
}

function drawSpark(cv, rows, scale, pal, on) {
  const cell = innerWidth <= 700 ? 2 : 3, bw = 3, gap = 1, H = 12, cols = rows.length * (bw + gap) - gap;
  cv.width = cols; cv.height = H; cv.style.width = cols * cell + 'px'; cv.style.height = H * cell + 'px';
  const g = cv.getContext('2d'), peak = Math.max(...rows.map(r => r.count));
  rows.forEach((r, i) => { const h = Math.max(1, Math.round(r.count / scale * H)); g.fillStyle = r.count === peak ? (on ? pal.light : pal.text) : on ? pal.ramp[1] : pal.muted; g.fillRect(i * (bw + gap), H - h, bw, h); });
}

function palette() {
  return { ramp: [1, 2, 3, 4].map(i => css('--ramp' + i)), light: css('--light'), surface: css('--surface'), muted: css('--muted'), text: css('--text'), wood: css('--wood'), woodD: mix(css('--wood-d'), css('--surface'), .5) };
}

/* 칸 크기: 서가 폭에 들어가는 가장 큰 조합 */
function fit(avail, scale) {
  for (const [cell, sw] of [[4, 2], [3, 2], [2, 2], [3, 1], [2, 1]]) if ((scale * sw + PAD * 2) * cell <= avail) return { cell, sw };
  return { cell: 1, sw: 2 };
}

/* 제목: 수제 글리프가 있으면 그것으로, 없으면 칸 글자로 */
function title() {
  const cv = $('title'), T0 = window.HAND || window.KAN, h1 = cv.parentElement;
  if (!T0 || !window.KAN) { h1.classList.add('no-canvas'); return; }
  const o = { t: 2, H: 18, W: 15, track: 2 }, avail = h1.clientWidth, text = '도서관 이용 기록';
  let cell = innerWidth <= 700 ? 2 : 4, T = T0.typeset([text], o);
  if (T.cols * cell > avail) T = T0.typeset(['도서관', '이용 기록'], { ...o, lead: 6 });
  while (cell > 2 && T.cols * cell > avail) cell--;
  window.KAN.draw(cv, T, cell, () => css('--text'), 0);
}

let raf = 0, built = '';
function render(animate) {
  const r = getReport(sel.period, sel.metric), label = r.metric.label, scale = r.scaleMax;
  document.body.dataset.metric = r.metric.id;
  const pal = palette(), low = r.rows.reduce((a, b) => b.count < a.count ? b : a);
  const avg = (Math.round(r.average * 10) / 10).toString();

  $('insight').innerHTML = `<b>${r.peak.weekday}요일</b> ${label}이 <b>${r.peak.count}${unit}</b>으로 가장 많았습니다.`;
  $('total-label').textContent = `주간 ${label} 합계`;
  $('total').textContent = r.total;
  $('mean').textContent = `하루 평균 ${avg}${unit}`;
  for (const el of document.querySelectorAll('[data-metric-name]')) el.textContent = label;

  // 기간: 주마다 같은 항목의 일곱 날을 작은 그림으로
  const list = $('periods');
  if (!list.children.length) list.innerHTML = periods.map(p => `<label class="period"><input type="radio" name="period" value="${p.id}"><span><span class="range">${p.label.replace('–', ' – ')}</span><canvas aria-hidden="true"></canvas><span class="sum"><b class="num"></b>${unit}</span></span></label>`).join('');
  [...list.children].forEach((el, i) => {
    const p = periods[i], rp = getReport(p.id, sel.metric), on = p.id === sel.period;
    el.querySelector('input').checked = on;
    el.querySelector('.num').textContent = rp.total;
    drawSpark(el.querySelector('canvas'), rp.rows, scale, pal, on);
  });
  for (const el of document.querySelectorAll('input[name="metric"]')) el.checked = el.value === sel.metric;

  // 표 = 서가
  const body = $('days'), key = r.rows.map(x => x.date).join();
  if (built !== key || body.children.length !== r.rows.length) {
    body.innerHTML = r.rows.map(() => '<tr role="row"><th scope="row" role="rowheader"></th><td class="shelf" role="cell" aria-hidden="true"><canvas></canvas></td><td class="count" role="cell"></td></tr>').join(''); built = key;
  }
  const trs = [...body.children];
  r.rows.forEach((row, i) => {
    const tr = trs[i], peak = row.date === r.peak.date, min = row.date === low.date;
    tr.toggleAttribute('data-peak', peak); tr.toggleAttribute('data-min', min);
    const [mm, dd] = row.date.split('-').slice(1);
    tr.children[0].innerHTML = `<b>${row.weekday}</b> <span>${+mm}.${+dd}</span><span class="sr"> ${row.weekday}요일</span>`;
    tr.children[2].innerHTML = `${peak ? '<i class="k k-peak" aria-hidden="true"></i><span class="sr">가장 많은 날 </span>' : min ? '<i class="k k-cat" aria-hidden="true"></i><span class="sr">가장 한가한 날 </span>' : ''}<span class="num">${row.count}</span><span class="sr">${unit}</span>`;
  });

  const layout = () => {
    const cvs = trs.map(tr => tr.querySelector('canvas'));
    for (const cv of cvs) cv.style.width = '0px';             // 표가 스스로 폭을 정하게 한 뒤 잰다
    const avail = Math.floor(trs[0].children[1].getBoundingClientRect().width), f = fit(avail, scale);
    const axis = $('axis'); axis.style.width = (scale * f.sw + PAD * 2) * f.cell + 'px';
    [0, scale / 2, scale].forEach((k, i) => { axis.children[i].style.left = (PAD + k * f.sw) * f.cell + 'px'; });
    return (t) => r.rows.forEach((row, i) => drawShelf(cvs[i], { ...f, scale, value: row.count, shown: Math.round(row.count * t), seed: row.date + r.metric.id, pal, peak: row.date === r.peak.date, min: row.date === low.date }));
  };
  const paint = layout();
  cancelAnimationFrame(raf);
  if (!animate || still) paint(1);
  else { const t0 = performance.now(); const step = now => { const t = Math.min(1, (now - t0) / 360); paint(1 - Math.pow(1 - t, 3)); if (t < 1) raf = requestAnimationFrame(step); }; paint(0); raf = requestAnimationFrame(step); }
  return `${r.period.label.replace('–', ' – ')} ${label} 합계 ${r.total}${unit}`;
}

$('controls').addEventListener('change', e => {
  if (e.target.name === 'period') sel.period = e.target.value;
  else if (e.target.name === 'metric') sel.metric = e.target.value;
  else return;
  $('status').textContent = render(true);
});
let rz, lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(() => { title(); render(false); }, 120); });

const start = () => { title(); render(false); };
if (document.readyState === 'complete') start(); else addEventListener('load', start);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render(false));
