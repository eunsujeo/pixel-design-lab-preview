/* scenes.js — 네 장면. 좌표와 색은 모두 여기서 손으로 정했다. */
window.SCENES = (() => {
  'use strict';
  const { hex: H, mix, clamp, bayer, rng, hash, ridge } = PX;
  const pal = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, H(v)]));
  const stops = a => a.map(([p, c]) => [p, H(c)]);

  const CAT = ['.....#.#.', '.....###.', '.....####', '...#####.', '..######.', '..######.', '#.######.', '.#######.'];

  /* ══════════ 새벽 호숫가 ══════════ */
  function hero() {
    const SKY = stops([[0, '#0f0c29'], [.26, '#19143f'], [.48, '#281a5a'], [.64, '#41236f'], [.76, '#6b2d78'], [.84, '#a8416f'], [.9, '#de6a59'], [.95, '#f5a655'], [1, '#fbd883']]);
    const c = pal({ deep: '#0d0a24', s1: '#4b3d85', s2: '#9d8fd0', s3: '#fff1c9', moon: '#fdeec0', far: '#5a2f73', mid: '#3a2264', hill: '#1c1442', hillTop: '#33266b',
      glass: '#eaf3a0', glassD: '#b9d86a', leafD: '#2f6b43', leafL: '#69b052', bridge: '#1f1747', bridgeTop: '#3f327c', car: '#352a6b', roof: '#5446a0', win: '#ffd06a', head: '#fff6d6', beam: '#f7c66b',
      b0: '#171037', b1: '#1f1747', b2: '#281d55', winDim: '#b0703f', pink: '#ff5c9d', cyan: '#44e0d0', amber: '#ffb347', cloud: '#7d3577', cloudLit: '#d2607a', reed: '#0d0a24', eye: '#ffd06a' });
    const mine = [];   // 방문자가 찍은 별 (하늘 비율 좌표)

    return {
      mine,
      scale: (w, h) => (w >= 1800 && h >= 1000) ? 5 : (w >= 1100 && h >= 800) ? 4 : 3,

      layout(buf, env) {
        const { w, h } = buf, hz = env.hz = Math.round(h * .74), r = rng(7);
        buf.bands(0, hz, SKY);
        env.sky = buf.d.slice(0, hz * w);
        env.stars = Array.from({ length: w * hz / 210 | 0 }, () => ({ x: r() * w | 0, y: Math.pow(r(), 1.5) * hz * .74 | 0, k: r(), ph: r() * 60 | 0 }));
        env.far = ridge(w, rng(11), h * .04 | 0, h * .135 | 0);
        env.mid = ridge(w, rng(29), h * .012 | 0, h * .075 | 0);
        env.moon = { x: Math.round(w * (w < h ? .86 : .845)), y: Math.round(w < h ? 9 * 3 : hz * .27), r: w < 200 ? 5 : 7 };

        // 왼쪽 언덕과 온실
        const hillH = clamp(Math.round(h * .062), 9, 16), hc = w * .11, hr = w * .25;
        env.hill = x => Math.max(0, Math.round(hillH * (1 - ((x - hc) / hr) ** 2)));
        const gw = w < 200 ? 22 : 30, gx = Math.max(2, Math.round(hc - gw / 2));
        env.gh = { x: gx, w: gw, base: hz - Math.min(env.hill(gx), env.hill(gx + gw - 1)), plants: Array.from({ length: gw }, () => 2 + (r() * 5 | 0)) };

        // 다리
        env.bx0 = Math.round(w * .30); env.bx1 = Math.round(w * .72); env.deck = hz - 8;
        env.cars = w > 200 ? 4 : 2;

        // 골목 마을
        const tx0 = env.tx0 = Math.round(w * .70), base = hz - 2, signs = [c.pink, c.cyan, c.amber];
        env.town = []; env.lights = [];
        for (let x = tx0, i = 0; x < w; i++) {
          const bw = 7 + (r() * 8 | 0), bh = 9 + (r() * (i % 3 === 1 ? (w < 200 ? 15 : 30) : 17) | 0), b = { x, w: bw, top: base - bh, tone: [c.b0, c.b1, c.b2][i % 3], win: [], roof: r() };
          for (let wy = b.top + 3; wy < base - 3; wy += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 3) {
            const k = r(); if (k < .3) b.win.push({ x: wx, y: wy, c: k < .19 ? c.win : c.winDim });
            if (k < .06) env.lights.push({ x: wx, y: wy, c: c.win, len: 7 });
          }
          if (bh > 13 && i % 2 === 0) { b.sign = { x: x + bw - 2, y: b.top + 4, c: signs[(i >> 1) % 3] }; env.lights.push({ x: b.sign.x, y: b.sign.y + 6, c: b.sign.c, len: 22, w: 2 }); }
          env.town.push(b); x += bw;
        }
        for (let i = 4; i < gw - 3; i += 7) env.lights.push({ x: gx + i, y: env.gh.base - 6, c: c.glass, len: 12, w: 2 });

        // 물가 갈대
        env.fg = x => 2 + Math.round(4.5 * (.5 + .5 * Math.cos(x / (w - 1) * Math.PI * 2)));
        env.reeds = [];
        for (let i = 0; i < w * .09; i++) { const side = i & 1, x = Math.round((side ? w - 1 - r() * w * .17 : r() * w * .17)); env.reeds.push({ x, n: 6 + (r() * r() * 26 | 0), lean: r() < .5 ? -1 : 1, head: r() < .35 }); }

        // 풍경 위 이름표가 붙을 자리 (논리 좌표)
        env.pins = { g: [gx + gw / 2, hz], t: [(env.bx0 + env.bx1) / 2, hz], a: [tx0 + (w - tx0) / 2, hz] };
      },

      draw(buf, t, env) {
        const { w, h, d } = buf, { hz } = env;
        d.set(env.sky);

        const A = this.avoid;
        for (const s of env.stars) {
          if (A && s.k > .5 && s.x > A.x0 && s.x < A.x1 && s.y > A.y0 && s.y < A.y1) continue;
          if (s.k > .9) { const on = (t + s.ph) % 60 < 44; buf.set(s.x, s.y, c.s3); if (on) { buf.set(s.x - 1, s.y, c.s2); buf.set(s.x + 1, s.y, c.s2); buf.set(s.x, s.y - 1, c.s2); buf.set(s.x, s.y + 1, c.s2); } }
          else buf.set(s.x, s.y, s.k > .55 ? c.s2 : c.s1);
        }
        for (const m of mine) { const x = m.x * w | 0, y = m.y * hz | 0, big = (t + m.ph) % 30 < 24; buf.set(x, y, c.s3); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) buf.set(x + i, y + j, big ? c.s3 : c.s2); if (big) for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) buf.set(x + i, y + j, c.s2); }

        // 그믐달
        const M = env.moon;
        for (let j = -M.r; j <= M.r; j++) for (let i = -M.r; i <= M.r; i++)
          if (i * i + j * j <= M.r * M.r + 1 && (i - M.r * .45) ** 2 + (j + M.r * .3) ** 2 > (M.r - .6) ** 2) buf.set(M.x + i, M.y + j, c.moon);

        // 아래에서 빛을 받는 납작한 구름
        const drift = t / 50 | 0;
        for (const [fx, fy, len] of [[.2, .815, 30], [.56, .86, 40], [.93, .8, 26]]) {
          const x = ((fx * w + drift) % (w + 60)) - 20 | 0, y = fy * hz | 0;
          buf.rect(x + 9, y - 3, len - 20, 1, c.cloud); buf.rect(x + 4, y - 2, len - 9, 1, c.cloud); buf.rect(x, y - 1, len, 1, c.cloud); buf.rect(x + 3, y, len - 5, 1, c.cloudLit);
        }

        for (let x = 0; x < w; x++) buf.rect(x, hz - env.far[x], 1, env.far[x], c.far);
        for (let x = 0; x < w; x++) buf.rect(x, hz - env.mid[x], 1, env.mid[x], c.mid);

        // 다리
        const { bx0, bx1, deck } = env;
        for (let x = bx0 + 9; x < bx1; x += 20) { buf.rect(x, deck + 2, 3, 6, c.bridge); buf.rect(x - 2, deck + 2, 7, 1, c.bridge); buf.rect(x - 1, deck + 3, 5, 1, c.bridge); }
        buf.rect(bx0, deck, bx1 - bx0, 2, c.bridge); buf.rect(bx0, deck, bx1 - bx0, 1, c.bridgeTop);

        // 기차: 다리 위를 천천히 건넌다
        const len = 17 + env.cars * 27, span = (bx1 - bx0) + len + 50, nose = bx0 - 8 + ((t * .42 + (bx1 - bx0 + len) / 2 + 8) % span) | 0, lit = [];
        const put = (x, y, ww, hh, col) => { const a = Math.max(x, bx0 - 3), b = Math.min(x + ww, bx1 + 3); if (b > a) buf.rect(a, y, b - a, hh, col); };
        put(nose - 15, deck - 5, 15, 5, c.car); put(nose - 15, deck - 6, 12, 1, c.roof); put(nose - 2, deck - 5, 2, 1, env.sky[(deck - 5) * w + clamp(nose, 0, w - 1)]);
        put(nose - 6, deck - 4, 2, 2, c.win); put(nose - 1, deck - 2, 1, 1, c.head);
        for (let i = 1; i < 13; i++) { const px = nose + i, half = i / 4 | 0; if (px > bx1 + 3) break; for (let j = -half; j <= half; j++) if (bayer(px, deck - 2 + j) < .6 * (1 - i / 13)) buf.set(px, deck - 2 + j, c.beam); }
        for (let k = 0; k < env.cars; k++) {
          const x = nose - 16 - 27 * (k + 1) + 1;
          put(x, deck - 5, 26, 5, c.car); put(x, deck - 6, 26, 1, c.roof);
          for (const o of [2, 5, 11, 14, 20, 23]) { put(x + o, deck - 4, 2, 2, c.win); if (x + o > bx0 && x + o < bx1) lit.push(x + o); }
        }

        // 언덕, 온실
        for (let x = 0; x < w * .37; x++) { const y = env.hill(x); if (y) { buf.rect(x, hz - y, 1, y, c.hill); buf.set(x, hz - y, c.hillTop); } }
        const g = env.gh, roofH = g.w < 30 ? 5 : 6, top = g.base - 9;
        buf.rect(g.x, top, g.w, g.base - top + 4, c.glass);
        for (let j = 0; j < roofH; j++) { const inset = (roofH - j) * 2; buf.rect(g.x + inset, top - roofH + j, g.w - inset * 2, 1, j ? c.glass : c.hill); }
        for (let i = 1; i < g.w - 1; i++) { const n = g.plants[i]; buf.rect(g.x + i, g.base - n, 1, n, c.leafD); buf.set(g.x + i, g.base - n, c.leafL); if (n > 4) buf.set(g.x + i, g.base - n + 2, c.leafL); }
        buf.rect(g.x, top + 4, g.w, 1, c.glassD);
        for (let i = 0; i <= g.w; i += 5) buf.rect(Math.min(g.x + i, g.x + g.w - 1), top, 1, 9, c.hill);
        buf.rect(g.x, top, g.w, 1, c.hill);
        for (let j = 1; j <= roofH; j++) { buf.set(g.x + j * 2, top - j, c.hill); buf.set(g.x + j * 2 + 1, top - j, c.hill); buf.set(g.x + g.w - 1 - j * 2, top - j, c.hill); buf.set(g.x + g.w - 2 - j * 2, top - j, c.hill); }
        for (let x = g.x; x < g.x + g.w; x++) { const y = env.hill(x); buf.rect(x, hz - y, 1, y, c.hill); }
        buf.sprite(Math.round(w * .262), hz - env.hill(Math.round(w * .262) + 4) - 8, CAT, { '#': c.hill });

        // 골목 마을
        buf.rect(env.tx0 - 3, hz - 2, w - env.tx0 + 3, 2, c.b0);
        for (const b of env.town) {
          buf.rect(b.x, b.top, b.w, hz - b.top, b.tone); buf.rect(b.x, b.top, b.w, 1, c.b2);
          if (b.roof < .3) buf.rect(b.x + 2, b.top - 5, 1, 5, c.b0); else if (b.roof < .55) { buf.rect(b.x + 1, b.top - 4, 4, 3, c.b0); buf.rect(b.x + 2, b.top - 1, 1, 1, c.b0); }
          for (const o of b.win) buf.rect(o.x, o.y, 1, 2, o.c);
          if (b.sign) { buf.rect(b.sign.x, b.sign.y, 2, 7, b.sign.c); buf.rect(b.sign.x, b.sign.y + ((t >> 3) % 2 ? 2 : 4), 2, 1, mix(b.sign.c, c.s3, .6)); }
        }

        // 물: 위 풍경을 눌러 비추고, 줄마다 조금씩 어긋나게 한다
        const wh = h - hz, top0 = SKY[0][1];
        for (let y = hz; y < h; y++) {
          const dd = y - hz, sy = hz - 1 - Math.floor(dd * 1.75), k = .34 + .44 * dd / wh, row = y * w;
          const wob = dd < 2 ? 0 : hash(dd, t >> 2) % 5 === 0 ? 1 : hash(dd + 97, t >> 3) % 6 === 0 ? -1 : 0;
          for (let x = 0; x < w; x++) d[row + x] = mix(sy >= 0 ? d[sy * w + clamp(x + wob, 0, w - 1)] : top0, c.deep, k);
        }
        const streak = (x, y0, col, n, ww = 1) => {
          for (let i = 0; i < n; i++) {
            const y = y0 + i; if (y >= h || hash(x * 3 + i, t >> 3) % 3 === 0) continue;
            const dx = hash(i, (t >> 2) + x) % 4 === 0 ? 1 : 0;
            for (let j = 0; j < ww; j++) { const p = y * w + clamp(x + dx + j, 0, w - 1); d[p] = mix(d[p], col, .85 * (1 - i / n)); }
          }
        };
        for (const L of env.lights) streak(L.x, hz + ((hz - L.y) / 1.75 | 0) + 1, L.c, L.len, L.w);
        for (const x of lit) streak(x, hz + 5, c.win, 6);
        for (let i = 3; i < wh - 6; i++) {   // 달빛 길
          const k = hash(i, t >> 3); if (k % 3) continue;
          const ww = 1 + (k >> 4) % (2 + (i >> 3)), x0 = M.x - (ww >> 1) + (k >> 8) % 3 - 1;
          for (let j = 0; j < ww; j++) { const p = (hz + i) * w + clamp(x0 + j, 0, w - 1); d[p] = mix(d[p], c.moon, .55 - .35 * i / wh); }
        }
        for (const m of mine) { const y = hz + ((hz - m.y * hz) / 1.75 | 0); if (y < h - 2 && (t >> 2) % 3) buf.set((m.x * w | 0) + (hash(y, t >> 3) % 2), y, mix(c.deep, c.s3, .7)); }

        // 앞쪽 물가
        for (const R of env.reeds) { const y1 = h - env.fg(R.x), y0 = y1 - R.n; buf.rect(R.x, y0 + 2, 1, R.n, c.reed); buf.set(R.x + R.lean, y0 + 1, c.reed); buf.set(R.x + R.lean, y0, c.reed); if (R.head) buf.rect(R.x - (R.lean > 0 ? 1 : 0), y0 + 3, 2, 4, c.reed); }
        for (let x = 0; x < w; x++) { const f = env.fg(x); buf.rect(x, h - f, 1, f, c.deep); }
      },
    };
  }

  /* ══════════ 01 온실: 네 가지 녹색 ══════════ */
  function leaves() {
    const P = ['#12291f', '#2e6a44', '#62ab52', '#cdea6e'].map(H);
    const state = { n: 4 };
    // [층(0 뒤, 1 앞), 밑동 x, 밑동 y, 각도°, 길이, 반너비, 휨] — 창 크기에 대한 비율
    const L = [
      [0, .50, 1.03, -90, .86, .10, .03], [0, .47, 1.03, -119, .60, .105, -.2], [0, .53, 1.03, -61, .60, .105, .2],
      [1, .44, 1.07, -150, .40, .085, -.34], [1, .56, 1.07, -30, .40, .085, .34],
      [1, .48, 1.06, -106, .47, .115, -.14], [1, .53, 1.06, -73, .51, .115, .17],
    ];
    const VINES = [[.17, .3], [.3, .12], [.72, .2], [.86, .33]];   // 위에서 늘어진 덩굴 [x, 길이]
    const prof = u => Math.pow(Math.sin(Math.PI * Math.pow(u, .78)), .72);
    // 잎의 중심선 위 한 점과 그 자리의 법선
    const spine = (l, w, h, u, da = 0) => {
      const a = (l[3] + da) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), LL = l[4] * h, bend = l[6];
      let tx = cs - sn * 2 * bend * u, ty = sn + cs * 2 * bend * u; const tl = Math.hypot(tx, ty);
      return [l[1] * w + cs * LL * u - sn * bend * LL * u * u, l[2] * h + sn * LL * u + cs * bend * LL * u * u, -ty / tl, tx / tl];
    };
    return {
      state,
      scale: w => Math.max(2, Math.round(w / 86)),
      layout(buf, env) {
        const { w, h } = buf, R = w / 2;
        env.id = new Uint8Array(w * h); env.lit = new Uint8Array(w * h); env.rib = new Uint8Array(w * h);
        env.mask = new Uint8Array(w * h);   // 아치 창: 0 바깥, 1 유리, 2 창틀
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const dx = x + .5 - R, dy = Math.min(0, y + .5 - R), q = dx * dx + dy * dy;
          env.mask[y * w + x] = q > R * R ? 0 : (q > (R - 2) ** 2 || y >= h - 2 || x < 2 || x >= w - 2) ? 2 : 1;
        }
        env.spring = Math.round(R);
        const at = (i, u, side) => { const [x, y, nx, ny] = spine(L[i], w, h, u); return [x + nx * L[i][5] * h * prof(u) * side, y + ny * L[i][5] * h * prof(u) * side]; };
        env.notes = { back: at(0, .6, 0), light: at(6, .8, -.5), front: at(5, .33, .95) };
      },
      draw(buf, t, env) {
        const { w, h, d } = buf, { id, lit, rib, mask } = env, n = state.n;
        id.fill(0); rib.fill(0);
        L.forEach((l, li) => {
          const da = Math.sin(t / 14 + li * 1.9) * (l[0] ? 1.5 : .7), LL = l[4] * h, WW = l[5] * h, N = Math.ceil(LL * 2.4);
          for (let i = 0; i <= N; i++) {
            const u = i / N, [bx, by, nx, ny] = spine(l, w, h, u, da), hw = WW * prof(u), side = nx * -.7 + ny * -.7 > 0 ? 1 : -1;
            for (let v = -hw; v <= hw; v += .5) {
              const X = Math.floor(bx + nx * v), Y = Math.floor(by + ny * v); if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
              id[Y * w + X] = li + 1; lit[Y * w + X] = v * side > .4 ? 1 : 0; rib[Y * w + X] = 0;
            }
          }
          for (let i = 0; i <= N * .93; i++) { const [bx, by] = spine(l, w, h, i / N, da), X = Math.floor(bx), Y = Math.floor(by); if (X >= 0 && Y >= 0 && X < w && Y < h && id[Y * w + X] === li + 1) rib[Y * w + X] = 1; }
        });
        VINES.forEach(([fx, len], k) => {
          const x = Math.round(fx * w), v = L.length + 1 + k;
          for (let y = 2; y < len * h; y++) { id[y * w + x] = v; if (y % 5 === 2) { const sgn = (y / 5 | 0) % 2 ? 1 : -1; for (const [i, j] of [[1, 0], [2, 0], [1, 1], [2, 1], [3, 1]]) id[(y + j) * w + x + i * sgn] = v; } }
        });
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const p = y * w + x, m = mask[p];
          if (!m) { d[p] = 0; continue; }
          if (m === 2) { d[p] = P[0]; continue; }
          const i = id[p]; let col = P[0];
          if (i) {
            const leaf = i <= L.length, front = leaf && L[i - 1][0];
            col = n < 3 ? P[1] : front ? (n > 3 && lit[p] ? P[3] : P[2]) : P[1];
            if (n >= 3 && leaf) {
              const edge = (x > 0 && id[p - 1] < i) || (x < w - 1 && id[p + 1] < i) || (y > 0 && id[p - w] < i) || (y < h - 1 && id[p + w] < i);
              if (edge) col = P[0]; else if (rib[p]) col = front ? P[1] : P[0];
            }
          }
          d[p] = col;
        }
        // 창살
        const cx = w >> 1;
        for (let y = 2; y < h - 2; y++) if (mask[y * w + cx]) d[y * w + cx] = P[0];
        for (const y of [env.spring, env.spring + ((h - env.spring) >> 1)]) for (let x = 2; x < w - 2; x++) if (mask[y * w + x]) d[y * w + x] = P[0];
      },
    };
  }

  /* ══════════ 01′ 온실 띠: 긴 유리벽 ══════════ */
  function garden() {
    const P = ['#12291f', '#2e6a44', '#62ab52', '#cdea6e'].map(H), GL = H('#183628');
    const L = [[0, 0, 1.04, -90, .9, .11, .03], [0, -.03, 1.04, -121, .62, .11, -.2], [0, .03, 1.04, -59, .62, .11, .2],
      [1, -.07, 1.08, -152, .42, .09, -.34], [1, .07, 1.08, -28, .42, .09, .34], [1, -.02, 1.07, -107, .5, .12, -.14], [1, .03, 1.07, -72, .54, .12, .17]];
    const prof = u => Math.pow(Math.sin(Math.PI * Math.pow(u, .78)), .72);
    return {
      scale: (w, h) => h >= 420 ? 4 : h >= 170 ? 3 : 2,
      layout(buf, env) {
        const { w, h } = buf, r = rng(23), pitch = Math.max(34, Math.round(h * .78)), n = Math.ceil(w / pitch) + 1;
        env.id = new Uint8Array(w * h); env.lit = new Uint8Array(w * h); env.rib = new Uint8Array(w * h);
        env.plants = Array.from({ length: n }, (_, k) => ({ x: Math.round((k + .35 + r() * .3) * pitch - pitch * .2), s: .72 + r() * .3, ph: r() * 9 }));
        env.pane = Math.max(18, Math.round(h * .46));
        env.vines = Array.from({ length: Math.ceil(w / 46) }, (_, k) => ({ x: Math.round((k + .2 + r() * .6) * 46), len: .14 + r() * .26 }));
      },
      draw(buf, t, env) {
        const { w, h, d } = buf, { id, lit, rib } = env;
        id.fill(0); rib.fill(0);
        env.plants.forEach((pl, pi) => L.forEach((l, li) => {
          const da = Math.sin(t / 14 + li * 1.9 + pl.ph) * (l[0] ? 1.5 : .7), a = (l[3] + da) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), hh = h * pl.s, LL = l[4] * hh, WW = l[5] * hh, bend = l[6], N = Math.ceil(LL * 2.4), key = (pi * 8 + li + 1) & 255 || 1;
          const sp = u => { let tx = cs - sn * 2 * bend * u, ty = sn + cs * 2 * bend * u; const tl = Math.hypot(tx, ty); return [pl.x + l[1] * hh + cs * LL * u - sn * bend * LL * u * u, (l[2] - 1) * hh + h + sn * LL * u + cs * bend * LL * u * u, -ty / tl, tx / tl]; };
          for (let i = 0; i <= N; i++) {
            const u = i / N, [bx, by, nx, ny] = sp(u), hw = WW * prof(u), side = nx * -.7 + ny * -.7 > 0 ? 1 : -1;
            for (let v = -hw; v <= hw; v += .5) { const X = Math.floor(bx + nx * v), Y = Math.floor(by + ny * v); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; id[Y * w + X] = key; lit[Y * w + X] = (l[0] ? 2 : 0) | (v * side > .4 ? 1 : 0); rib[Y * w + X] = 0; }
          }
          for (let i = 0; i <= N * .93; i++) { const [bx, by] = sp(i / N), X = Math.floor(bx), Y = Math.floor(by); if (X >= 0 && Y >= 0 && X < w && Y < h && id[Y * w + X] === key) rib[Y * w + X] = 1; }
        }));
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const p = y * w + x, i = id[p]; let col = bayer(x, y) < .16 - y / h * .2 ? GL : P[0];
          if (i) {
            const front = lit[p] & 2; col = front ? (lit[p] & 1 ? P[3] : P[2]) : P[1];
            const edge = (x > 0 && id[p - 1] !== i && (id[p - 1] < i)) || (x < w - 1 && id[p + 1] !== i && id[p + 1] < i) || (y > 0 && id[p - w] < i) || (y < h - 1 && id[p + w] < i);
            if (edge) col = P[0]; else if (rib[p]) col = front ? P[1] : P[0];
          }
          d[p] = col;
        }
        for (const v of env.vines) for (let y = 0; y < v.len * h; y++) { buf.set(v.x, y, P[1]); if (y % 5 === 2) { const sgn = (y / 5 | 0) % 2 ? 1 : -1; for (const [i, j] of [[1, 0], [2, 0], [1, 1], [2, 1], [3, 1]]) buf.set(v.x + i * sgn, y + j, P[(v.x + y) % 7 ? 1 : 2]); } }
        // 유리벽의 창살
        for (let x = env.pane >> 1; x < w; x += env.pane) buf.rect(x, 0, 1, h, P[0]);
        buf.rect(0, Math.round(h * .3), w, 1, P[0]); buf.rect(0, h - 2, w, 2, P[0]);
      },
    };
  }

  /* ══════════ 02 밤 기차: 창문 간격 ══════════ */
  function train(opt = {}) {
    const SKY = stops([[0, '#0f0c29'], [.34, '#17123a'], [.6, '#231752'], [.82, '#35206a'], [1, '#4a2674']]);
    const c = pal({ s1: '#4b3d85', s2: '#9d8fd0', s3: '#fff1c9', far: '#2b1a5c', near: '#1d1446', ground: '#0c0a20', rail: '#5446a0', tie: '#1e1745', body: '#2f2460', skirt: '#221a4a', stripe: '#7461b8', roof: '#463a80',
      winT: '#fff0b8', win: '#ffd06a', winB: '#f0a850', head: '#7a4a2e', bogie: '#07061a', glow: '#a8683c', beam: '#f7c66b', lamp: '#fff6d6', pole: '#0a0820', house: '#ffb347' });
    const EVEN = [7, 19, 31, 43, 55, 67], PAIR = [9, 17, 33, 41, 57, 65];
    const state = { mode: 'pair', k: 1, p: 0 }, auto = !!opt.auto;
    const pong = (i, n) => { i = ((i % (2 * n)) + 2 * n) % (2 * n); return i < n ? i : 2 * n - 1 - i; };   // 끝에서 되돌아 이어지는 능선
    return {
      state,
      scale: w => w >= 1100 ? 4 : 3,
      layout(buf, env) {
        const { w, h } = buf, gy = env.gy = h - Math.max(14, Math.round(h * .17)), r = rng(5);
        buf.bands(0, gy, SKY); env.sky = buf.d.slice(0, gy * w);
        env.stars = Array.from({ length: w * gy / 170 | 0 }, () => ({ x: r() * w | 0, y: Math.pow(r(), 1.4) * gy * .7 | 0, k: r(), ph: r() * 60 | 0 }));
        env.far = ridge(w * 2, rng(41), gy * .1 | 0, gy * .36 | 0); env.near = ridge(w * 2, rng(53), gy * .03 | 0, gy * .17 | 0);
        env.seat = Array.from({ length: 64 }, () => r());
      },
      draw(buf, t, env) {
        const { w, h, d } = buf, { gy } = env, p = state.p;
        state.k = clamp(state.k + (state.mode === 'pair' ? .25 : -.25), 0, 1);
        d.set(env.sky);
        for (const s of env.stars) { if (s.k > .92 && (t + s.ph) % 60 < 40) { buf.set(s.x - 1, s.y, c.s2); buf.set(s.x + 1, s.y, c.s2); buf.set(s.x, s.y - 1, c.s2); buf.set(s.x, s.y + 1, c.s2); } buf.set(s.x, s.y, s.k > .92 ? c.s3 : s.k > .5 ? c.s2 : c.s1); }
        const o1 = auto ? t >> 2 : p * 14 | 0, o2 = auto ? t >> 1 : p * 34 | 0, N = w * 2, at = (a, i) => a[auto ? pong(i, N) : clamp(i, 0, N - 1)];
        for (let x = 0; x < w; x++) { const a = at(env.far, x + o1), b = at(env.near, x + o2); buf.rect(x, gy - a, 1, a, c.far); buf.rect(x, gy - b, 1, b, c.near); }
        const hx = auto ? w - 1 - (o2 % (w + 40)) : (w * .78 - o2 | 0); buf.rect(hx, gy - at(env.near, hx + o2) - 2, 2, 2, c.house);

        buf.rect(0, gy, w, h - gy, c.ground);
        for (let x = -(auto ? t * 2 : p * 90 | 0) % 4; x < w; x += 4) buf.rect(x, gy + 1, 2, 1, c.tie);
        buf.rect(0, gy, w, 1, c.rail);

        // 기차. 스크롤에 따라 앞으로 나아간다
        const top = gy - 23, nose = auto ? Math.round(Math.max(w * .64, 118)) : Math.round(Math.max(w * .5, 156) + p * Math.max(w * .5, 80));
        const car = x => {
          buf.rect(x, top, 80, 21, c.body); buf.rect(x + 1, top - 2, 78, 2, c.roof); buf.rect(x + 3, top - 3, 74, 1, c.roof);
          buf.rect(x, top + 14, 80, 7, c.skirt); buf.rect(x, top + 13, 80, 1, c.stripe);
          buf.rect(x + 8, top + 21, 16, 2, c.bogie); buf.rect(x + 56, top + 21, 16, 2, c.bogie);
          for (let i = 0; i < 6; i++) {
            const wx = x + Math.round(EVEN[i] + (PAIR[i] - EVEN[i]) * state.k);
            buf.rect(wx, top + 3, 6, 8, c.win); buf.rect(wx, top + 3, 6, 2, c.winT); buf.rect(wx, top + 10, 6, 1, c.winB);
            if (env.seat[(x * 7 + i * 13 & 63)] < .34) { buf.rect(wx + 2, top + 7, 2, 2, c.head); buf.rect(wx + 1, top + 9, 4, 2, c.head); }
            buf.rect(wx, gy, 6, 1, c.win); buf.dots(wx - 1, gy + 1, 8, 4, c.glow, (i, j) => .7 - j * .2);
          }
        };
        // 기관차
        const lx = nose - 56;
        buf.rect(lx, top, 56, 21, c.body); buf.rect(lx + 1, top - 2, 44, 2, c.roof);
        for (let j = 0; j < 10; j++) buf.rect(nose - 10 + j, top + j, 10 - j, 1, env.sky[clamp(top + j, 0, gy - 1) * w]);
        for (let j = 0; j < 10; j++) buf.rect(nose - 10 + j, top + j, 10 - j, 1, d[(top + j) * w + clamp(nose + 2, 0, w - 1)]);
        buf.rect(lx, top + 14, 56, 7, c.skirt); buf.rect(lx, top + 13, 56, 1, c.stripe);
        buf.rect(lx + 30, top + 3, 12, 8, c.win); buf.rect(lx + 30, top + 3, 12, 2, c.winT); buf.rect(lx + 35, top + 7, 3, 4, c.head);
        buf.rect(lx + 6, top + 3, 6, 8, c.skirt);
        buf.rect(lx + 6, top + 21, 16, 2, c.bogie); buf.rect(lx + 34, top + 21, 16, 2, c.bogie);
        buf.rect(nose - 3, top + 15, 3, 3, c.lamp);
        for (let i = 0; i < 72; i++) {
          const x = nose + i; if (x >= w) break;
          for (let y = top + 16 - (i / 14 | 0); y <= Math.min(gy - 1, top + 17 + (i / 4 | 0)); y++) if (bayer(x, y) < .8 * Math.pow(1 - i / 72, 1.6)) buf.set(x, y, c.beam);
          if (bayer(x, gy) < 1 - i / 80) buf.set(x, gy, c.winB);
        }
        for (let k = 0, x = lx - 82; x > -82; k++, x -= 82) { car(x); buf.rect(x + 80, top + 16, 2, 2, c.bogie); }

        // 앞을 스쳐 가는 전신주
        const gap = 104, off = (auto ? t * 3 : p * 150 | 0) % gap, ptop = Math.max(4, gy - 58);
        for (let x = -off - gap; x < w + gap; x += gap) {
          buf.rect(x, ptop, 2, h - ptop, c.pole); buf.rect(x - 4, ptop + 3, 10, 1, c.pole); buf.rect(x - 4, ptop + 2, 1, 1, c.pole); buf.rect(x + 5, ptop + 2, 1, 1, c.pole);
          for (let i = 0; i < gap; i++) { const u = i / gap, sag = Math.round(7 * 4 * u * (1 - u)); buf.set(x + 1 + i, ptop + 3 + sag, c.pole); buf.set(x + 1 + i, ptop + 8 + sag, c.pole); }
        }
      },
    };
  }

  /* ══════════ 03 골목: 반사 ══════════ */
  function alley(opt = {}) {
    const SIGN = { pink: H('#ff5c9d'), cyan: H('#44e0d0'), amber: H('#ffb347') };
    const c = pal({ wall: '#101c30', wallL: '#15253d', wallD: '#0c1626', trim: '#1b2e49', dark: '#081120', ground: '#0a1322', pipe: '#0a1424', shut: '#16273d', shutL: '#1f3550',
      warm: '#ffb347', warmL: '#ffd88a', warmD: '#b86f34', vm: '#17344d', vmL: '#c8f7f0', cyan: '#44e0d0', pink: '#ff5c9d', leafD: '#1c4a40', leafL: '#2f7d60', pot: '#2a2f4a', ripple: '#3d5c7c', cat: '#050b14', eye: '#ffd06a', wire: '#060c17' });
    const state = { sign: 'pink', mirror: 'broken', k: 1, box: null, gyCss: null, avoid: null };
    return {
      state,
      scale: w => w >= 1100 ? 4 : 3,
      layout(buf, env) {
        const { w, h } = buf, s = env.s, gy = env.gy = state.gyCss ? Math.round(state.gyCss / s) : Math.round(h * .6), r = rng(19), base = gy;
        const R = (o, m) => o && { x0: o.x / s - m, y0: o.y / s - m, x1: (o.x + o.w) / s + m, y1: (o.y + o.h) / s + m };
        const keep = [R(state.avoid, 1), R(state.box, 6)], free = (x, y, ww, hh) => !keep.some(k => k && x < k.x1 && x + ww > k.x0 && y < k.y1 && y + hh > k.y0);
        const wall = new PX.Buf(w, gy);
        wall.rect(0, 0, w, gy, c.wall);
        for (let y = 3; y < gy - 2; y += 4) for (let x = (y >> 2 & 1) * 5; x < w; x += 10) if (r() < .2) wall.rect(x, y, 4, 1, c.wallL);   // 벽돌 결
        for (const fx of [.385, .955]) { const x = Math.round(w * fx); wall.rect(x, 0, 2, gy, c.pipe); wall.rect(x + 2, 0, 1, gy, c.trim); for (let y = 10; y < gy; y += 22) wall.rect(x - 1, y, 5, 1, c.pipe); }
        for (let x = 0; x < w; x++) { const u = x / w, v = (u * 1.6) % 1; wall.set(x, 4 + Math.round(9 * 4 * u * (1 - u)), c.wire); wall.set(x, 2 + Math.round(5 * 4 * v * (1 - v)), c.wire); }

        // 위층 창과 실외기
        const win = (x, y, lit) => {
          if (!free(x - 3, y - 2, 26, 32)) return;
          wall.rect(x - 1, y - 1, 22, 26, c.dark); wall.rect(x, y, 20, 24, lit ? c.warm : c.wallD);
          if (lit) { wall.rect(x, y, 20, 3, c.warmL); wall.rect(x, y, 7, 24, c.warmD); wall.rect(x + 14, y + 15, 2, 9, c.leafD); wall.rect(x + 12, y + 13, 6, 3, c.leafD); wall.rect(x + 13, y + 11, 2, 2, c.leafD); }
          else { for (let i = 0; i < 9; i++) wall.rect(x + 3 + i, y + 14 - i, 2, 1, c.trim); }
          wall.rect(x + 9, y, 1, 24, c.dark); wall.rect(x, y + 11, 20, 1, c.dark); wall.rect(x - 3, y + 25, 26, 2, c.trim);
        };
        const uy = Math.round(gy * .15);
        win(Math.round(w * .5), uy, true); win(Math.round(w * .5) + 30, uy, false); win(Math.round(w * .79), uy, false);
        const ax = Math.round(w * .7), ay = uy + 12;
        if (free(ax, ay, 18, 14)) { wall.rect(ax, ay, 17, 11, c.trim); wall.rect(ax + 1, ay + 1, 15, 9, c.shut); for (let j = 0; j < 4; j++) wall.rect(ax + 2, ay + 2 + j * 2, 8, 1, c.dark); wall.rect(ax + 12, ay + 3, 3, 3, c.dark); wall.rect(ax + 2, ay + 11, 2, 2, c.pipe); wall.rect(ax + 13, ay + 11, 2, 2, c.pipe); }

        // 왼쪽: 셔터와 화분
        const sx = Math.round(w * .05), sw = clamp(Math.round(w * .2), 26, 60), sh = clamp(Math.round(gy * .26), 20, 32);
        if (free(sx - 2, base - sh - 5, sw + 4, sh + 5)) {
          wall.rect(sx - 1, base - sh - 2, sw + 2, sh + 2, c.dark); wall.rect(sx, base - sh, sw, sh, c.shut);
          for (let y = base - sh + 1; y < base; y += 3) wall.rect(sx, y, sw, 1, c.shutL);
          wall.rect(sx - 2, base - sh - 5, sw + 4, 3, c.trim);
        }
        const plant = (x, n) => { if (!free(x - 2, base - 22, 10, 22)) return; wall.rect(x, base - 5, 6, 5, c.pot); wall.rect(x - 1, base - 6, 8, 1, c.trim); for (let i = 0; i < n; i++) { const px = x + (r() * 7 | 0) - 1, ph = 3 + (r() * 9 | 0); wall.rect(px, base - 6 - ph, 1, ph, c.leafD); wall.rect(px + (r() < .5 ? 1 : -1), base - 6 - ph, 1, 2, c.leafL); wall.set(px, base - 7 - ph, c.leafL); } };
        plant(sx + sw + 5, 7); plant(sx + sw + 14, 4);
        // 따뜻한 창이 있는 문
        const dx = Math.round(w * .315);
        if (free(dx - 1, base - 31, 16, 31)) { wall.rect(dx - 1, base - 31, 16, 31, c.dark); wall.rect(dx, base - 30, 14, 30, c.shut); wall.rect(dx + 2, base - 27, 10, 9, c.warm); wall.rect(dx + 2, base - 27, 10, 2, c.warmL); wall.rect(dx + 6, base - 27, 1, 9, c.warmD); wall.rect(dx + 11, base - 13, 1, 2, c.warm); }
        // 오른쪽: 자판기, 세로 간판, 고양이
        const vx = Math.round(w * .885);
        if (free(vx, base - 31, 18, 31)) {
          wall.dots(vx - 6, base - 38, 30, 38, c.trim, (i, j) => .5 - Math.max(Math.abs(i - 15) / 30, (38 - j) / 90));
          wall.rect(vx, base - 31, 18, 31, c.vm); wall.rect(vx, base - 31, 18, 1, c.trim); wall.rect(vx + 2, base - 28, 14, 14, c.vmL);
          for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) wall.rect(vx + 3 + i * 3, base - 27 + j * 4, 2, 3, [c.pink, c.cyan, c.warm, c.vm][(i + j * 2 + (r() * 2 | 0)) % 4]);
          wall.rect(vx + 2, base - 12, 9, 2, c.dark); wall.rect(vx + 13, base - 12, 2, 4, c.cyan); wall.rect(vx + 3, base - 7, 12, 4, c.dark);
          wall.sprite(vx - 14, base - 8, CAT, { '#': c.cat }); wall.set(vx - 8, base - 6, c.eye);
        }
        const vs = Math.round(w * .955) - 9, vy = Math.round(gy * .46);
        if (free(vs, vy - 2, 9, 22)) {
          wall.rect(vs + 6, vy, 3, 1, c.pipe); wall.rect(vs, vy - 2, 6, 22, c.dark); wall.rect(vs + 1, vy - 1, 4, 20, c.cyan);
          for (let j = 0; j < 4; j++) { wall.rect(vs + 2, vy + 1 + j * 5, 2, 1, c.dark); wall.rect(vs + 1 + (j & 1) * 2, vy + 2 + j * 5, 2, 1, c.dark); wall.rect(vs + 2, vy + 3 + j * 5, 2, 1, c.dark); }
        }
        wall.rect(0, gy - 1, w, 1, c.dark);
        env.sign = opt.sign ? { x: sx, y: Math.max(3, base - sh - 13), w: sw, h: 7 } : null;
        env.wall = wall.d;
        env.pud = [[.17, .3, .13, .2], [.62, .34, .27, .26], [.92, .42, .1, .2]];   // 웅덩이 [x, y, rx, ry] 비율
        env.drops = Array.from({ length: 5 }, (_, i) => ({ x: r(), y: r(), ph: i * 17 }));
      },
      draw(buf, t, env) {
        const { w, h, d } = buf, { gy, s } = env, sc = SIGN[state.sign], gh = h - gy;
        state.k = clamp(state.k + (state.mirror === 'broken' ? .2 : -.2), 0, 1);
        d.set(env.wall);
        // 제목 간판에서 벽으로 번지는 빛
        const B = state.box ? { x: state.box.x / s, y: state.box.y / s, w: state.box.w / s, h: state.box.h / s } : env.sign;
        if (B) {
          const x = Math.round(B.x), y = Math.round(B.y), ww = Math.round(B.w), hh = Math.round(B.h), m = env.sign ? 9 : 16;
          const dim = (t >> 1) % 23 === 0 ? .15 : 0;
          const fall = (i, j) => 1 - Math.max(Math.max(m - i, i - ww - m, 0) / m, Math.max(m - j, j - hh - m, 0) / m);
          buf.dots(x - m, y - m, ww + m * 2, hh + m * 2, mix(c.wall, sc, .13), (i, j) => fall(i, j) * 1.3 - dim);
          buf.dots(x - m, y - m, ww + m * 2, hh + m * 2, mix(c.wall, sc, .28), (i, j) => fall(i, j) * 1.3 - .78 - dim);
          for (const px of [x + 6, x + ww - 8]) buf.rect(px, 0, 1, Math.max(0, y - 2), c.wire);
          buf.rect(x - 2, y + hh + 1, ww + 4, 1, c.pipe);
          if (env.sign) {   // 글자 대신 굵은 획 몇 개
            buf.rect(x - 1, y - 1, ww + 2, hh + 2, c.dark);
            for (let i = 2, k = 0; i < ww - 3; k++) { const n = [5, 3, 6, 2, 4][k % 5]; if ((t >> 1) % 23 || k % 3) buf.rect(x + i, y + 1, Math.min(n, ww - 2 - i), hh - 2, sc); i += n + 2; }
          }
        }
        // 젖은 바닥: 벽을 뒤집어 비추고, 줄을 끊고 어긋나게 한다
        const k = state.k;
        for (let y = gy; y < h; y++) {
          const dd = y - gy, sy = gy - 2 - Math.floor(dd * (env.sign ? 2 : 1.2)), row = y * w, fy = dd / gh;
          const gap = k > .5 && dd > 1 && hash(dd, 3) % (dd > gh * .45 ? 2 : 3) === 0;
          const off = dd > 1 ? Math.round(((hash(dd, t >> 3) % 7) - 3) * k * (.35 + fy)) : 0;
          for (let x = 0; x < w; x++) {
            let wet = 0;
            for (const [px, py, rx, ry] of env.pud) if (((x / w - px) / rx) ** 2 + ((fy - py) / ry) ** 2 < 1) { wet = 1; break; }
            const src = sy >= 0 ? d[sy * w + clamp(x + off, 0, w - 1)] : c.wall;
            // 어두운 벽은 거의 비치지 않고, 빛만 웅덩이에서 또렷해진다 — 웅덩이 외곽선은 그리지 않는다
            const bright = fy < .66 && Math.max(src & 255, src >>> 8 & 255, src >>> 16 & 255) > 96;
            d[row + x] = gap && !(wet && bright) ? c.ground : mix(src, c.ground, bright ? (wet ? .1 + .3 * fy : .5 + .35 * fy) : .72 + .2 * fy);
          }
        }
        for (const D of env.drops) {   // 잔물결
          const age = (t + D.ph) % 84; if (age > 9) continue;
          const cx = (D.x * .9 + .05) * w | 0, cy = gy + 4 + (D.y * (gh - 10) | 0), rr = 1 + (age >> 1);
          buf.rect(cx - rr - 1, cy, 2, 1, c.ripple); buf.rect(cx + rr, cy, 2, 1, c.ripple); if (age < 4) buf.set(cx, cy, c.vmL);
        }
      },
    };
  }

  /* 서비스 화면의 장면 띠: 어떤 크기의 상자에도 맞춰 그린다 */
  function strip(id) {
    const def = id === 'greenhouse' ? garden() : id === 'night-train' ? train({ auto: true }) : id === 'alley' ? alley({ sign: true }) : null;
    if (def) def.scale = (w, h) => h >= 420 ? 4 : h >= 170 ? 3 : 2;
    return def;
  }

  return { hero, leaves, train, alley, garden, strip };
})();
