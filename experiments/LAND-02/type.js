/* type.js — 활자 실험: 같은 문구를 Galmuri11 확대와 칸 글자로 나란히 그린다 */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const INK = '#120f2e', GAL = '#645a80', KANC = '#120f2e';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  // 한 줄: 이름표 + 가로로 넘길 수 있는 캔버스
  function line(host, who, sub, T, cell, color, label) {
    const row = el('div', 'line'), box = el('div', 'scroll'), cv = el('canvas');
    row.append(el('p', 'who', `${who}<small>${sub}</small>`), box); box.append(cv); host.append(row);
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label);
    KAN.draw(cv, T, cell, color, 0);
  }
  const K = (text, o) => KAN.typeset([text], o), G = (text, w = 400) => KAN.fromFont([text], { weight: w });
  const THIN = { t: 1, H: 12, W: 11, track: 1 }, BOLD = { t: 2, H: 16, W: 14, track: 2 }, HEAD = { t: 2, H: 18, W: 15, track: 2 }, FAT = { t: 3, H: 24, W: 20, track: 3 };

  function same() {
    const host = $('#same-list'); host.textContent = '';
    for (const text of ['한 칸씩 그리는 픽셀 아트', '네 가지 녹색으로 깊이 만들기', '창문 간격으로 움직임 그리기', '반사로 젖은 골목 그리기', '수업 목차 · 내 학습', '0:42 · 1 / 3 · 02 · PIXEL 2026']) {
      const set = el('div', 'set'); host.append(set);
      line(set, '<i class="key g"></i>Galmuri11', '12칸 × 4', G(text), 4, GAL, text + ' — Galmuri11');
      line(set, '<i class="key k"></i>칸 글자 가는 획', '12칸 × 4', K(text, THIN), 4, KANC, text + ' — 칸 글자 가는 획');
      line(set, '<i class="key k"></i>칸 글자 굵은 획', '16칸 × 3', K(text, BOLD), 3, KANC, text + ' — 칸 글자 굵은 획');
    }
  }

  function ladder() {
    const host = $('#ladder-list'); host.textContent = ''; const text = '픽셀 공방 내 학습 03';
    for (const [px, gc, ko, kc] of [[24, 2, THIN, 2], [36, 3, HEAD, 2], [48, 4, BOLD, 3], [72, 6, HEAD, 4]]) {
      const set = el('div', 'set'); host.append(set);
      line(set, '<i class="key g"></i>Galmuri11', `${px}px · 한 칸 ${gc}px`, G(text, px >= 48 ? 700 : 400), gc, GAL, `${text} — Galmuri11 ${px}px`);
      line(set, '<i class="key k"></i>칸 글자', `${px}px · 한 칸 ${kc}px · 획 ${ko.t}칸`, K(text, ko), kc, KANC, `${text} — 칸 글자 ${px}px`);
      const row = el('div', 'line'), box = el('div', 'scroll'), pr = el('p', 'pret', text); pr.style.fontSize = px + 'px'; box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', `Pretendard ${px}px 견본, 옆으로 넘겨 봅니다`);
      box.append(pr); row.append(el('p', 'who', `<i class="key p"></i>Pretendard<small>${px}px</small>`), box); set.append(row);
    }
  }

  function jamo() {
    const host = $('#jamo-list'); host.textContent = '';
    const sets = [['초성', '가나다라마바사아자차카타파하 까따빠싸짜'], ['중성', '아애야얘어에여예오와왜외요 우워웨위유으의이'], ['받침', '각간갇갈감갑갓강갖갗갘같갚갛 밖있'], ['겹받침', '닭값읽앉많삶넓핥읊싫없몫 곬'], ['가로 모임', '고노도로모보소오조초코토포호 구누두루무부수'], ['영문', 'ABCDEFGHIJKLM NOPQRSTUVWXYZ'], ['숫자·부호', '0123456789 0:42 1/3 +-×!?']];
    for (const [name, text] of sets) {
      const set = el('div', 'set'); host.append(set);
      line(set, name, '가는 획 13칸 × 3', K(text, { t: 1, H: 13, W: 11, track: 2 }), 3, KANC, name + ' ' + text);
      line(set, '', '굵은 획 18칸 × 3', K(text, { ...HEAD, track: 3 }), 3, KANC, name + ' ' + text + ' 굵은 획');
    }
  }

  function play() {
    const v = id => +$('#k-' + id).value, H = v('H'), W = Math.max(5, Math.round(H * v('W') / 100)), t = Math.min(v('t'), Math.max(1, (H - 3) / 4 | 0)), track = v('track'), cell = v('cell'), gap = $('#k-gap').checked && cell > 2 ? 1 : 0;
    const text = $('#k-text').value.trim() || '한 칸';
    $('#o-H').textContent = H + '칸'; $('#o-W').textContent = W + '칸'; $('#o-t').textContent = t + '칸'; $('#o-track').textContent = track + '칸'; $('#o-cell').textContent = cell + 'px';
    const T = K(text, { H, W, t, track });
    KAN.draw($('#play-kan'), T, cell, c => c.glyph === '칸' ? '#ffc95c' : '#f8efdc', gap);
    $('#play-read').textContent = `· 상자 ${W}×${H}칸 · 획 ${t}칸 · 화면 높이 ${H * cell}px`;
    const gc = Math.max(1, Math.round(H * cell / 12));
    KAN.draw($('#play-gal'), G(text, t > 1 ? 700 : 400), gc, '#9d8fd0', gap && gc > 2 ? 1 : 0);
    $('#play-read-g').textContent = `· 12칸 × ${gc} · 화면 높이 ${12 * gc}px`;
  }

  async function start() {
    try { await Promise.all([document.fonts.load('400 12px "LAND Galmuri"', '한칸A0'), document.fonts.load('700 12px "LAND Galmuri"', '한칸A0')]); } catch { /* 글꼴이 없으면 대체 글꼴로 뜬다 */ }
    same(); ladder(); jamo(); play();
    $('#knobs').addEventListener('input', play);
    document.body.dataset.ready = '';
  }
  start();
})();
