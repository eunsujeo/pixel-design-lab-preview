/* art.js — CHAR-01 세 인물의 원화와 렌더러 (Creative Director)
   머리·얼굴·머리카락: 크기(32·48·64)와 시점(정면·측면)마다 손으로 찍은 비트맵.
   몸·옷·팔다리: 크기마다 따로 정한 비례표에 맞춰 관절 포즈를 칸 단위로 직접 그린다(확대·축소 없음).
   참고하거나 가져온 외부 그림·스프라이트는 없다. 포즈 계약은 art-brief.md. */
window.CHAR = (() => {
  'use strict';
  const VERSION = 'char-01.6';
  const SIZES = [32, 48, 64];
  const STATES = ['idle', 'walking', 'running', 'loading', 'working', 'thinking', 'searching', 'sleeping', 'success', 'error', 'celebration'];
  const DEG = Math.PI / 180;

  /* ── 색 ─────────────────────────────────────────── */
  const I = { ink: 1, skin: 2, skinD: 3, hair: 4, hairD: 5, hairL: 6, top: 7, topD: 8, topL: 9, inn: 10, innD: 11, pants: 12, pantsD: 13, shoe: 14, shoeD: 15, mouth: 16, white: 17, acc: 18, accD: 19, prop: 20, propD: 21, fx: 22, rim: 23, propL: 24, blush: 25 };
  const SHADE = new Uint8Array(32); for (let i = 0; i < 32; i++) SHADE[i] = i;
  [['skin', 'skinD'], ['hair', 'hairD'], ['hairL', 'hair'], ['top', 'topD'], ['topL', 'top'], ['inn', 'innD'], ['pants', 'pantsD'], ['shoe', 'shoeD'], ['acc', 'accD'], ['white', 'innD'], ['prop', 'propD'], ['propL', 'prop']].forEach(([a, b]) => { SHADE[I[a]] = I[b]; });
  const PAL = {
    hangyeol: { ink: '#231a2e', skin: '#f0c39c', skinD: '#cf9572', hair: '#3b2b35', hairD: '#211820', hairL: '#5f4855', top: '#e0a83a', topD: '#b17524', topL: '#f4cf68', inn: '#f2e6c8', innD: '#c9b98f', pants: '#35416e', pantsD: '#222a4c', shoe: '#f4f1ea', shoeD: '#b4b0c2', mouth: '#8a3b3b', white: '#ffffff', acc: '#f2e6c8', accD: '#c9b98f', blush: '#e3a88a' },
    soi: { ink: '#241a33', skin: '#eab892', skinD: '#c98c69', hair: '#7d3c2e', hairD: '#54231f', hairL: '#ab5d40', top: '#2f9a94', topD: '#1d6a70', topL: '#5cc6b6', inn: '#f4ead2', innD: '#cfbf9c', pants: '#6b3f73', pantsD: '#452850', shoe: '#2f2438', shoeD: '#1a1422', mouth: '#9a3d45', white: '#ffffff', acc: '#f0705a', accD: '#b84a3c', blush: '#e8937c' },
    daon: { ink: '#2a1c1c', skin: '#bd7d58', skinD: '#8f5638', hair: '#2d2126', hairD: '#191216', hairL: '#4f3e45', top: '#c8553d', topD: '#8f3525', topL: '#e58062', inn: '#bcc0cc', innD: '#8a8ea2', pants: '#4a6fa5', pantsD: '#2f4877', shoe: '#7a4a2b', shoeD: '#4c2c19', mouth: '#6e2a2a', white: '#ffffff', acc: '#9dbbe0', accD: '#6f93c4', blush: '#a8643f' },
  };
  const COMMON = { prop: '#3b3f5c', propD: '#23263b', propL: '#cfd6ea', fx: '#8b7fd6' };
  const LIST = [
    { id: 'hangyeol', name: '한결', blurb: '키가 크고 마른 체형. 앞으로 넘어온 머리 한 가닥과 큰 후드티. 느긋하고 동작이 작다.' },
    { id: 'soi', name: '소이', blurb: '앞머리와 높이 묶은 포니테일, 긴 카디건과 통 넓은 바지. 빠르고 또렷하다.' },
    { id: 'daon', name: '다온', blurb: '어깨가 넓고 다부지다. 구름 같은 곱슬머리와 누빔 조끼. 동작이 크고 따뜻하다.' },
  ].map(c => ({ ...c, palette: PAL[c.id] }));

  /* ── 머리 원화: h 머리카락 · H 짙은 가닥 · s 살 · S 살 그늘 · b 볼 · t 머리끈. rest: 32칸에서 다문 입의 모양 ─── */
  const HEAD = {
    hangyeol: {
      front: {
        32: { ax: 4, eyes: [[2, 4], [5, 4]], mouth: [3, 6], top: 1, rest: 'smirk', rows: [
          '...h....',
          '.hhhhhh.',
          'hhhhhhhh',
          'hhHhsssh',
          'hsHssssh',
          '.sssssS.',
          '.sssssS.',
          '..ssss..'] },
        48: { ax: 5, eyes: [[2, 6], [6, 6]], mouth: [4, 9], brow: 5, top: 1, rows: [
          '....hh....',
          '..hhhhhh..',
          '.hhhhhhhh.',
          'hhhhhhhhhh',
          'hhhHhhhHhh',
          'hhsshhsssh',
          'hssssssssh',
          '.ssssssss.',
          '.ssssssss.',
          '.ssssssss.',
          '..ssssss..',
          '...ssss...'] },
        64: { ax: 7, eyes: [[3, 8], [9, 8]], mouth: [5, 12], brow: 7, nose: [7, 11], top: 2, rows: [
          '......hh......',
          '.....hhh......',
          '...hhhhhhhh...',
          '..hhhhhhhhhh..',
          '.hhhhhhhhhhhh.',
          'hhhhHhhhhHhhhh',
          'hhhHhhhhHhhhhh',
          'hhssshhsssshhh',
          'hssssssssssssh',
          'hssssssssssssh',
          '.ssssssssssss.',
          '.ssssssssssss.',
          '.ssssssssssss.',
          '..ssssssssss..',
          '...ssssssss...'] },
      },
      side: {
        32: { ax: 3.5, eyes: [[5, 4]], mouth: [6, 6], top: 1, rows: [
          '...h....',
          '.hhhhh..',
          'hhhhhhh.',
          'hhhhhhs.',
          'hhhhsss.',
          'hHhsssss',
          '.Hsssss.',
          '..ssss..'] },
        48: { ax: 4.5, eyes: [[6, 6]], mouth: [7, 9], brow: 5, top: 1, rows: [
          '....hh....',
          '..hhhhhh..',
          '.hhhhhhhh.',
          'hhhhhhhhh.',
          'hhhhhhhhs.',
          'hhhhhhsss.',
          'hhhhSssss.',
          'hhHhssssss',
          '.hHssssss.',
          '..Hssssss.',
          '...sssss..',
          '....sss...'] },
        64: { ax: 6, eyes: [[9, 8]], mouth: [10, 12], brow: 7, top: 2, rows: [
          '......hh.....',
          '.....hhhh....',
          '...hhhhhhhh..',
          '..hhhhhhhhhh.',
          '.hhhhhhhhhhh.',
          'hhhhhhhhhhhh.',
          'hhhhhhhhhhss.',
          'hhhhhhhhssss.',
          'hhhhhhSsssss.',
          'hhhHhSssssss.',
          '.hhHhssssssss',
          '.hhhHssssssss',
          '..hHssssssss.',
          '...sssssssss.',
          '....sssssss..'] },
      },
    },
    soi: {
      front: {
        32: { ax: 4, eyes: [[2, 3], [5, 3]], mouth: [3, 5], rest: 'lips', rows: [
          '.hhhhhh.',
          'hhhhhhhh',
          'hHhhhhHh',
          'hssssssh',
          'hssssssh',
          'hbssssbh',
          'h.ssss.h'] },
        48: { ax: 5, eyes: [[2, 5], [6, 5]], mouth: [4, 8], rows: [
          '..hhhhhh..',
          '.hhhhhhhh.',
          'hhhhhhhhhh',
          'hhhhhhhhhh',
          'hhHhhhhHhh',
          'hssssssssh',
          'hssssssssh',
          'hbbssssbbh',
          'hssssssssh',
          'h.ssssss.h',
          '...ssss...'] },
        64: { ax: 7, eyes: [[3, 7], [9, 7]], mouth: [5, 11], nose: [7, 10], rows: [
          '...hhhhhhhh...',
          '..hhhhhhhhhh..',
          '.hhhhhhhhhhhh.',
          'hhhhhhhhhhhhhh',
          'hhhhhhhhhhhhhh',
          'hhHhhhHhhHhhhh',
          'hhsssssssssshh',
          'hssssssssssssh',
          'hssssssssssssh',
          'hssssssssssssh',
          'hsbbssssssbbsh',
          'h.ssssssssss.h',
          'h..ssssssss..h',
          '....ssssss....'] },
      },
      side: {
        32: { ax: 4.5, eyes: [[6, 3]], mouth: [7, 5], pony: [1, 2], rows: [
          '..hhhhh..',
          '.hhhhhhh.',
          'thhhhhhh.',
          '.hhhhsss.',
          '.hhhsssss',
          '.hhhssss.',
          '..hhsss..'] },
        48: { ax: 5.5, eyes: [[7, 5]], mouth: [8, 8], pony: [1, 3], rows: [
          '...hhhhhh..',
          '..hhhhhhhh.',
          'thhhhhhhhh.',
          'thhhhhhhhh.',
          '.hhhhhhhhh.',
          '.hhhhhssss.',
          '.hhhhsssss.',
          '.hhhhssssss',
          '.hhhhsssss.',
          '..hhhssss..',
          '...h.sss...'] },
        64: { ax: 7.5, eyes: [[10, 7]], mouth: [11, 11], pony: [2, 3], rows: [
          '....hhhhhhh...',
          '...hhhhhhhhh..',
          '.thhhhhhhhhhh.',
          'tthhhhhhhhhhh.',
          '.thhhhhhhhhhh.',
          '..hhhhhhhhhhh.',
          '..hhhhhhhssss.',
          '..hhhhhhsssss.',
          '..hhhhhssssss.',
          '..hhhhhsssssss',
          '..hhhhhsssssss',
          '..hhhhhssssss.',
          '...hhhhsssss..',
          '....hh.ssss...'] },
      },
    },
    daon: {
      front: {
        32: { ax: 5, eyes: [[3, 4], [6, 4]], mouth: [4, 6], top: 2, bounce: 1, rows: [
          '..hh.hhh..',
          '.hhhhhhhh.',
          'hhhhhhhhhh',
          'hhhsssshhh',
          'hhsssssshh',
          '.ssssssss.',
          '.ssssssss.',
          '..ssssss..'] },
        48: { ax: 7, eyes: [[4, 6], [8, 6]], mouth: [6, 9], brow: 5, top: 3, bounce: 1, rows: [
          '...hh.hhh.hh..',
          '..hhhhhhhhhhh.',
          '.hhhhhhhhhhhhh',
          'hhhhhhhhhhhhhh',
          'hhhhsssssshhhh',
          '.hhsssssssshh.',
          'hhsssssssssshh',
          '.hssssssssssh.',
          '..ssssssssss..',
          '..ssssssssss..',
          '...ssssssss...',
          '....ssssss....'] },
        64: { ax: 9, eyes: [[5, 7], [11, 7]], mouth: [7, 11], brow: 6, nose: [9, 10], top: 3, bounce: 1, rows: [
          '....hh..hhh..hh...',
          '..hhhhhhhhhhhhhh..',
          '.hhhhhhhhhhhhhhhh.',
          'hhhhhhhhhhhhhhhhhh',
          'hhhhhhhhhhhhhhhhhh',
          '.hhhhsssssssshhhh.',
          'hhhhsssssssssshhhh',
          'hhhsssssssssssshhh',
          '.hhsssssssssssshh.',
          '.hsssssssssssssh..',
          '..ssssssssssssss..',
          '..ssssssssssssss..',
          '...ssssssssssss...',
          '....ssssssssss....',
          '......ssssss......'] },
      },
      side: {
        32: { ax: 4.5, eyes: [[7, 4]], mouth: [8, 6], top: 2, bounce: 1, rows: [
          '..hhh.hh..',
          '.hhhhhhhh.',
          'hhhhhhhhh.',
          'hhhhhhsss.',
          'hhhhhssss.',
          '.hhhssssss',
          '..hssssss.',
          '...sssss..'] },
        48: { ax: 6, eyes: [[9, 6]], mouth: [10, 9], brow: 5, top: 3, bounce: 1, rows: [
          '...hh.hhh.h..',
          '..hhhhhhhhhh.',
          '.hhhhhhhhhhhh',
          'hhhhhhhhhhhh.',
          'hhhhhhhhhsss.',
          '.hhhhhhhssss.',
          'hhhhhhSsssss.',
          '.hhhhhsssssss',
          '..hhhssssssss',
          '...hssssssss.',
          '....sssssss..',
          '.....sssss...'] },
        64: { ax: 8, eyes: [[12, 7]], mouth: [13, 12], brow: 6, top: 3, bounce: 1, rows: [
          '....hh..hhh..h...',
          '..hhhhhhhhhhhhh..',
          '.hhhhhhhhhhhhhhh.',
          'hhhhhhhhhhhhhhhh.',
          'hhhhhhhhhhhhhhhh.',
          '.hhhhhhhhhhhssss.',
          'hhhhhhhhhhhsssss.',
          'hhhhhhhhhSssssss.',
          '.hhhhhhhSsssssss.',
          'hhhhhhhhssssssss.',
          '.hhhhhhssssssssss',
          '..hhhhsssssssssss',
          '...hhsssssssssss.',
          '....ssssssssss...',
          '......sssssss....'] },
      },
    },
  };

  /* ── 비례표 (칸). 크기마다 따로 정했다 ─────────────────────────────
     neck 목 · T 어깨~골반 · sh 어깨 반폭 · hw 밑단 반폭 · hip 다리 축 · d 옆 두께
     ua/fa 위팔·아래팔 · aW 팔 굵기 · th/shn 허벅지·정강이 · lW 다리 굵기[위, 아래] · fL/fH 발 */
  const RIG = {
    hangyeol: {
      32: { neck: 1, T: 7, sh: 4, hw: 3.5, hip: 1.5, d: 6, ua: 4, fa: 3.5, aW: 2, th: 5, shn: 4, lW: [2, 2], fL: 3, fH: 1, hem: 1, nW: 2 },
      48: { neck: 1, T: 11, sh: 6, hw: 5.5, hip: 2.5, d: 9, ua: 6, fa: 5.5, aW: 3, th: 7, shn: 6, lW: [3, 3], fL: 5, fH: 2, hem: 2, nW: 4 },
      64: { neck: 2, T: 14, sh: 8, hw: 7.5, hip: 3.5, d: 11, ua: 8, fa: 7, aW: 4, th: 10, shn: 9, lW: [4, 4], fL: 6, fH: 2, hem: 2, nW: 4 },
    },
    soi: {
      32: { neck: 1, T: 6, sh: 3.5, hw: 3, hip: 1.5, d: 5, ua: 3.5, fa: 3, aW: 2, th: 5, shn: 4, lW: [2, 3], fL: 3, fH: 1, hem: 0, nW: 2 },
      48: { neck: 1, T: 10, sh: 5, hw: 4.5, hip: 2.5, d: 7, ua: 5.5, fa: 5, aW: 2, th: 7, shn: 5, lW: [4, 6], fL: 4, fH: 2, hem: 0, nW: 2 },
      64: { neck: 2, T: 13, sh: 6.5, hw: 6, hip: 3.5, d: 9, ua: 7.5, fa: 6.5, aW: 3, th: 9, shn: 8, lW: [5, 8], fL: 5, fH: 2, hem: 0, nW: 4 },
    },
    daon: {
      32: { neck: 1, T: 7, sh: 5, hw: 4, hip: 2, d: 7, ua: 4, fa: 3.5, aW: 3, th: 4, shn: 4, lW: [3, 3], fL: 4, fH: 1, hem: 0, nW: 4 },
      48: { neck: 1, T: 11, sh: 7.5, hw: 6, hip: 3, d: 10, ua: 6, fa: 5.5, aW: 4, th: 6, shn: 6, lW: [5, 4], fL: 5, fH: 2, hem: 0, nW: 4 },
      64: { neck: 2, T: 14, sh: 10, hw: 8, hip: 4, d: 13, ua: 8, fa: 7, aW: 5, th: 9, shn: 8, lW: [6, 5], fL: 7, fH: 2, hem: 0, nW: 6 },
    },
  };

  /* ── 기본 자세 ─────────────────────────────────────── */
  const POSE = { front: { view: 'front', dur: 120 }, side: { view: 'side', dur: 120 } };
  /* 포즈가 팔·다리를 적지 않으면 그 사람이 평소 서 있는 모습으로 돌아간다.
     한결: 한 손은 후드 주머니에, 다른 팔은 늘어뜨린다 · 소이: 한 손을 허리에 · 다온: 팔과 발을 넓게 */
  const REST = {
    hangyeol: { front: { arms: { L: [10, -4], R: [15, -40] }, legs: { L: [0, 0], R: [0, 0] } }, side: { arms: { L: [-6, 4], R: [-12, 46] }, legs: { L: [-3, -3], R: [3, 0] } } },
    soi: { front: { arms: { L: [44, -40], R: [8, -2] }, legs: { L: [0, 0], R: [0, 0] } }, side: { arms: { L: [-8, 2], R: [6, 16] }, legs: { L: [-3, -3], R: [3, 0] } } },
    daon: { front: { arms: { L: [16, 3], R: [16, 3] }, legs: { L: [7, -1], R: [7, -1] } }, side: { arms: { L: [-10, 2], R: [5, 20] }, legs: { L: [-3, -3], R: [3, 0] } } },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  function norm(p = {}, id) {
    const view = p.view === 'side' ? 'side' : 'front', b = (REST[id] || REST.hangyeol)[view];
    const pair = (v, d) => Array.isArray(v) && v.length >= 2 ? [clamp(v[0], -200, 200), clamp(v[1], -200, 200)] : d;
    return {
      view, flip: !!p.flip, dur: Math.max(16, Math.round(+p.dur || 120)), x: clamp(p.x, -12, 12), air: clamp(p.air, 0, 8), lean: clamp(p.lean, -35, 35), squash: clamp(p.squash, -2, 2),
      head: { tilt: clamp(p.head && p.head.tilt, -25, 25), dy: clamp(p.head && p.head.dy, -2, 3) },
      arms: { L: pair(p.arms && p.arms.L, b.arms.L), R: pair(p.arms && p.arms.R, b.arms.R) },
      legs: { L: pair(p.legs && p.legs.L, b.legs.L), R: pair(p.legs && p.legs.R, b.legs.R) },
      behind: Array.isArray(p.behind) ? p.behind : [],
      face: { eyes: (p.face && p.face.eyes) || 'open', brows: (p.face && p.face.brows) || 'flat', mouth: (p.face && p.face.mouth) || 'flat' },
      hair: clamp(p.hair, -2, 2), cloth: clamp(p.cloth, -2, 2), prop: p.prop || null, fx: Array.isArray(p.fx) ? p.fx : [],
    };
  }

  /* ── 칸 그리기 ─────────────────────────────────────── */
  let N = 32, T = null;                                   // 현재 레이어(칸마다 색 번호)
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) T[y * N + x] = c; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? T[y * N + x] : 0);
  function box(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); }
  /* 굵은 선: 가파르면 줄마다, 누우면 칸마다 정확히 w칸. 손으로 찍은 사지처럼 계단이 고르다. sh: 그늘 색(없으면 0) */
  function limb(x0, y0, x1, y1, w0, w1, c, sh = 0) {
    const dx = x1 - x0, dy = y1 - y0;
    if (Math.abs(dy) >= Math.abs(dx)) {
      const a = Math.floor(Math.min(y0, y1)), b = Math.max(a + 1, Math.ceil(Math.max(y0, y1)));
      for (let y = a; y < b; y++) { const u = dy ? clamp((y + .5 - y0) / dy, 0, 1) : 0, w = Math.max(1, Math.round(w0 + (w1 - w0) * u)), xs = Math.round(x0 + dx * u - w / 2); for (let i = 0; i < w; i++) put(xs + i, y, sh && w > 2 && i === w - 1 ? sh : c); }
    } else {
      const a = Math.floor(Math.min(x0, x1)), b = Math.max(a + 1, Math.ceil(Math.max(x0, x1)));
      for (let x = a; x < b; x++) { const u = clamp((x + .5 - x0) / dx, 0, 1), w = Math.max(1, Math.round(w0 + (w1 - w0) * u)), ys = Math.round(y0 + dy * u - w / 2); for (let i = 0; i < w; i++) put(x, ys + i, sh && w > 2 && i === w - 1 ? sh : c); }
    }
  }
  function poly(pts, c) {
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(N, Math.ceil(y1)); y++) {
      const yc = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) put(x, y, c);
    }
  }
  function disc(cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) put(x, y, c); }

  /* 레이어를 본판에 올린다. 겹치는 가장자리의 아래 칸을 한 단계 어둡게 해 서로 떼어 놓는다. */
  function over(B, fn, contour = true) {
    T = new Uint8Array(N * N); fn();
    const t = T;
    if (contour) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = y * N + x; if (t[p] || !B[p]) continue; if ((x > 0 && t[p - 1]) || (x < N - 1 && t[p + 1]) || (y > 0 && t[p - N]) || (y < N - 1 && t[p + N])) B[p] = SHADE[B[p]]; }
    for (let p = 0; p < N * N; p++) if (t[p]) B[p] = t[p];
  }
  const shadeAll = () => { for (let p = 0; p < N * N; p++) if (T[p]) T[p] = SHADE[T[p]]; };

  /* ── 머리와 표정 ───────────────────────────────────── */
  const KEY = { h: I.hair, H: I.hairD, l: I.hairL, s: I.skin, S: I.skinD, b: I.blush, t: I.acc };
  function head(id, view, size, x, y, P) {                 // (x, y) = 목 위 가운데. 머리의 아랫변이 여기 놓인다.
    const sp = HEAD[id][view][size], rows = sp.rows, h = rows.length, w = rows[0].length, U = size / 32;
    const x0 = Math.round(x - sp.ax), y0 = Math.round(y) - h, sh = Math.tan(P.head.tilt * DEG), top = sp.top || 0;
    const lift = sp.bounce ? Math.round(clamp(P.hair, -1, 1)) : 0, sway = sp.bounce ? 0 : Math.round(P.hair * (size === 32 ? .5 : U * .6));
    const off = j => Math.round(sh * (h - 1 - j) * .5) + (j < top ? sway : 0);
    for (let j = 0; j < h; j++) {
      const r = rows[j], dy = j < top ? -lift : 0;
      for (let i = 0; i < w; i++) { const c = KEY[r[i]]; if (c) put(x0 + i + off(j), y0 + j + dy, c); }
      if (lift > 0 && j === top) for (let i = 0; i < w; i++) { const c = KEY[r[i]]; if (c === I.hair || c === I.hairD) put(x0 + i + off(j), y0 + j - 1, c); }
    }
    // 덩어리 손질: 머리카락 아래에 드리운 그늘, 머리카락 오른쪽 가장자리의 짙은 칸
    if (size >= 48) for (let j = 1; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x0 + i + off(j), Y = y0 + j, c = get(X, Y);
      if (c === I.skin && (get(X, Y - 1) === I.hair || get(X, Y - 1) === I.hairD) && rows[j - 1][i] !== 's') put(X, Y, I.skinD);
      if (c === I.hair && get(X + 1, Y) === 0 && get(X, Y + 1) !== I.hair && j > 2) put(X, Y, I.hairD);
    }
    if (size >= 48) { const j = size === 64 ? 2 : 1, r = rows[j], i = r.indexOf('h') + (size === 64 ? 2 : 1); if (i > 0) { put(x0 + i + off(j), y0 + j, I.hairL); put(x0 + i + 1 + off(j), y0 + j, I.hairL); if (size === 64) put(x0 + i - 1 + off(j + 1), y0 + j + 1, I.hairL); } }
    face(sp, view, size, x0, y0, off, P);
    return { x0, y0, w, h, sp, off };
  }
  function face(sp, view, size, x0, y0, off, P) {
    const f = P.face, side = view === 'side', ew = size === 32 ? 1 : (side && size === 48 ? 2 : 2), eh = size === 32 ? 2 : size === 48 ? 2 : 3;
    const skin = (X, Y) => { const c = get(X, Y); return c === I.skin || c === I.skinD; };
    const dot = (X, Y, c) => { if (get(X, Y)) put(X, Y, c); };
    sp.eyes.forEach((e, k) => {
      const out = side ? 1 : (k === 0 ? -1 : 1);            // 얼굴 바깥쪽
      let ex = x0 + e[0] + off(e[1]), ey = y0 + e[1];
      const E = f.eyes;
      if (E === 'left') ex -= 1; if (E === 'right') ex += 1; if (E === 'up') ey -= 1; if (E === 'down') ey += 1;
      if (E === 'closed') { for (let i = 0; i < ew + (size > 32 ? 1 : 1); i++) dot(ex + (out < 0 ? -1 : 0) + i - (size === 32 && out > 0 ? 0 : 0), ey + eh - 1, I.ink); return; }
      if (E === 'happy') {
        if (size === 32) { dot(ex, ey, I.ink); dot(ex + out, ey + 1, I.ink); if (!side) dot(ex - out, ey + 1, I.ink); }
        else { for (let i = 0; i < ew; i++) dot(ex + i, ey, I.ink); dot(ex - 1, ey + 1, I.ink); dot(ex + ew, ey + 1, I.ink); }
        return;
      }
      if (E === 'half') { for (let i = 0; i < ew; i++) { dot(ex + i, ey + eh - 1, I.ink); if (eh > 2) dot(ex + i, ey + eh - 2, I.ink); dot(ex + i, ey + eh - (eh > 2 ? 3 : 2), I.skinD); } return; }
      if (E === 'wide') {
        for (let j = 0; j < eh; j++) for (let i = 0; i < ew; i++) dot(ex + i, ey + j, I.ink);
        if (size === 32) dot(ex + out, ey, I.white); else { for (let j = 0; j < eh; j++) dot(ex + (out > 0 ? ew : -1), ey + j, I.white); for (let i = 0; i < ew; i++) dot(ex + i, ey - 1, I.white); }
        return;
      }
      for (let j = 0; j < eh; j++) for (let i = 0; i < ew; i++) dot(ex + i, ey + j, I.ink);
      if (size >= 48) dot(ex, ey, I.white);
      if (size === 64) dot(ex + (side ? 1 : 0), ey + eh - 1, I.hairL);
    });
    // 눈썹 (48 이상, 살이 드러난 곳에만)
    if (sp.brow != null && size >= 48) sp.eyes.forEach((e, k) => {
      const out = side ? 1 : (k === 0 ? -1 : 1), bw = size === 64 ? 3 : 2, by = y0 + sp.brow + (f.brows === 'up' ? -1 : 0), bx = x0 + e[0] + off(sp.brow) - (size === 64 && !side && k === 1 ? 0 : 0);
      for (let i = 0; i < bw; i++) { const inner = side ? i === 0 : (out < 0 ? i === bw - 1 : i === 0); const dy = f.brows === 'down' && inner ? 1 : f.brows === 'worry' && !inner ? 1 : 0; if (skin(bx + i, by + dy)) put(bx + i, by + dy, I.hairD); }
    });
    if (sp.nose && !side) dot(x0 + sp.nose[0] + off(sp.nose[1]), y0 + sp.nose[1], I.skinD);
    // 입
    const mx = x0 + sp.mouth[0] + off(sp.mouth[1]), my = y0 + sp.mouth[1], M = f.mouth, m = I.mouth;
    if (side) {
      const w2 = size === 32 ? 1 : 2;
      if (M === 'open' || M === 'o' || M === 'grin') { for (let i = 0; i < w2; i++) { dot(mx + i, my, I.ink); if (size > 32) dot(mx + i, my + 1, M === 'grin' ? I.white : I.ink); } }
      else if (M === 'smile') { for (let i = 0; i < w2; i++) dot(mx + i, my, m); dot(mx - 1, my - 1, m); }
      else if (M === 'frown' || M === 'wavy') { for (let i = 0; i < w2; i++) dot(mx + i, my, m); dot(mx - 1, my + 1, m); }
      else for (let i = 0; i < w2; i++) dot(mx + i, my, I.skinD);
      return;
    }
    if (size === 32) {
      if (M === 'flat') { dot(mx, my, sp.rest === 'lips' ? m : I.skinD); dot(mx + 1, my, sp.rest ? m : I.skinD); }   // 다문 입도 사람마다 다르다
      else if (M === 'smile') { dot(mx - 1, my, I.skinD); dot(mx, my, m); dot(mx + 1, my, m); dot(mx + 2, my, I.skinD); }
      else if (M === 'grin') { dot(mx - 1, my - 1, m); dot(mx, my, I.white); dot(mx + 1, my, I.white); dot(mx + 2, my - 1, m); }
      else if (M === 'open') { dot(mx, my, I.ink); dot(mx + 1, my, I.ink); }
      else if (M === 'o') { dot(mx, my, I.ink); dot(mx, my - 1, I.ink); }
      else if (M === 'frown') { dot(mx, my, m); dot(mx + 1, my, m); dot(mx - 1, my + 1, I.skinD); dot(mx + 2, my + 1, I.skinD); }
      else { dot(mx - 1, my, m); dot(mx + 1, my - 1, m); dot(mx + 2, my, m); }
      return;
    }
    const w = size === 64 ? 4 : 2, L = mx, R = mx + w - 1;
    if (M === 'flat') for (let i = 0; i < w; i++) dot(L + i, my, I.skinD);
    else if (M === 'smile') { for (let i = 0; i < w; i++) dot(L + i, my, m); dot(L - 1, my - 1, m); dot(R + 1, my - 1, m); }
    else if (M === 'grin') { for (let i = -1; i <= w; i++) { dot(L + i, my - 1, I.white); dot(L + i, my, i === -1 || i === w ? m : I.ink); } for (let i = 0; i < w; i++) dot(L + i, my + 1, m); dot(L - 2, my - 2, m); dot(R + 2, my - 2, m); }
    else if (M === 'open') { for (let i = 0; i < w; i++) { dot(L + i, my - 1, I.ink); dot(L + i, my, I.ink); if (size === 64) dot(L + i, my + 1, m); } }
    else if (M === 'o') { const c = L + (w >> 1) - 1; for (let j = -1; j <= (size === 64 ? 1 : 0); j++) { dot(c, my + j, I.ink); dot(c + 1, my + j, I.ink); } }
    else if (M === 'frown') { for (let i = 0; i < w; i++) dot(L + i, my - 1, m); dot(L - 1, my, m); dot(R + 1, my, m); }
    else for (let i = -1; i <= w; i++) dot(L + i, my - ((i & 1) ? 1 : 0), m);
  }

  /* ── 한 장 그리기 ──────────────────────────────────── */
  function render(id, pose, size, opt = {}) {
    const P = norm(pose, id), R = RIG[id][size], U = size / 32, side = P.view === 'side'; N = size;
    const B = new Uint8Array(N * N), G = N - 2;
    const px = v => Math.round(v * U);
    const dirS = a => [Math.sin(a * DEG), Math.cos(a * DEG)];
    const cx = Math.round(N / 2) + px(P.x) + (side ? -1 : 0);
    const Tl = R.T + px(P.squash) * (R.T > 8 ? 1 : .5), lean = P.lean * DEG;
    const big = size >= 48, sh = c => (big ? SHADE[c] : 0);

    // 다리(골반 기준) → 가장 낮은 발을 땅에 놓는다
    const legOf = (k, a) => {
      const s = side ? 1 : (k === 'L' ? -1 : 1), ox = side ? (k === 'L' ? -.5 : .5) * (size / 32) : s * R.hip;
      const d1 = dirS(a[0]), d2 = dirS(a[1]);
      const knee = [ox + s * d1[0] * R.th, d1[1] * R.th], ank = [knee[0] + s * d2[0] * R.shn, knee[1] + d2[1] * R.shn];
      const fa = Math.abs(a[1]) < 12 ? 0 : a[1] * DEG, fd = side ? [Math.cos(fa), -Math.sin(fa)] : [s * .35, 0];   // 거의 선 정강이의 발은 바닥에 평평하다
      const toe = [ank[0] + fd[0] * R.fL, ank[1] + fd[1] * R.fL];
      return { ox, knee, ank, toe, low: Math.max(ank[1], toe[1]) + R.fH };
    };
    const LL = legOf('L', P.legs.L), LR = legOf('R', P.legs.R);
    const hipY = G - px(P.air) - Math.max(LL.low, LR.low, R.fH + 2) + (P.air ? 0 : 0);
    const H = [cx, hipY], S = [cx + Math.sin(lean) * Tl, hipY - Math.cos(lean) * Tl];
    const col = (k) => ({ pants: I.pants, shoe: I.shoe })[k];
    const drawLeg = (L, far) => {
      const a = [H[0] + L.ox, H[1]], k = [H[0] + L.knee[0], H[1] + L.knee[1]], n = [H[0] + L.ank[0], H[1] + L.ank[1]], t = [H[0] + L.toe[0], H[1] + L.toe[1]];
      const wm = (R.lW[0] + R.lW[1]) / 2;
      const seam = !side && !big && id === 'soi' && L === LL ? I.pantsD : sh(I.pants);                    // 32칸의 통바지: 두 다리 사이 솔기
      limb(a[0], a[1], k[0], k[1], R.lW[0], wm, I.pants, seam);
      limb(k[0], k[1], n[0], n[1], wm, R.lW[1], I.pants, seam);
      if (id === 'daon') { const u = Math.max(1, Math.round(U)); limb(n[0] - (n[0] - k[0]) * (u / R.shn), n[1] - (n[1] - k[1]) * (u / R.shn), n[0], n[1], R.lW[1] + (big ? 1 : 0), R.lW[1] + (big ? 1 : 0), I.acc); }
      if (side) {
        const fw = R.fH + 1, back = Math.max(1, Math.round(R.lW[1] / 2));
        const yc = Math.round(n[1] + 1e-6) + R.fH + (big ? 0 : 1) - fw / 2;          // 밑창의 아랫변을 칸에 맞춘다(두 발이 같은 줄에 선다)
        limb(n[0] - back, yc, t[0], yc + (t[1] - n[1]), fw, Math.max(1, fw - (big ? 1 : 0)), I.shoe);
        if (id === 'daon') limb(n[0] - back + .5, n[1] - 1, n[0] + back, n[1] - 1, 2, 2, I.shoe);
      } else if (!big) {                                    // 32칸 정면: 신은 바짓단 안쪽 끝에서 바깥으로만 한 칸 나온다. 두 밑창 사이가 붙지 않는다.
        const lw = Math.max(1, Math.round(R.lW[1])), xs = Math.round(n[0] - lw / 2), s = L === LL ? -1 : 1;
        box(s < 0 ? xs - 1 : xs, n[1], lw + 1, R.fH + 1, I.shoe);
        if (id === 'daon') box(xs, n[1] - 1, lw, 1, I.shoe);
      } else {
        const w = R.lW[1] + 1, s = L === LL ? -1 : 1;
        box(n[0] - w / 2 + (s > 0 ? 0 : -(big ? 1 : 0)), n[1], w + (big ? 1 : 0), R.fH + (size === 32 ? 1 : 0), I.shoe);
        if (id === 'daon') box(n[0] - R.lW[1] / 2, n[1] - 1, R.lW[1], 1, I.shoe);
      }
      if (big && id === 'hangyeol') { if (side) limb(n[0] - 1, n[1] + R.fH + .5, t[0], t[1] + R.fH + .5, 1, 1, I.shoeD); }
      if (far) shadeAll();
    };

    // 팔
    const armOf = (k, a) => {
      const s = side ? 1 : (k === 'L' ? -1 : 1), ox = side ? -R.d * .12 : s * (R.sh - R.aW / 2 + (size === 32 ? .5 : 1)), oy = R.aW / 2 + (big ? 1 : 0);
      const d1 = dirS(a[0]), d2 = dirS(a[1]);
      const o = [S[0] + ox, S[1] + oy], e = [o[0] + s * d1[0] * R.ua, o[1] + d1[1] * R.ua], w = [e[0] + s * d2[0] * R.fa, e[1] + d2[1] * R.fa];
      return { o, e, w, d2: [s * d2[0], d2[1]] };
    };
    const AL = armOf('L', P.arms.L), AR = armOf('R', P.arms.R);
    const sleeve = id === 'daon' ? I.inn : I.top;
    // 한결: 아래로 향한 손목이 후드 앞주머니 안에 들어가면 손은 보이지 않는다
    const inPocket = A => {
      if (id !== 'hangyeol') return false;
      const low = A.w[1] >= S[1] + (H[1] + R.hem + 1 - S[1]) * .5 && A.d2[1] > .3, dxw = A.w[0] - S[0];
      return low && (side ? dxw > -R.d * .2 && dxw < R.d * .52 + U * .5 && A.d2[0] > 0 : Math.abs(dxw) <= R.sh * .62 + U && A.d2[0] * (A === AL ? -1 : 1) < 0);
    };
    const drawArm = (A, far, part = 0) => {                 // part 1: 위팔만 · 2: 아래팔과 손만
      const pocketed = inPocket(A);
      if (part !== 2) limb(A.o[0], A.o[1], A.e[0], A.e[1], R.aW, R.aW, sleeve, sh(sleeve));
      if (part === 1) { if (far) shadeAll(); return; }
      limb(A.e[0], A.e[1], A.w[0], A.w[1], R.aW, Math.max(1, R.aW - (size === 64 ? 1 : 0)), sleeve, sh(sleeve));
      const hr = R.aW / 2 + (size === 32 ? 0 : .3), hx = A.w[0] + A.d2[0] * hr * .9, hy = A.w[1] + A.d2[1] * hr * .9;
      if (big && id !== 'daon') limb(A.w[0] - A.d2[0], A.w[1] - A.d2[1], A.w[0], A.w[1], R.aW, R.aW, SHADE[sleeve]);
      if (pocketed) { /* 손은 주머니 속 */ }
      else if (size === 32) box(hx - R.aW / 2, hy - R.aW / 2, Math.max(2, R.aW - (id === 'daon' ? 1 : 0)), id === 'hangyeol' && Math.abs(A.d2[0]) < .5 ? 1 : 2, I.skin);   // 큰 소매가 손등을 반쯤 덮는다
      else disc(hx, hy, hr + .25, I.skin);
      if (far) shadeAll();
    };

    // 몸통
    const torso = () => {
      const hem = R.hem, hx = H[0], hy = H[1] + hem + 1, sx = S[0], sy = S[1];
      if (side) {
        const f = [Math.cos(lean), Math.sin(lean)], d = R.d, df = d * .52, db = d * .48, q = (p, k) => [p[0] + f[0] * k, p[1] + f[1] * k];
        const sw = px(P.cloth * .5);
        if (id === 'soi') {                                  // 셔츠 위에 긴 카디건: 자락이 허벅지에서 벌어진다
          poly([q(S, -db + 1), q(S, df - 1), q([hx, hy], df), q([hx, hy], -db)], I.inn);
          const tl = R.th * .8, bx = hx - sw;
          poly([q(S, -db), q(S, df * .2), [hx + df * .2, hy], [bx + df * .6, hy + tl], [bx - db - 1, hy + tl], q([hx, hy - 1], -db - .5)], I.top);
          if (big) limb(bx - db - 1, hy + tl - .5, bx + df * .6, hy + tl - .5, 1, 1, I.topD);
        } else if (id === 'daon') {                          // 티 위에 두툼한 조끼
          poly([q(S, -db + 1.5), q(S, df - 1.5), q([hx, hy], df - 1), q([hx, hy], -db + 1)], I.inn);
          const wy = sy + (hy - sy) * .72, wx = sx + (hx - sx) * .72;
          poly([q(S, -db), q(S, df), q([wx, wy], df + .6 + (P.cloth > 0 ? 1 : 0)), q([wx, wy], -db - .4)], I.top);
          if (big) for (let k = 1; k < 3; k++) { const yy = sy + (wy - sy) * k / 3, xx = sx + (wx - sx) * k / 3; limb(xx - db, yy, xx + df, yy, 1, 1, I.topD); }
          if (big) limb(wx - db, wy - .5, wx + df + .6, wy - .5, 1, 1, I.topD);
        } else {                                             // 큰 후드티: 밑단이 골반 아래로, 목 뒤에 후드
          poly([q(S, -db + .5), q(S, df - .5), q([hx, hy], df + .3), q([hx, hy], -db - .3)], I.top);
          if (big) limb(hx - db, hy - .5, hx + df, hy - .5, 1, 1, I.topD);
          if (size === 64) limb(hx - db, hy - 1.5, hx + df, hy - 1.5, 1, 1, I.topD);
          const hw2 = d * .27 + .4, hx2 = sx - db + hw2 * .1 - Math.max(0, sw), hy2 = sy + hw2 * .8 - Math.max(0, sw) * 1.2;
          disc(hx2, hy2, hw2, I.top); if (big) { disc(hx2 + .6, hy2 + .2, hw2 - 1.2, I.topD); }
          if (big) { const pk = sy + (hy - sy) * .62; limb(sx + df * .1, pk, sx + df, pk + 1, 1, 1, I.topD); }
        }
      } else {
        const tilt = Math.sin(lean) * R.sh * .5;
        if (id === 'soi') {
          poly([[sx - R.sh + 1, sy - tilt], [sx + R.sh - 1, sy + tilt], [hx + R.hw, hy], [hx - R.hw, hy]], I.inn);
          const tl = R.th * .8, sw = px(P.cloth * .5), o = Math.max(1, R.sh * .34);
          poly([[sx - R.sh, sy - tilt], [sx - o, sy], [hx - o - .5, hy], [hx - o - .5 + sw, hy + tl], [hx - R.hw - 1.2 - U * 1.3 + sw - Math.abs(sw) * .3, hy + tl], [hx - R.hw - .8, hy - 1]], I.top);
          poly([[sx + R.sh, sy + tilt], [sx + o, sy], [hx + o + .5, hy], [hx + o + .5 + sw, hy + tl], [hx + R.hw + 1.2 + U * 1.3 + sw + Math.abs(sw) * .3, hy + tl], [hx + R.hw + .8, hy - 1]], I.top);
          if (big) { limb(sx - o + .5, sy + 1, hx - o, hy + tl, 1, 1, I.topD); limb(sx + o - .5, sy + 1, hx + o, hy + tl, 1, 1, I.topD); }
          if (size === 64) for (let k = 1; k < 4; k++) put(Math.round(sx), Math.round(sy + 2 + k * 3), I.innD);
        } else if (id === 'daon') {
          poly([[sx - R.sh + 1, sy - tilt], [sx + R.sh - 1, sy + tilt], [hx + R.hw, hy], [hx - R.hw, hy]], I.inn);
          const wy = sy + (hy - sy) * .72, fl = P.cloth ? 1 : 0;
          poly([[sx - R.sh, sy - tilt], [sx + R.sh, sy + tilt], [hx + R.hw + .8 + fl, wy], [hx - R.hw - .8 - fl, wy]], I.top);
          const vy = sy + (wy - sy) * .45; poly([[sx - R.nW / 2 - .5, sy - 1], [sx + R.nW / 2 + .5, sy - 1], [sx, vy]], I.inn);
          if (big) { for (let k = 1; k < 3; k++) { const yy = sy + (wy - sy) * k / 3; limb(sx - R.sh, yy, sx + R.sh, yy, 1, 1, I.topD); } limb(sx, vy, sx, wy, 1, 1, I.topD); limb(hx - R.hw - 1, wy - .5, hx + R.hw + 1, wy - .5, 1, 1, I.topD); }
        } else {
          poly([[sx - R.sh, sy - tilt + 1], [sx - R.sh + 1, sy - tilt], [sx + R.sh - 1, sy + tilt], [sx + R.sh, sy + tilt + 1], [hx + R.hw + .5, hy], [hx - R.hw - .5, hy]], I.top);
          const cw = R.nW / 2 + (size === 32 ? 1 : 2); disc(sx - cw - .3 * U, sy - .3 * U, 1.4 * U, I.top); disc(sx + cw + .1 * U, sy + .1 * U, 1.05 * U, I.top); box(sx - cw, sy - 1, cw * 2, big ? 2 : 1, I.topD);   // 목 양옆으로 접힌 후드
          if (big) { limb(hx - R.hw, hy - .5, hx + R.hw, hy - .5, 1, 1, I.topD); if (size === 64) limb(hx - R.hw, hy - 1.5, hx + R.hw, hy - 1.5, 1, 1, I.topD); }
          const py = sy + (hy - sy) * .58, pw = R.sh * .62; if (big) { limb(sx - pw, py, sx + pw, py, 1, 1, I.topD); limb(sx - pw - 1, py + 1, sx - pw - 1, hy - 2, 1, 1, I.topD); limb(sx + pw + 1, py + 1, sx + pw + 1, hy - 2, 1, 1, I.topD); }
          else { put(Math.round(sx - 2), Math.round(py + 1), I.topD); put(Math.round(sx + 1), Math.round(py + 1), I.topD); }
          const sl = big ? Math.round(R.T * .38) : 2, sw = Math.round(P.cloth * (big ? 1 : .5));              // 후드 끈
          for (let k = 0; k < sl; k++) { const o = Math.round(sw * k / sl); put(Math.round(sx) - (big ? 2 : 1) + o, Math.round(sy) + 1 + k, I.acc); if (k < sl - 1) put(Math.round(sx) + (big ? 1 : 0) + o, Math.round(sy) + 1 + k, I.acc); }
        }
      }
    };
    const neckHead = () => {
      const nx = S[0] + (side ? Math.max(1, Math.round(U)) * .6 + Math.sin(lean) * R.neck : 0), ny = S[1];
      box(nx - R.nW / 2 + (side ? 0 : 0), ny - R.neck - 1, side ? Math.max(2, R.nW - (big ? 1 : 0)) : R.nW, R.neck + 2, I.skinD);
      const hx = nx + (side ? Math.max(0, Math.round(U * .5)) + Math.sin(P.head.tilt * DEG) * 1.5 * U : Math.sin(P.head.tilt * DEG) * 1.2 * U), hy = ny - R.neck + px(P.head.dy) + (size === 32 ? 0 : 0);
      return head(id, P.view, size, hx, hy, P);
    };
    const pony = (hd) => {                                  // 소이의 포니테일: 머리끈에서 두 마디로 늘어진다
      if (id !== 'soi') return;
      const len = R.T * .85, w0 = size === 32 ? 2 : size === 48 ? 3 : 4;
      if (side) {
        const a = hd.sp.pony, o = [hd.x0 + a[0] + hd.off(a[1]), hd.y0 + a[1] + .5], ang = (-28 - P.hair * 30) * DEG, ang2 = (-8 - P.hair * 34) * DEG;
        const m = [o[0] + Math.sin(ang) * len * .5, o[1] + Math.cos(ang) * len * .5], e = [m[0] + Math.sin(ang2) * len * .6, m[1] + Math.cos(ang2) * len * .6];
        limb(o[0], o[1], m[0], m[1], w0, w0, I.hair, sh(I.hair)); limb(m[0], m[1], e[0], e[1], w0, Math.max(1, w0 - 2), I.hair, sh(I.hair));
      } else {
        const o = [hd.x0 + hd.w - .5, hd.y0 + 1.5 * U], sw = P.hair * U * 1.4, m = [o[0] + 1.6 * U + sw * .4, o[1] + len * .55], e = [o[0] + 2.2 * U + sw, o[1] + len * 1.25];
        limb(o[0], o[1], m[0], m[1], w0 + 1, w0 + 1, I.hair, sh(I.hair)); limb(m[0], m[1], e[0], e[1], w0 + 1, Math.max(1, w0 - 1), I.hair, sh(I.hair));
        disc(o[0] + .2, o[1] + .3, size === 32 ? 1.2 : 1.2 * U, I.acc);
      }
    };

    // 32칸에서 주머니에 넣은 팔은 아래팔을 윤곽 없이 올린다(몸통 위에 얼룩이 남지 않고 팔꿈치만 바깥에 남는다).
    const nearArm = A => { if (!big && inPocket(A)) { over(B, () => drawArm(A, false, 1)); over(B, () => drawArm(A, false, 2), false); } else over(B, () => drawArm(A, false)); };
    let hd = null;
    if (side) {
      over(B, () => drawArm(AL, true), false);
      over(B, () => drawLeg(LL, true));
      over(B, () => drawLeg(LR, false));
      over(B, torso);
      over(B, () => { const keep = T; hd = neckHead(); T = new Uint8Array(N * N); pony(hd); });   // 포니테일 먼저
      over(B, () => { hd = neckHead(); });
      nearArm(AR);
    } else {
      for (const k of P.behind) if (k === 'armL' || k === 'armR') over(B, () => drawArm(k === 'armL' ? AL : AR, true), false);
      over(B, () => drawLeg(LL, false)); over(B, () => drawLeg(LR, false), false);
      over(B, () => { hd = neckHead(); T = new Uint8Array(N * N); pony(hd); }, false);
      over(B, torso);
      over(B, () => { hd = neckHead(); });
      if (!P.behind.includes('armL')) nearArm(AL);
      if (!P.behind.includes('armR')) nearArm(AR);
    }
    if (opt.prop !== false && P.prop) over(B, () => prop(P.prop, AL, AR, side, size, U));

    if (P.flip) for (let y = 0; y < N; y++) for (let x = 0; x < N >> 1; x++) { const a = y * N + x, b = y * N + (N - 1 - x), t = B[a]; B[a] = B[b]; B[b] = t; }
    // 바깥 외곽선
    const O = new Uint8Array(B);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = y * N + x; if (B[p]) continue; if ((x > 0 && B[p - 1]) || (x < N - 1 && B[p + 1]) || (y > 0 && B[p - N]) || (y < N - 1 && B[p + N])) O[p] = I.ink; }
    if (opt.rim) { const Q = new Uint8Array(O); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = y * N + x; if (O[p]) continue; if ((x > 0 && O[p - 1]) || (x < N - 1 && O[p + 1]) || (y > 0 && O[p - N]) || (y < N - 1 && O[p + N])) Q[p] = I.rim; } O.set(Q); }
    if (opt.silhouette) for (let p = 0; p < N * N; p++) if (O[p]) O[p] = O[p] === I.rim ? I.rim : I.ink;
    if (opt.fx !== false && P.fx.length && hd) { T = O; effects(P.fx, hd, P.flip, size, U, G, cx); }
    return O;
  }

  /* ── 소품과 기호 ───────────────────────────────────── */
  function prop(name, AL, AR, side, size, U) {
    const u = v => Math.max(1, Math.round(v * U)), h = AR.w, m = [(AL.w[0] + AR.w[0]) / 2, (AL.w[1] + AR.w[1]) / 2];
    if (name === 'phone') { box(h[0] - u(1) / 2 + (side ? u(.5) : 0), h[1] - u(2.5), u(1.4), u(3), I.prop); if (size > 32) box(h[0] - u(1) / 2 + (side ? u(.5) : 0), h[1] - u(2.5) + 1, u(1.4), u(1.5), I.propL); }
    else if (name === 'cup') { box(h[0] - u(1), h[1] - u(2), u(2), u(2.2), I.propL); box(h[0] - u(1), h[1] - u(2), u(2), 1, I.prop); }
    else if (name === 'book') { box(m[0] - u(2.5), m[1] - u(2.4), u(5), u(3), I.propL); box(m[0] - .5, m[1] - u(2.4), 1, u(3), I.prop); box(m[0] - u(2.5), m[1] + u(.5), u(5), 1, I.prop); }
    else if (name === 'lens') { const r = u(1.8); disc(h[0] + u(1.5), h[1] - u(2.5), r + .6, I.prop); disc(h[0] + u(1.5), h[1] - u(2.5), r - .5, I.propL); limb(h[0], h[1], h[0] + u(.8), h[1] - u(1.2), u(.8), u(.8), I.prop); }
    else if (name === 'laptop') {
      if (side) { const bx = Math.max(AL.w[0], AR.w[0]) - u(2), by = Math.max(AL.w[1], AR.w[1]) + u(.6); box(bx, by, u(5.5), u(.8), I.prop); limb(bx + u(5.2), by, bx + u(6.4), by - u(4), u(.8), u(.8), I.prop); if (size > 32) limb(bx + u(4.4), by - u(.6), bx + u(5.4), by - u(3.6), 1, 1, I.propL); }
      else { box(m[0] - u(3.5), m[1] - u(2.5), u(7), u(4.5), I.prop); box(m[0] - u(3.5), m[1] + u(2), u(7), 1, I.propD); box(m[0] - .5, m[1] - u(.6), u(.9), u(.9), I.propL); }
    }
  }
  const GLY = { z: ['###', '..#', '.#.', '###'], q: ['##.', '..#', '.#.', '...', '.#.'], b: ['#', '#', '#', '.', '#'], n: ['.##', '.#.', '.#.', '##.', '##.'] };
  function effects(list, hd, flip, size, U, G, cx) {
    const u = v => Math.round(v * U), f = I.fx, s = Math.max(1, Math.round(U));
    // 기호는 먼저 모아 두었다가, 묶음 전체가 테두리 한 칸 안쪽에 들어오도록 옮겨서 찍는다(크기가 달라도 잘리지 않는다).
    let cells = [];
    const put = (x, y, c) => cells.push([Math.round(x), Math.round(y), c]);
    const box = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cells.push([x + i, y + j, c]); };
    const disc = (ox, oy, r, c) => { for (let y = Math.floor(oy - r); y <= Math.ceil(oy + r); y++) for (let x = Math.floor(ox - r); x <= Math.ceil(ox + r); x++) if ((x + .5 - ox) ** 2 + (y + .5 - oy) ** 2 <= r * r) cells.push([x, y, c]); };
    const flush = () => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of cells) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); }
      const dx = x1 > N - 2 ? N - 2 - x1 : x0 < 1 ? 1 - x0 : 0, dy = y0 < 1 ? 1 - y0 : y1 > N - 2 ? N - 2 - y1 : 0;
      for (const c of cells) { const X = c[0] + dx, Y = c[1] + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) T[Y * N + X] = c[2]; }
      cells = [];
    };
    const gly = (g, x, y, k = 1) => GLY[g].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') box(x + i * k, y + j * k, k, k, f); });
    const top = Math.max(1, hd.y0), right = Math.min(N - 4 * s, (flip ? N - hd.x0 : hd.x0 + hd.w) + s), left = Math.max(1, (flip ? N - hd.x0 - hd.w : hd.x0) - 4 * s);
    for (const item of list) {
      const name = Array.isArray(item) ? item[0] : item, ph = clamp(Array.isArray(item) ? item[1] : 0, 0, 1);
      if (name === 'zzz') { for (let k = 0; k < 3; k++) { const t = (ph + k / 3) % 1; if (k === 2 && size === 32) continue; gly('z', right + u(t * 4) + k * s, top + u(2 - t * 5) - k * 2 * s, k === 2 || size === 64 ? s : Math.max(1, s - (k === 0 ? 1 : 0))); } }
      else if (name === 'sweat') { const x = right - s, y = top + u(2 + ph * 3); box(x, y, s, s, f); box(x - (s > 1 ? 0 : 0), y + s, s + (s > 1 ? 1 : 1), s + 1, f); put(x, y + s, I.white); }
      else if (name === 'spark' || name === 'star') { const pts = [[right + s, top + u(1)], [left, top + u(3)], [right + 2 * s, top + u(7)]]; pts.forEach((p, k) => { const on = ((ph * 3 + k) % 3) < 2, r = name === 'star' || k === 0 ? s : Math.max(1, s - 1); if (!on) return; box(p[0], p[1] - r, r, 3 * r, f); box(p[0] - r, p[1], 3 * r, r, f); if (name === 'star') put(p[0], p[1], I.white); }); }
      else if (name === 'dots') { const n = 1 + Math.floor(ph * 2.99); for (let k = 0; k < n; k++) box(cx - 3 * s + k * 3 * s + (flip ? 0 : 0), Math.max(0, top - 3 * s), s + (size === 32 ? 1 : 0), s + (size === 32 ? 1 : 0), f); }
      else if (name === 'q') gly('q', right, Math.max(0, top - s + u(-ph * 1)), s);
      else if (name === 'bang') gly('b', right + s, Math.max(0, top - s - u(ph * 1)), s + (size === 32 ? 0 : 0));
      else if (name === 'note') gly('n', right, Math.max(0, top + u(1 - ph * 3)), s);
      else if (name === 'dust') { const x = (flip ? cx + u(3 + ph * 3) : cx - u(5 + ph * 3)), y = G - u(1 + ph * 2); disc(x, y, s * (1.6 - ph), f); disc(x - (flip ? -1 : 1) * 3 * s, y + s, s * (1.2 - ph * .6), f); }
      flush();
    }
  }

  /* ── 공개 인터페이스 ───────────────────────────────── */
  function colors(id, opt) { const p = { ...PAL[id], ...COMMON }, out = new Array(32).fill(null); for (const k in I) if (p[k]) out[I[k]] = p[k]; if (opt.rim) out[I.rim] = opt.rim; if (opt.silhouette) out[I.ink] = typeof opt.silhouette === 'string' ? opt.silhouette : '#221a2e'; return out.map(h => (h ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : null)); }
  function paint(ctx, O, size, id, opt, dx) {
    const img = ctx.createImageData(size, size), c = colors(id, opt);
    for (let p = 0; p < size * size; p++) { const k = c[O[p]]; if (!k) continue; img.data[p * 4] = k[0]; img.data[p * 4 + 1] = k[1]; img.data[p * 4 + 2] = k[2]; img.data[p * 4 + 3] = 255; }
    ctx.putImageData(img, dx, 0);
  }
  const fit = s => (SIZES.includes(+s) ? +s : 64);
  function draw(canvas, id, pose, opt = {}) {
    const size = fit(opt.size); if (!PAL[id]) return canvas;
    if (canvas.width !== size || canvas.height !== size) { canvas.width = size; canvas.height = size; }
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, size, size);
    paint(ctx, render(id, pose, size, opt), size, id, opt, 0);
    return canvas;
  }
  function frames(id, state) {
    const m = window.CHAR_MOTION && window.CHAR_MOTION[id] && window.CHAR_MOTION[id][state];
    if (m && Array.isArray(m.frames) && m.frames.length) return { loop: m.loop !== false, frames: m.frames.map(f => ({ ...f, dur: Math.max(16, Math.round(+f.dur || 120)) })) };
    const side = ['walking', 'running', 'searching', 'working'].includes(state);
    return { loop: true, frames: [{ ...(side ? POSE.side : POSE.front), dur: 400 }] };
  }
  function sheet(id, state, size, opt = {}) {
    size = fit(size); const f = frames(id, state).frames, cv = document.createElement('canvas'); cv.width = size * f.length; cv.height = size;
    const ctx = cv.getContext('2d'); f.forEach((p, i) => paint(ctx, render(id, p, size, opt), size, id, opt, i * size));
    return cv;
  }

  return { version: VERSION, list: LIST, sizes: SIZES, states: STATES, pose: POSE, frames, draw, sheet, rig: (id, size) => ({ ...RIG[id][fit(size)] }) };
})();
