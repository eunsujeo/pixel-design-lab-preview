/* kan.js — '칸 글자': 직접 그린 한글 자소·영문·숫자를 칸 단위로 조립하는 레터링
   기존 글꼴에서 가져온 윤곽이나 비트맵은 없다. 자소마다 획(가로·세로·사선·고리)의 규칙만 적고,
   글자 상자 크기(H×W)와 획 굵기(t)에 맞춰 그때그때 칸을 채운다. */
window.KAN = (() => {
  'use strict';
  const CHO = ['ㄱ', 'ㄱㄱ', 'ㄴ', 'ㄷ', 'ㄷㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅂㅂ', 'ㅅ', 'ㅅㅅ', 'ㅇ', 'ㅈ', 'ㅈㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const JONG = ['', 'ㄱ', 'ㄱㄱ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅅㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  // 중성 = [세로 줄기 쪽, 가로 줄기 쪽]
  const JUNG = [['ㅏ', ''], ['ㅐ', ''], ['ㅑ', ''], ['ㅒ', ''], ['ㅓ', ''], ['ㅔ', ''], ['ㅕ', ''], ['ㅖ', ''], ['', 'ㅗ'], ['ㅏ', 'ㅗ'], ['ㅐ', 'ㅗ'], ['ㅣ', 'ㅗ'], ['', 'ㅛ'],
    ['', 'ㅜ'], ['ㅓ', 'ㅜ'], ['ㅔ', 'ㅜ'], ['ㅣ', 'ㅜ'], ['', 'ㅠ'], ['', 'ㅡ'], ['ㅣ', 'ㅡ'], ['ㅣ', '']];

  function pen(G, t) {
    const set = (x, y) => { if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.d[y * G.w + x] = 1; };
    const rect = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j); };
    const p = {
      t, rect, G,
      clear: (x, y, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && y + j >= 0 && x + i < G.w && y + j < G.h) G.d[(y + j) * G.w + x + i] = 0; },
      h: (x, y, len) => rect(x, y, len, t),
      v: (x, y, len) => rect(x, y, t, len),
      // 계단 사선. (x0,y0)에서 (x1,y1)까지, 줄마다 끊기지 않게 잇는다.
      d(x0, y0, x1, y1) {
        const n = Math.abs(y1 - y0) || 1, sy = y1 >= y0 ? 1 : -1, at = j => Math.round(x0 + (x1 - x0) * j / n);
        for (let j = 0; j <= n; j++) { const a = at(j), b = j < n ? at(j + 1) : a, e = b > a ? b - 1 : b < a ? b + 1 : a; rect(Math.min(a, e), y0 + j * sy, Math.abs(e - a) + t, 1); }
      },
      // 모서리를 깎은 고리
      ring(R) {
        if (R.h < 2 * t + 1 || R.w < 2 * t + 1) return rect(R.x, R.y, R.w, R.h);
        const c = Math.min(t, (Math.min(R.w, R.h) - 1) >> 1), cut = (i, j, w, h, k) => Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < k;
        for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) {
          if (cut(i, j, R.w, R.h, c)) continue;
          const ii = i - t, jj = j - t, iw = R.w - 2 * t, ih = R.h - 2 * t;
          if (ii >= 0 && jj >= 0 && ii < iw && jj < ih && !cut(ii, jj, iw, ih, c - 1)) continue;
          set(R.x + i, R.y + j);
        }
      },
    };
    return p;
  }

  // 자음. R = 그릴 자리 {x, y, w, h}
  const mid = (R, t, f = .5) => R.y + Math.round((R.h - t) * f);
  const cx = (R, t) => R.x + ((R.w - t) >> 1);
  const CONS = {
    'ㄱ': (p, R) => { p.h(R.x, R.y, R.w); p.v(R.x + R.w - p.t, R.y, R.h); },
    'ㄴ': (p, R) => { p.v(R.x, R.y, R.h); p.h(R.x, R.y + R.h - p.t, R.w); },
    'ㄷ': (p, R) => { p.h(R.x, R.y, R.w); p.v(R.x, R.y, R.h); p.h(R.x, R.y + R.h - p.t, R.w); },
    'ㄹ': (p, R) => { const m = mid(R, p.t); p.h(R.x, R.y, R.w); p.v(R.x + R.w - p.t, R.y, m - R.y + p.t); p.h(R.x, m, R.w); p.v(R.x, m, R.y + R.h - m); p.h(R.x, R.y + R.h - p.t, R.w); },
    'ㅁ': (p, R) => { p.h(R.x, R.y, R.w); p.h(R.x, R.y + R.h - p.t, R.w); p.v(R.x, R.y, R.h); p.v(R.x + R.w - p.t, R.y, R.h); },
    'ㅂ': (p, R) => { p.v(R.x, R.y, R.h); p.v(R.x + R.w - p.t, R.y, R.h); p.h(R.x, mid(R, p.t, .42), R.w); p.h(R.x, R.y + R.h - p.t, R.w); },
    'ㅅ': (p, R) => { const c = cx(R, p.t); p.d(c, R.y, R.x, R.y + R.h - 1); p.d(c, R.y, R.x + R.w - p.t, R.y + R.h - 1); },
    'ㅇ': (p, R) => p.ring(R),
    'ㅈ': (p, R) => { const c = cx(R, p.t); p.h(R.x, R.y, R.w); p.d(c, R.y + p.t, R.x, R.y + R.h - 1); p.d(c, R.y + p.t, R.x + R.w - p.t, R.y + R.h - 1); },
    'ㅊ': (p, R) => { const n = p.t + 1 + (R.w - p.t & 1 ? 0 : 1), x = R.x + ((R.w - n) >> 1); p.rect(x, R.y, n, p.t); CONS['ㅈ'](p, { x: R.x, y: R.y + p.t, w: R.w, h: R.h - p.t }); },
    'ㅋ': (p, R) => { CONS['ㄱ'](p, R); p.h(R.x, mid(R, p.t, .5), R.w); },
    'ㅌ': (p, R) => { CONS['ㄷ'](p, R); p.h(R.x, mid(R, p.t), R.w); },
    'ㅍ': (p, R) => { const a = Math.max(1, Math.round((R.w - 2 * p.t) * .2)); p.h(R.x, R.y, R.w); p.h(R.x, R.y + R.h - p.t, R.w); p.v(R.x + a, R.y, R.h); p.v(R.x + R.w - p.t - a, R.y, R.h); },
    'ㅎ': (p, R) => { const n = p.t + 1 + (R.w - p.t & 1 ? 0 : 1), x = R.x + ((R.w - n) >> 1); p.rect(x, R.y, n, p.t); p.h(R.x, R.y + p.t, R.w); p.ring({ x: R.x + (R.w > 4 * p.t ? 1 : 0), y: R.y + 2 * p.t, w: R.w - (R.w > 4 * p.t ? 2 : 0), h: R.h - 2 * p.t }); },
  };
  const NEED = (j, t) => ({ 'ㄹ': 3 * t + 2, 'ㅌ': 3 * t + 2, 'ㅎ': 4 * t + 1, 'ㅊ': 2 * t + 2, 'ㅂ': 3 * t + 1, 'ㅋ': 2 * t + 2, 'ㅇ': 2 * t + 1, 'ㅁ': 2 * t + 1, 'ㄷ': 2 * t + 1, 'ㅍ': 2 * t + 1, 'ㅈ': t + 2, 'ㅅ': 3, 'ㄱ': t + 1, 'ㄴ': t + 1 })[j] || 0;
  const need = (s, t) => Math.max(0, ...[...s].map(j => NEED(j, t)));
  // 겹자음·겹받침은 자리를 둘로 나눈다
  function cons(p, s, R) {
    if (s.length === 1) return CONS[s](p, R);
    const g = R.w >= 4 * p.t + 3 ? 1 : (R.w & 1), a = (R.w - g) >> 1;
    const q = p.t > 1 && a < 3 * p.t + 1 ? pen(p.G, p.t - 1) : p;   // 자리가 좁으면 획을 한 칸 덜어 낸다
    CONS[s[0]](q, { x: R.x, y: R.y, w: a, h: R.h }); CONS[s[1]](q, { x: R.x + R.w - a, y: R.y, w: a, h: R.h });
  }

  function hangul(ch, o) {
    const code = ch.charCodeAt(0) - 0xAC00, cho = CHO[code / 588 | 0], [vv, hv] = JUNG[(code % 588) / 28 | 0], jong = JONG[code % 28];
    const { H, W, t } = o, G = { w: W, h: H, d: new Uint8Array(W * H) }, p = pen(G, t);
    const kx = t + 1, ky = jong ? t : t + 1, gap = t > 1 ? 2 : 1;
    // 1) 받침 띠
    const jh = jong ? Math.max(need(jong, t), Math.round(H * .34)) : 0, top = H - jh - (jong ? 1 : 0);
    // 2) 세로 줄기 너비
    const leftTick = 'ㅓㅕㅔㅖ'.includes(vv) && vv, vw = !vv ? 0 : vv === 'ㅣ' ? t : 'ㅏㅑㅓㅕ'.includes(vv) ? t + kx : 'ㅐㅒ'.includes(vv) ? 2 * t + kx : 3 * t + gap;
    const cw = vv ? W - vw - (leftTick ? 0 : gap) : W;
    // 3) 가로 줄기 높이
    const vb = !hv ? 0 : hv === 'ㅡ' ? t : t + ky;
    let chh = hv ? top - vb - 1 : jong ? top : H - t;
    if (hv && chh < need(cho, t)) chh = top - vb;
    // 4) 초성
    const inset = hv && !vv && W >= 9 ? (t > 1 ? 2 : 1) : 0;
    cons(p, cho, { x: inset, y: 0, w: cw - inset * 2, h: chh });
    // 5) 중성
    if (vv) {
      const x = W - vw, hh = jong ? top : H, ticks = 'ㅑㅒㅕㅖ'.includes(vv) ? [Math.round((hh - t) * .28), Math.round((hh - t) * .72)] : [Math.round((hh - t) * (hv ? .38 : .46))];
      if (vv === 'ㅣ') p.v(x, 0, hh);
      else if ('ㅏㅑ'.includes(vv)) { p.v(x, 0, hh); for (const y of ticks) p.h(x + t, y, kx); }
      else if ('ㅓㅕ'.includes(vv)) { p.v(x + kx, 0, hh); for (const y of ticks) p.h(x, y, kx); }
      else if ('ㅐㅒ'.includes(vv)) { p.v(x, 0, hh); p.v(x + t + kx, 0, hh); for (const y of ticks) p.h(x + t, y, kx); }
      else { p.v(x + t, 0, hh); p.v(x + 2 * t + gap, 0, hh); for (const y of ticks) p.h(x, y, t); }
    }
    if (hv) {
      const c = (cw - t) >> 1, xs = 'ㅛㅠ'.includes(hv) ? [Math.round((cw - t) * .3), Math.round((cw - t) * .7)] : [c];
      if (hv === 'ㅡ') p.h(0, top - t, cw);
      else if ('ㅗㅛ'.includes(hv)) { p.h(0, top - t, cw); for (const x of xs) p.v(x, top - t - ky, ky); }
      else { p.h(0, top - vb, cw); for (const x of xs) p.v(x, top - ky, ky); }
    }
    // 6) 받침
    if (jong) cons(p, jong, { x: vv && !hv ? 1 : 0, y: H - jh, w: W - (vv && !hv ? 1 : 0), h: jh });
    return G;
  }

  // 영문·숫자: 같은 획 규칙으로 그린다
  function latin(ch, o) {
    const { H, t } = o, w = Math.max(3 * t + 2, Math.round(H * .5)) | 1, G = { w, h: H, d: new Uint8Array(w * H) }, p = pen(G, t);
    const R = { x: 0, y: t, w, h: H - 2 * t }, m = mid(R, t), c = cx(R, t), x1 = R.x + R.w - t, y1 = R.y + R.h - t, yb = R.y + R.h - 1;
    const T = () => p.h(R.x, R.y, R.w), B = () => p.h(R.x, y1, R.w), M = () => p.h(R.x, m, R.w), L = () => p.v(R.x, R.y, R.h), Rr = () => p.v(x1, R.y, R.h);
    const LU = () => p.v(R.x, R.y, m - R.y + t), LD = () => p.v(R.x, m, R.y + R.h - m), RU = () => p.v(x1, R.y, m - R.y + t), RD = () => p.v(x1, m, R.y + R.h - m), S = () => p.v(c, R.y, R.h);
    const nick = (...k) => { for (const q of k) p.clear(q[0] ? x1 + t - 1 : R.x, q[1] === 0 ? R.y : q[1] === 1 ? m : yb, 1, 1); };
    const run = f => { for (const g of f) g(); };
    const D = {
      0: () => p.ring(R), 1: () => { S(); p.h(c - t, R.y, t); }, 2: () => run([T, RU, M, LD, B]), 3: () => run([T, M, B, Rr]), 4: () => run([LU, M, Rr]), 5: () => run([T, LU, M, RD, B]),
      6: () => run([T, L, M, RD, B]), 7: () => run([T, Rr]), 8: () => { run([T, M, B, L, Rr]); }, 9: () => run([T, LU, M, Rr, B]),
      A: () => { run([T, M, L, Rr]); nick([0, 0], [1, 0]); }, B: () => { run([T, M, B, L, Rr]); nick([1, 0], [1, 1], [1, 2]); }, C: () => run([T, L, B]), D: () => { run([T, B, L, Rr]); nick([1, 0], [1, 2]); },
      E: () => run([T, M, B, L]), F: () => run([T, M, L]), G: () => { run([T, L, B, RD]); p.h(c, m, R.w - c); }, H: () => run([L, Rr, M]), I: () => run([T, B, S]), J: () => run([Rr, B, LD]),
      K: () => { L(); p.d(x1, R.y, R.x + t, m); p.d(R.x + t, m, x1, yb); }, L: () => run([L, B]), M: () => { run([L, Rr]); p.d(R.x, R.y, c, m); p.d(x1, R.y, c, m); },
      N: () => { run([L, Rr]); p.d(R.x, R.y, x1, yb); }, O: () => p.ring(R), P: () => run([T, M, L, RU]), Q: () => { p.ring(R); p.rect(x1 - 1, yb - t, t + 1, t + 1); }, R: () => { run([T, M, L, RU]); p.d(c, m, x1, yb); },
      S: () => run([T, LU, M, RD, B]), T: () => run([T, S]), U: () => run([L, Rr, B]), V: () => { p.d(R.x, R.y, c, yb); p.d(x1, R.y, c, yb); }, W: () => { run([L, Rr]); p.d(R.x, yb, c, m); p.d(x1, yb, c, m); },
      X: () => { p.d(R.x, R.y, x1, yb); p.d(x1, R.y, R.x, yb); }, Y: () => { p.d(R.x, R.y, c, m); p.d(x1, R.y, c, m); p.v(c, m, R.y + R.h - m); }, Z: () => { T(); B(); p.d(x1, R.y, R.x, yb); },
      '-': () => p.h(R.x + 1, m, R.w - 2), '+': () => { p.h(R.x + 1, m, R.w - 2); p.v(c, m - (R.w - 2 - t >> 1), R.w - 2); }, '/': () => p.d(x1, R.y, R.x, yb), '×': () => { const s = R.w - 1; p.d(R.x, m - (s >> 1), R.x + s - t + 1, m + (s >> 1)); p.d(R.x + s - t + 1, m - (s >> 1), R.x, m + (s >> 1)); },
      '!': () => { p.v(c, R.y, R.h - 2 * t - 1); p.rect(c, y1, t, t); }, '?': () => { T(); RU(); p.h(c, m, R.w - c); p.v(c, m, Math.max(1, R.h - (m - R.y) - 2 * t - 1)); p.rect(c, y1, t, t); },
    };
    const N = { '.': () => p.rect(0, y1, t + (t > 1 ? 0 : 1), t + (t > 1 ? 0 : 1)), ',': () => { p.rect(0, y1, t + 1, t); p.rect(0, y1 + t, t, 1); }, ':': () => { p.rect(0, m - t, t + (t > 1 ? 0 : 1), t + (t > 1 ? 0 : 1)); p.rect(0, y1 - (t > 1 ? 0 : 1), t + (t > 1 ? 0 : 1), t + (t > 1 ? 0 : 1)); }, '·': () => p.rect(0, m, t + (t > 1 ? 0 : 1), t + (t > 1 ? 0 : 1)) };
    const u = ch.toUpperCase();
    if (N[u]) { G.w = t + 1; G.d = new Uint8Array(G.w * H); const q = pen(G, t); p.rect = q.rect; N[u](); return G; }
    if (D[u]) D[u](); else p.rect(R.x, y1, R.w, t);
    return G;
  }

  const memo = new Map();
  function glyph(ch, o) {
    const key = ch + o.H + '.' + o.W + '.' + o.t;
    if (!memo.has(key)) { const c = ch.charCodeAt(0); memo.set(key, c >= 0xAC00 && c <= 0xD7A3 ? hangul(ch, o) : latin(ch, o)); }
    return memo.get(key);
  }

  /* 줄 단위 조판. PX.typeset과 같은 모양({cells, cols, rows, chars})을 돌려준다.
     opt: H 글자 상자 높이(칸) · W 너비 · t 획 굵기 · track 글자 사이 · space 낱말 사이 · lead 줄 사이 */
  function typeset(lines, opt = {}) {
    const t = opt.t || 1, H = opt.H || (t > 1 ? 21 : 13), o = { t, H, W: opt.W || H - (t > 1 ? 2 : 1) };
    const track = opt.track ?? (t > 1 ? 2 : 1), space = opt.space ?? Math.round(H * .38), lead = opt.lead ?? Math.round(H * .3), cells = [];
    let cols = 0, y = 0, ci = 0;
    for (const line of [].concat(lines)) {
      let x = 0;
      for (const ch of line) {
        if (ch === ' ') { x += space; continue; }
        const g = glyph(ch, o);
        for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.d[j * g.w + i]) cells.push({ x: x + i, y: y + j, ch: ci, glyph: ch });
        x += g.w + track; ci++;
      }
      cols = Math.max(cols, x - track); y += H + lead;
    }
    return { cells, cols, rows: y - lead, chars: ci, H };
  }

  /* 비교용: 웹폰트(Galmuri11)를 고유 크기 12px로 떠서 같은 모양으로 돌려준다. 글꼴이 로드된 뒤에만 쓴다. */
  const raster = new Map();
  function fromFont(lines, { family = 'LAND Galmuri', weight = 400, px = 12, space = 4, lead = 3 } = {}) {
    const cv = fromFont.cv || (fromFont.cv = Object.assign(document.createElement('canvas'), { width: 40, height: 28 })), ctx = cv.getContext('2d', { willReadFrequently: true }), cells = [];
    let cols = 0, y = 0, ci = 0;
    for (const line of [].concat(lines)) {
      let x = 0;
      for (const ch of line) {
        if (ch === ' ') { x += space; continue; }
        const key = family + weight + ch;
        if (!raster.has(key)) {
          ctx.clearRect(0, 0, 40, 28); ctx.font = `${weight} ${px}px "${family}"`; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#000';
          const adv = Math.round(ctx.measureText(ch).width); ctx.fillText(ch, 2, 14);
          const d = ctx.getImageData(0, 0, 40, 28).data, pts = [];
          for (let j = 3; j < 16; j++) for (let i = 0; i < adv; i++) if (d[(j * 40 + i + 2) * 4 + 3] > 127) pts.push([i, j - 3]);
          raster.set(key, { adv, pts });
        }
        const g = raster.get(key);
        for (const [i, j] of g.pts) cells.push({ x: x + i, y: y + j, ch: ci, glyph: ch });
        x += g.adv; ci++;
      }
      cols = Math.max(cols, x - 1); y += 12 + lead;
    }
    return { cells, cols, rows: y - lead, chars: ci, H: 12 };
  }

  /* 캔버스에 찍기. paint(cell) → 색 | null. cell = 한 칸의 화면 크기(px), gap = 칸 사이 틈 */
  function draw(canvas, T, cell, paint, gap = 0) {
    const k = Math.min(3, Math.ceil(window.devicePixelRatio || 1)), ctx = canvas.getContext('2d'), W = Math.max(1, T.cols * cell), Hh = Math.max(1, T.rows * cell);
    if (canvas.width !== W * k || canvas.height !== Hh * k) { canvas.width = W * k; canvas.height = Hh * k; canvas.style.width = W + 'px'; canvas.style.height = Hh + 'px'; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fn = typeof paint === 'function' ? paint : () => paint;
    for (const c of T.cells) { const col = fn(c); if (!col) continue; ctx.fillStyle = col; ctx.fillRect(c.x * cell * k, c.y * cell * k, (cell - gap) * k, (cell - gap) * k); }
  }

  return { typeset, fromFont, draw, glyph };
})();
