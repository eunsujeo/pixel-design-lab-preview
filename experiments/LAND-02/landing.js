/* landing.js — 장면을 올리고, 방문자가 직접 만져 볼 수 있게 잇는다.
   움직임은 보이는 동안에만 돈다. 제목은 첫 장면부터 완성된 채로 그려지고, 빛만 한 번 지나간다. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { clamp } = PX, still = KIT.still, root = document.documentElement;
  const press = (btns, on) => btns.forEach(b => b.setAttribute('aria-pressed', String(on(b))));
  const dpr = () => Math.min(3, Math.ceil(window.devicePixelRatio || 1));
  // 보이는 동안에만 도는 타이머. 다시 보이면 곧바로 한 번 그린다.
  function whileVisible(el, fn, ms) {
    let id = 0;
    new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on && !id) { fn(true); id = setInterval(fn, ms); } else if (!on && id) { clearInterval(id); id = 0; } }).observe(el);
  }

  /* ───────── HERO ───────── */
  const heroEl = $('.hero'), heroDef = SCENES.hero(), hero = PX.mount($('#hero-scene'), heroDef);
  const HEAD = { t: 2, H: 18, W: 15, track: 2 }, CREAM = '#f8efdc', AMBER = '#ffc95c';
  const head = { T: null, cell: 4, t0: 0, raf: 0, swept: still };

  heroDef.after = st => {
    const { s, pins, cssW } = st.env;
    root.style.setProperty('--u', s + 'px');
    // 제목: 한 줄이 들어가면 한 줄, 아니면 두 줄. 칸 크기는 풍경과 같다.
    const copy = $('.hero-copy'), avail = heroEl.clientWidth - copy.offsetLeft * 2;
    const one = KAN.typeset(['한 칸씩 그리는 픽셀 아트'], HEAD), two = KAN.typeset(['한 칸씩 그리는', '픽셀 아트'], { ...HEAD, lead: 6 });
    const pick = [[one, s], [two, s], [two, s - 1]].find(([T, c]) => T.cols * c <= avail) || [two, Math.max(1, Math.floor(avail / two.cols))];
    head.T = pick[0]; head.cell = pick[1];
    for (const c of head.T.cells) c.heat = 0;
    paintHead(performance.now());
    if (!head.swept) { head.t0 = performance.now() + 250; wake(); }
    // 역 표식: 지평선 아래 한 줄
    for (const el of $$('.pin')) {
      const [x, y] = pins[el.dataset.pin], cx = Math.round(x) * s, w = el.offsetWidth, left = clamp(Math.round(cx - w / 2), 8, cssW - 8 - w);
      el.style.left = left + 'px'; el.style.top = y * s + 'px'; el.style.setProperty('--stem-x', clamp(cx - left, 10, w - 10) + 'px');
    }
    // 글이 놓인 자리에는 밝은 별을 두지 않는다
    const a = $('.hero-copy .actions').getBoundingClientRect(), h = heroEl.getBoundingClientRect(), l = $('.lede').getBoundingClientRect();
    heroDef.avoid = { x0: (copy.offsetLeft) / s - 2, y0: copy.offsetTop / s - 2, x1: (Math.max(l.right - h.left, copy.offsetLeft + head.T.cols * head.cell)) / s + 2, y1: (a.bottom - h.top) / s + 2 };
    st.render();
  };

  // 제목 칠하기. 모든 칸은 처음부터 있다. sweep 은 왼쪽에서 오른쪽으로 한 번 지나가는 빛.
  function paintHead(now) {
    const T = head.T; if (!T) return false;
    const sweep = head.swept ? 1e9 : (now - head.t0) / 6;    // 1ms에 1/6칸: 한 줄 제목을 1.2초쯤에 지난다
    let live = !head.swept && sweep < T.cols + 12;
    KAN.draw($('#headline'), T, head.cell, c => {
      if (c.heat > 0) { c.heat -= .04; live = true; return c.heat > .55 ? AMBER : c.heat > .2 ? '#ffe1a0' : c.glyph === '칸' ? AMBER : CREAM; }
      if (c.glyph === '칸') return AMBER;
      const d = sweep - c.x - c.y * .6;
      return d > 0 && d < 7 ? (d < 4 ? AMBER : '#ffe1a0') : CREAM;
    });
    if (!live) head.swept = true;
    return live;
  }
  function frame(now) { head.raf = paintHead(now) ? requestAnimationFrame(frame) : 0; }
  const wake = () => { if (!head.raf && !still) head.raf = requestAnimationFrame(frame); };

  // 제목 위를 지나가면 칸이 잠깐 빛난다
  heroEl.addEventListener('pointermove', e => {
    if (!head.T || still) return;
    const b = $('#headline').getBoundingClientRect(), x = (e.clientX - b.left) / head.cell, y = (e.clientY - b.top) / head.cell;
    if (x < -3 || y < -3 || x > head.T.cols + 3 || y > head.T.rows + 3) return;
    let hit = false;
    for (const c of head.T.cells) if ((c.x + .5 - x) ** 2 + (c.y + .5 - y) ** 2 < 14) { c.heat = 1; hit = true; }
    if (hit) wake();
  });

  // 하늘을 누르면 별 한 칸. 단추로도 찍을 수 있다(키보드·작은 화면).
  const starRand = PX.rng(91);
  function addStar(fx, fy) {
    if (heroDef.mine.length > 240) return;
    heroDef.mine.push({ x: fx, y: fy, ph: hero.t % 30 });
    $('#star-count').textContent = `하늘에 찍은 별 ${heroDef.mine.length}칸`;
    hero.render();
  }
  $('.hero > .stage').addEventListener('click', e => {
    const { s, w, hz } = hero.env, b = hero.canvas.getBoundingClientRect(), x = (e.clientX - b.left) / s, y = (e.clientY - b.top) / s;
    if (y <= hz - 4) addStar(x / w, y / hz);
  });
  $('#star-btn').addEventListener('click', () => {
    const { w, hz } = hero.env, A = heroDef.avoid;
    for (let i = 0; i < 30; i++) { const x = (.05 + starRand() * .9) * w, y = (.04 + starRand() * .6) * hz; if (!A || x < A.x0 || x > A.x1 || y < A.y0 || y > A.y1 || i === 29) return addStar(x / w, y / hz); }
  });

  /* ───────── 역 번호: 네 색 띠로 칠한 큰 숫자 ───────── */
  function numerals() {
    const o = { t: 3, H: 24, W: 20, track: 3 }, cell = innerWidth < 900 ? 2 : hero.s;
    for (const cv of $$('.bignum')) { const T = KAN.typeset([cv.dataset.num], o), p = cv.dataset.pal.split(','); KAN.draw(cv, T, cell, c => p[Math.min(3, c.y * 4 / T.rows | 0)]); }
  }

  /* ───────── 01 온실 ───────── */
  const leafDef = SCENES.leaves(), leaf = PX.mount($('#leaf-scene'), leafDef), mini = $('#leaf-mini'), sw = $$('.swatches button'), arch = $('.stage.arch');
  const paintLeaf = leaf.render;
  leaf.render = () => { paintLeaf(); if (leaf.buf && mini.offsetParent) { if (mini.width !== leaf.buf.w) { mini.width = leaf.buf.w; mini.height = leaf.buf.h; mini.style.width = leaf.buf.w + 'px'; } mini.getContext('2d').drawImage(leaf.canvas, 0, 0); } };
  leafDef.after = st => { for (const li of $$('.notes li')) { const [x, y] = st.env.notes[li.dataset.note]; li.style.setProperty('--x', Math.round(x) * st.s + 'px'); li.style.setProperty('--y', Math.round(y) * st.s + 'px'); } };
  function setGreens(n) {
    leafDef.state.n = n = clamp(n, 2, 4);
    press(sw, b => +b.dataset.n <= n);
    $('#leaf-count').textContent = `지금 ${n}색` + (n === 2 ? ' · 한 덩어리' : '');
    for (const li of $$('.notes li')) li.classList.toggle('off', +li.dataset.min > n);
    leaf.render();
  }
  const demo = { done: still };
  sw.forEach(b => b.addEventListener('click', () => {
    const n = +b.dataset.n; setGreens(n === leafDef.state.n ? n - 1 : Math.max(2, n)); demo.done = true;
    const top = arch.getBoundingClientRect().top;   // 결과가 화면 위로 밀려 있으면 그림이 보이게 당긴다
    if (top < 8) scrollBy({ top: top - 12, behavior: still ? 'auto' : 'smooth' });
  }));
  setGreens(4);
  // 처음 보일 때 한 번: 두 색 → 세 색 → 네 색
  new IntersectionObserver((es, io) => {
    if (!es[0].isIntersecting || demo.done) return; io.disconnect();
    [2, 3, 4].forEach((n, i) => setTimeout(() => { if (!demo.done || n === 4) setGreens(demo.done ? leafDef.state.n : n); }, i * 800));
  }, { threshold: .55 }).observe(arch);

  /* ───────── 02 밤 기차 ───────── */
  const trainDef = SCENES.train(), train = PX.mount($('#train-scene'), trainDef), rb = $$('.rhythm button');
  rb.forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.mode; trainDef.state.mode = m; $('.tiles').dataset.mode = m; press(rb, x => x.dataset.mode === m);
    if (still) { trainDef.state.k = m === 'pair' ? 1 : 0; train.render(); }
  }));
  let ticking = false;
  function onScroll() {
    ticking = false;
    const b = train.canvas.parentElement.getBoundingClientRect(), p = clamp((innerHeight - b.top) / (innerHeight + b.height), 0, 1);
    if (p !== trainDef.state.p) { trainDef.state.p = p; if (b.bottom > 0 && b.top < innerHeight) train.render(); }
    $('.dock').classList.toggle('show', scrollY > heroEl.offsetHeight * .7);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ───────── 03 골목 ───────── */
  const s3 = $('.s3'), alleyDef = SCENES.alley(), alley = PX.mount($('#alley-scene'), alleyDef), mirror = $('.mirror');
  let slices = [];
  const MS = 1.2;   // 젖은 바닥의 반사는 간판보다 조금 길게 늘어진다
  function measureAlley() {
    const o = s3.getBoundingClientRect(), g = $('.sign-slot').getBoundingClientRect(), t = $('.sign').getBoundingClientRect(), c = $('.s3-copy').getBoundingClientRect();
    alleyDef.state.gyCss = g.bottom - o.top;
    alleyDef.state.box = { x: t.left - o.left, y: t.top - o.top, w: t.width, h: t.height };
    alleyDef.state.avoid = { x: c.left - o.left, y: 0, w: c.width, h: c.bottom - o.top };
    // 제목의 반사: 뒤집은 글자를 가로 띠로 썬다
    const S = hero.s * 2, band = S / MS, n = Math.ceil(t.height * MS / S);
    mirror.style.setProperty('--th', t.height + 'px');
    mirror.innerHTML = Array.from({ length: n }, () => `<span class="sl">${$('.sign').innerHTML}</span>`).join('');
    slices = $$('.sl', mirror);
    slices.forEach((el, i) => { el.style.top = t.height * MS + 'px'; el.style.width = Math.ceil(t.width) + 1 + 'px'; el.style.setProperty('--b', i * band + 'px'); });
    shimmer();
  }
  function shimmer() {
    const broken = s3.dataset.mirror === 'broken', S = hero.s * 2, band = S / MS, n = slices.length, th = parseFloat(mirror.style.getPropertyValue('--th')), tick = Date.now() / 600 | 0;
    slices.forEach((el, i) => {
      const k = PX.hash(i, 7), hide = broken && (k % 5 === 0 || i > n * .7 && k % 2), gapPx = !broken ? -1 : hide ? band : band * (.3 + (k % 3) * .12);
      el.style.setProperty('--a', Math.max(0, th - (i + 1) * band + gapPx) + 'px');
      el.style.setProperty('--dx', (broken ? ((PX.hash(i, still ? 1 : tick) % 5) - 2) * hero.s * (1 + (i / n * 2 | 0)) : 0) + 'px');
      el.style.setProperty('--k', (broken ? 78 - 46 * i / n : 58) + '%');
    });
  }
  if (!still) whileVisible(mirror, () => shimmer(), 600);
  const dots = $$('.dot'), segs = $$('.s3 .seg');
  dots.forEach(b => b.addEventListener('click', () => {
    s3.dataset.sign = alleyDef.state.sign = b.dataset.sign; s3.dataset.light = getComputedStyle(b).getPropertyValue('--c').trim();
    press(dots, x => x === b); alley.render(); syncLight();
  }));
  segs.forEach(b => b.addEventListener('click', () => {
    s3.dataset.mirror = alleyDef.state.mirror = b.dataset.mirror; press(segs, x => x === b);
    if (still) alleyDef.state.k = b.dataset.mirror === 'broken' ? 1 : 0;
    shimmer(); alley.render();
  }));

  /* ───────── 연습: 열여섯 칸 ───────── */
  const pad = $('#pad'), pctx = pad.getContext('2d'), INK = [, '#12291f', '#2e6a44', '#62ab52', '#cdea6e'];
  const P = { d: new Uint8Array(256), ink: 4, cur: -1, cell: 26, targets: [], done: false, blink: true, kb: false };
  // 잎 두 장. T는 방문자가 채울 '빛' 세 칸
  const EXAMPLE = [
    '................', '.............b..', '............bbb.', '..d........bbbb.', '..dd......bbbbb.', '..dTdc....bbbbb.', '..ddddcc.bbbbbb.', '...dddccc.bbbbb.',
    '...ddddccc.bbbb.', '....dTdcccc.bb..', '....ddddcccc.b..', '.....dTdcccc.b..', '......ddcccc.b..', '.......dcccbb...', '........ccbb....', '.........b......'];
  const example = () => Uint8Array.from(EXAMPLE.join(''), ch => ({ '.': 1, b: 2, c: 3, d: 4, T: 3 })[ch]);
  function resetPad(blank) {
    P.d = blank ? new Uint8Array(256).fill(1) : example(); P.done = false;
    P.targets = blank ? [] : [...EXAMPLE.join('')].flatMap((ch, i) => ch === 'T' ? [i] : []);
    const msg = $('#pad-msg'); msg.classList.remove('done');
    msg.textContent = blank ? '빈 화면입니다. 어두운 잎부터 한 장, 그 위에 밝은 잎을 조금 겹쳐 그려 보세요.' : '잎 두 장은 그려 두었습니다. 깜빡이는 세 칸에 가장 밝은 녹색을 찍어 앞잎을 앞으로 꺼내 보세요.';
    drawPad();
  }
  function drawPad() {
    const k = dpr(), c = P.cell;
    if (pad.width !== 16 * c * k) { pad.width = pad.height = 16 * c * k; pad.style.width = pad.style.height = 16 * c + 'px'; }
    pctx.setTransform(k, 0, 0, k, 0, 0);
    for (let i = 0; i < 256; i++) { pctx.fillStyle = INK[P.d[i]]; pctx.fillRect((i & 15) * c, (i >> 4) * c, c, c); }
    pctx.fillStyle = 'rgba(238,240,210,.07)';
    for (let i = 1; i < 16; i++) { pctx.fillRect(i * c, 0, 1, 16 * c); pctx.fillRect(0, i * c, 16 * c, 1); }
    const box = (i, col, t) => { const x = (i & 15) * c, y = (i >> 4) * c; pctx.fillStyle = col; pctx.fillRect(x, y, c, t); pctx.fillRect(x, y + c - t, c, t); pctx.fillRect(x, y, t, c); pctx.fillRect(x + c - t, y, t, c); };
    if (P.blink || still) for (const i of P.targets) if (P.d[i] !== 4) box(i, '#cdea6e', Math.max(2, c >> 3));
    if (P.cur >= 0) box(P.cur, '#f8efdc', 2);
  }
  function dab(i) {
    if (i < 0 || i > 255 || P.d[i] === P.ink) return;
    P.d[i] = P.ink;
    if (!P.done && P.targets.length && P.targets.every(t => P.d[t] === 4)) {
      P.done = true; const msg = $('#pad-msg'); msg.classList.add('done');
      msg.textContent = '완성입니다. 가장 밝은 세 칸이 앞잎을 앞으로 꺼냈습니다. 영상에서 이 그림을 처음부터 이어 그립니다.';
    }
    drawPad();
  }
  const cellAt = e => { const b = pad.getBoundingClientRect(), x = (e.clientX - b.left) / P.cell | 0, y = (e.clientY - b.top) / P.cell | 0; return x < 0 || y < 0 || x > 15 || y > 15 ? -1 : y * 16 + x; };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); P.down = true; P.kb = false; dab(cellAt(e)); });
  pad.addEventListener('pointermove', e => { const i = cellAt(e); if (P.down) dab(i); if (i !== P.cur) { P.cur = i; drawPad(); } });
  pad.addEventListener('pointerup', () => { P.down = false; });
  pad.addEventListener('pointerleave', () => { if (!P.kb) { P.cur = -1; drawPad(); } });
  pad.addEventListener('keydown', e => {
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key];
    if (mv) { e.preventDefault(); P.kb = true; const n = (P.cur < 0 ? 119 : P.cur) + mv; if (n >= 0 && n < 256 && !(Math.abs(mv) === 1 && (n >> 4) !== ((n - mv) >> 4))) P.cur = n; else if (P.cur < 0) P.cur = 119; drawPad(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dab(P.cur); }
    else if (/^[1-4]$/.test(e.key)) pickInk(+e.key);
  });
  const inks = $$('.pal button');
  function pickInk(n) { P.ink = n; inks.forEach(b => b.setAttribute('aria-checked', String(+b.dataset.ink === n))); }
  inks.forEach(b => b.addEventListener('click', () => pickInk(+b.dataset.ink)));
  $('#pad-reset').addEventListener('click', () => resetPad(false));
  $('#pad-clear').addEventListener('click', () => resetPad(true));
  // 깜빡임은 연습 화면이 보이는 동안에만. 돌아오면 곧바로 다시 그린다.
  if (!still) whileVisible(pad, back => { if (back === true) { P.blink = true; drawPad(); return; } P.blink = !P.blink; if (P.targets.length && !P.done) drawPad(); }, 480);
  function padSize() {
    const wrap = $('.end .wrap'), avail = wrap.clientWidth - parseFloat(getComputedStyle(wrap).paddingLeft) * 2;
    P.cell = clamp(Math.floor(Math.min(avail, 448) / 16), 12, 28); drawPad();
  }

  /* ───────── 도크와 선로의 기차: 지금 장면의 빛을 행동색으로 ───────── */
  const chips = $$('.chip'), marked = $$('[data-light][id]');
  let current = null;
  function syncLight() {
    root.style.setProperty('--light', current ? current.dataset.light : AMBER);
    if (current) root.style.setProperty('--rider-now', getComputedStyle(current).getPropertyValue('--rider').trim() || AMBER);
    $('.dock').style.setProperty('--btn-shadow', current ? getComputedStyle(current).getPropertyValue('--btn-shadow') : '#7a3a12');
  }
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) current = e.target; else if (current === e.target) current = null;
    chips.forEach(c => { const on = !!current && c.dataset.for === current.id; c.classList.toggle('on', on); if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    syncLight();
  }, { rootMargin: '-50% 0px -50% 0px' });
  marked.forEach(el => io.observe(el));

  /* ───────── 진도: 풍경의 역 표식과 주 단추 ───────── */
  const defaults = new Map($$('[data-start-label], [data-start-short]').map(el => [el, el.textContent]));
  function progress(p) {
    if (!p) return;
    for (const pin of $$('.pin')) { const s = p.stations[pin.dataset.lesson]; if (!s) continue; $('.state', pin).dataset.state = s.shape; $('[data-status]', pin).textContent = ' · ' + s.word; }
    for (const a of $$('[data-start]')) a.href = p.href;
    for (const [el, text] of defaults) el.textContent = el.hasAttribute('data-start-short') ? (p.short || text) : (p.label || text);
    const n = $('#nav-count'); n.hidden = p.completed === 0; n.textContent = `${p.completed}/${p.total}`;
    if (hero.buf) heroDef.after(hero);   // 표식 폭이 바뀌면 자리를 다시 잡는다
  }
  addEventListener('land:progress', e => progress(e.detail));
  progress(window.LAND_PROGRESS);

  /* ───────── 맞추기 ───────── */
  function fitAll() {
    hero.fit();               // 배율(--u)을 먼저 정한다
    KIT.refresh(); numerals();
    leaf.fit(); train.fit();
    measureAlley(); alley.fit();
    padSize(); onScroll();
  }
  resetPad(false);
  fitAll();
  document.fonts.ready.then(fitAll);
  let rz, lastW = innerWidth; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== lastW || !('ontouchstart' in window)) { lastW = innerWidth; fitAll(); } }, 160); });
})();
