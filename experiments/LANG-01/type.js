/* type.js — LANG-01 활자 견본: 같은 문구를 네 가지 글자로, 어색한 글자를 같은 크기로 */
(() => {
  'use strict';
  const BOLD = { t: 2, H: 18, W: 15, track: 2 }, THIN = { t: 1, H: 13, W: 11, track: 1 };
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  const set = (face, lines) => face === 'galmuri' ? KAN.fromFont(lines, { weight: 400 }) : face === 'thin' ? KAN.typeset(lines, THIN) : face === 'bold' ? KAN.typeset(lines, BOLD) : HAND.typeset(lines, BOLD);
  const paint = face => { const ink = css('--text'), fb = css('--fallback'); return face === 'hand' ? c => (c.hand ? ink : fb) : () => ink; };

  let phrase = document.querySelector('.pick [aria-pressed="true"]').dataset.phrase;
  function same() {
    for (const cv of document.querySelectorAll('#same canvas')) KAN.draw(cv, set(cv.dataset.face, [phrase]), +cv.dataset.cell, paint(cv.dataset.face), 0);
    const miss = [...new Set([...phrase].filter(c => c !== ' ' && !HAND.has(c)))];
    document.getElementById('fbnote').textContent = miss.length ? `칸 글자로 대체: ${miss.join(', ')}` : '모든 글자가 수제';
  }
  document.querySelector('.pick').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b);
    phrase = b.dataset.phrase; same();
  });

  /* 어색했던 글자: 무엇이 문제였고 어떻게 고쳤나 */
  const FIX = [
    ['씩', '쌍시옷', '칸 글자는 자리가 좁아 쌍시옷만 한 칸 굵기로 가늘어졌습니다. 글자 상자를 한 칸 넓히고 두 ㅅ을 같은 굵기로 세웠습니다.'],
    ['록', '첫소리 ㄹ', '세 가로획이 붙어 덩어리로 보였습니다. 획 사이를 한 칸씩 띄우고 ㅗ의 기둥을 한 칸으로 줄였습니다.'],
    ['출', 'ㅊ과 받침 ㄹ', 'ㅜ의 기둥이 받침에 닿아 있었습니다. ㅊ을 다섯 줄로 줄여 ㅜ와 받침 사이에 한 칸을 비웠습니다.'],
    ['관', 'ㄱ과 ㅘ', '작은 ㄱ과 짧은 ㅗ가 따로 놀았습니다. ㄱ의 폭을 ㅗ의 가로획과 맞추고 끝을 안으로 들였습니다.'],
    ['셀', 'ㅅ과 ㅔ', 'ㅅ의 사선이 한 칸씩 끊겨 보였습니다. 곧은 기둥에서 두 다리로 갈라지는 모양으로 바꿨습니다.'],
    ['주', 'ㅈ', '사선이 가늘고 가로획에서 떨어져 보였습니다. 계단을 세 칸 폭으로 두껍게 내렸습니다.'],
    ['2', '숫자 2', '칸 글자의 2는 직각으로만 꺾여 ㄹ처럼 읽혔습니다. 글자 높이를 한글과 맞추고 사선으로 내려 숫자로 읽히게 했습니다.'],
    ['4', '숫자 4', '칸 글자의 4는 위가 열린 상자여서 ㅂ이나 U와 헷갈렸습니다. 왼쪽 획을 사선으로 올리고 세로획을 아래로 뺐습니다.'],
  ];
  function fixes() {
    const host = document.getElementById('fixes'), big = innerWidth <= 800 ? 5 : 8;
    host.innerHTML = FIX.map(([ch, name, why]) => `<article class="fix"><h3>${ch} · ${name}</h3><p>${why}</p><div class="trio">${['galmuri', 'bold', 'hand'].map(f => `<figure><canvas data-face="${f}" data-ch="${ch}" role="img" aria-label="${{ galmuri: 'Galmuri11', bold: '굵은 칸 글자', hand: '수제 글리프' }[f]}로 그린 ${ch}"></canvas><figcaption>${{ galmuri: 'Galmuri11', bold: '칸 글자', hand: '수제' }[f]}</figcaption></figure>`).join('')}</div></article>`).join('');
    for (const cv of host.querySelectorAll('canvas')) { const f = cv.dataset.face; KAN.draw(cv, set(f, [cv.dataset.ch]), f === 'galmuri' ? Math.round(big * 1.5) : big, css('--text'), 1); }
  }
  function all() {
    const host = document.getElementById('set');
    host.innerHTML = HAND.chars.map(ch => `<canvas data-ch="${ch}" role="img" aria-label="${ch}"></canvas>`).join('');
    for (const cv of host.children) KAN.draw(cv, HAND.typeset([cv.dataset.ch], BOLD), 3, css('--text'), 0);
  }

  const run = () => { same(); fixes(); all(); };
  const ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('12px "LAND Galmuri"', '한칸씩0'), document.fonts.ready]).catch(() => {}) : Promise.resolve();
  ready.then(run);
  let rz, w = innerWidth; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(rz); rz = setTimeout(fixes, 140); });
})();
