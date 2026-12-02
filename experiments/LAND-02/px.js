/* px.js — 칸 단위로 그리는 작은 도구 모음
   모든 그림은 낮은 해상도의 버퍼에 한 칸씩 찍은 뒤 정수 배율로만 키운다. */
window.PX = (() => {
  'use strict';

  // #rrggbb → 캔버스 ImageData가 쓰는 32비트(ABGR) 값
  const hex = h => { const n = parseInt(h.slice(1), 16); return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | (n >>> 16)) >>> 0; };
  const mix = (a, b, t) => {
    const ar = a & 255, ag = a >>> 8 & 255, ab = a >>> 16 & 255;
    return (0xff000000 | (ab + ((b >>> 16 & 255) - ab) * t) << 16 | (ag + ((b >>> 8 & 255) - ag) * t) << 8 | (ar + ((b & 255) - ar) * t)) >>> 0;
  };
  const css = c => '#' + [c & 255, c >>> 8 & 255, c >>> 16 & 255].map(v => v.toString(16).padStart(2, '0')).join('');
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // 4×4 바이어 망점. 0~1 사이 문턱값을 돌려준다.
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bayer = (x, y) => (B4[((y & 3) << 2) | (x & 3)] + .5) / 16;

  // 고정 시드 난수: 같은 그림이 매번 같게 나온다.
  const rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };

  class Buf {
    constructor(w, h) { this.w = w; this.h = h; this.img = new ImageData(w, h); this.d = new Uint32Array(this.img.data.buffer); }
    set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    get(x, y) { return this.d[clamp(y, 0, this.h - 1) * this.w + clamp(x, 0, this.w - 1)]; }
    rect(x, y, w, h, c) {
      x = Math.round(x); y = Math.round(y);
      const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(this.w, x + Math.round(w)), y1 = Math.min(this.h, y + Math.round(h));
      for (let j = y0; j < y1; j++) this.d.fill(c, j * this.w + x0, j * this.w + Math.max(x0, x1));
    }
    // 밀도 f(0~1)만큼만 망점으로 찍는다.
    dots(x, y, w, h, c, f) {
      x = Math.round(x); y = Math.round(y);
      const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h), fn = typeof f === 'function' ? f : null;
      for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++)
        if (bayer(i, j) < (fn ? fn(i - x, j - y) : f)) this.d[j * this.w + i] = c;
    }
    // 세로 색 띠. 띠 사이는 망점으로 섞는다. stops = [[위치0~1, 색], …]
    bands(y0, y1, stops, flat = .22) {
      const n = y1 - y0;
      for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++) {
        const t = (y - y0) / Math.max(1, n - 1);
        let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
        const f = clamp(((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0]) - flat) / (1 - 2 * flat), 0, 1);
        const a = stops[i][1], b = stops[i + 1][1], row = y * this.w;
        for (let x = 0; x < this.w; x++) this.d[row + x] = bayer(x, y) < f ? b : a;
      }
    }
    // 문자열 비트맵. map의 글자만 찍는다.
    sprite(x, y, rows, map, flip) {
      for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
        const c = map[rows[j][flip ? rows[j].length - 1 - i : i]];
        if (c !== undefined) this.set(x + i, y + j, c);
      }
    }
  }

  // 능선: 일정한 기울기(1:1, 2:1, 3:1)의 구간을 이어 계단이 고른 실루엣을 만든다.
  function ridge(w, rand, min, max, start) {
    const out = new Int16Array(w); let h = start ?? (min + max) / 2 | 0, x = 0, dir = 1;
    while (x < w) {
      const run = 5 + (rand() * 20 | 0), slope = [1, 2, 2, 3][rand() * 4 | 0];
      for (let i = 0; i < run && x < w; i++, x++) { if (i % slope === 0) h = clamp(h + dir, min, max); out[x] = h; }
      if (rand() < .55) for (let i = 2 + (rand() * 5 | 0); i > 0 && x < w; i--) out[x++] = h;
      dir = h >= max ? -1 : h <= min ? 1 : rand() < .8 ? -dir : dir;
    }
    return out;
  }

  /* 장면 올리기: 캔버스를 감싼 .stage 크기에 맞춰 정수 배율과 논리 해상도를 정한다. */
  const scenes = [];
  function mount(canvas, def) {
    const ctx = canvas.getContext('2d');
    const st = { canvas, def, env: {}, s: 1, buf: null, t: 0, visible: false };
    st.fit = () => {
      const box = canvas.parentElement.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const s = st.s = def.scale(box.width, box.height);
      const w = Math.ceil(box.width / s), h = Math.ceil(box.height / s);
      canvas.width = w; canvas.height = h;
      canvas.style.width = w * s + 'px'; canvas.style.height = h * s + 'px';
      st.buf = new Buf(w, h); st.env = { s, w, h, cssW: box.width, cssH: box.height };
      def.layout(st.buf, st.env, st);
      st.render();
      def.after && def.after(st);
      kick();
    };
    st.render = () => { if (!st.buf) return; def.draw(st.buf, st.t, st.env, st); ctx.putImageData(st.buf.img, 0, 0); };
    new IntersectionObserver(es => { st.visible = es[0].isIntersecting; kick(); }, { rootMargin: '80px' }).observe(canvas.parentElement);
    scenes.push(st);
    return st;
  }

  // 초당 12장. 움직임도 칸 단위로 끊는다.
  // 초당 12장. 보이는 장면이 하나도 없거나 탭이 가려지면 타이머 자체를 멈춘다(프레임 예약 없음).
  let still = false, timer = 0;
  const live = () => !still && !document.hidden && scenes.some(st => st.visible && st.buf);
  function tick() {
    if (!live()) { clearInterval(timer); timer = 0; return; }
    for (const st of scenes) if (st.visible && st.buf) { st.t++; st.render(); }
  }
  const kick = () => { if (!timer && live()) timer = setInterval(tick, 1000 / 12); };
  document.addEventListener('visibilitychange', kick);
  const setStill = v => { still = v; kick(); };

  /* 칸 글자: 미리 떠 둔 비트맵(glyphs.js)을 줄 단위로 배치한다. */
  function typeset(lines, { weight = 400, lineGap = 3, space = 4 } = {}) {
    const G = window.GLYPHS[weight], cells = []; let cols = 0, y = 0, ci = 0;
    for (const line of lines) {
      let x = 0;
      for (const ch of line) {
        if (ch === ' ') { x += space; continue; }
        const g = G[ch];
        g.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') cells.push({ x: x + i, y: y + j, ch: ci, glyph: ch }); });
        x += g[0].length; ci++;
      }
      cols = Math.max(cols, x - 1); y += 11 + lineGap;
    }
    return { cells, cols, rows: y - lineGap, chars: ci };
  }

  /* 칸 비트맵 → SVG 아이콘 */
  const ICONS = {
    play: ['.#.......', '.###.....', '.#####...', '.#######.', '.#####...', '.###.....', '.#.......'],
    right: ['....#....', '.....#...', '......#..', '########.', '......#..', '.....#...', '....#....'],
    down: ['...#...', '...#...', '...#...', '...#...', '#..#..#', '.#.#.#.', '..###..', '...#...'],
    out: ['..#####', '.....##', '....#.#', '...#..#', '..#...#', '.#.....', '#......'],
    star: ['....#....', '....#....', '...###...', '.#######.', '#########', '.#######.', '...###...', '....#....', '....#....'],
    hand: ['..##.....', '..##.....', '..##.##..', '..#######', '#.#######', '#########', '.########', '..######.', '..######.'],
    pen: ['......##.', '.....####', '....####.', '...####..', '..####...', '.####....', '####.....', '###......', '##.......'],
    erase: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],
    check: ['.......##', '......##.', '.....##..', '##..##...', '.####....', '..##.....'],
    back: ['....#....', '...#.....', '..#......', '.########', '..#......', '...#.....', '....#....'],
    cc: ['###########', '#.........#', '#.###.###.#', '#.#...#...#', '#.#...#...#', '#.###.###.#', '#.........#', '###########'],
    replay: ['...#.....', '..##.....', '.#####...', '..##..##.', '...#...##', '.......##', '##.....##', '.##...##.', '..#####..'],
  };
  function icons(root = document) {
    for (const el of root.querySelectorAll('i[data-icon]')) {
      const rows = ICONS[el.dataset.icon]; if (!rows || el.firstChild) continue;
      let d = '';
      rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') d += `M${x} ${y}h1v1h-1z`; });
      el.innerHTML = `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true"><path d="${d}"/></svg>`;
    }
  }

  return { hex, mix, css, clamp, bayer, rng, hash, Buf, ridge, mount, scenes, setStill, typeset, icons };
})();
