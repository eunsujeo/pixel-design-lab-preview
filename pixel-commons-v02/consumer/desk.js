import { chart, enhance, icon, showToast } from './vendor/pixel-commons/index.js';
import { drawProof } from './artwork.js';
import { getProofs, filterProofs, saveDecision, statuses } from './queue.js';

const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 720px)');
const dialog = $('revision-dialog');
const tone = {waiting: 'accent', revision: 'warning', approved: 'success'};
const description = {
  tide: '둥근 해와 계단처럼 굴곡진 물결이 포개진 판화',
  stone: '둥근 돌 모양과 작은 망점이 겹쳐진 판화',
  window: '기울어진 창살과 직사각형 색면이 포개진 판화',
};
let selected = 'P-041';
let distribution;
let draftId;
let lastCounts = '';
const thumbnails = new Map();

for (const node of document.querySelectorAll('[data-icon]')) node.replaceWith(icon(node.dataset.icon));
enhance(document);
$('queue').open = !narrow.matches;
narrow.addEventListener('change', () => { $('queue').open = !narrow.matches; });
let dark = matchMedia('(prefers-color-scheme: dark)').matches;
try {
  const stored = localStorage.getItem('gyeop-print.theme');
  if (stored === 'light' || stored === 'dark') dark = stored === 'dark';
} catch {}
$('dark-mode').checked = dark;
function setTheme() { document.documentElement.dataset.theme = $('dark-mode').checked ? 'dark' : 'light'; }
setTheme();
$('dark-mode').addEventListener('change', () => {
  setTheme();
  try { localStorage.setItem('gyeop-print.theme', document.documentElement.dataset.theme); } catch {}
});

function swatch(label, color) {
  const name = document.createElement('span');
  name.className = 'swatch-label';
  const chip = document.createElement('i');
  chip.className = 'swatch';
  chip.style.setProperty('--ink', color);
  name.append(chip, label);
  return name;
}

function pickButton(proof) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.className = 'pc-button proof-pick';
  button.type = 'button';
  button.dataset.id = proof.id;
  button.setAttribute('aria-pressed', String(proof.id === selected));
  if (!thumbnails.has(proof.id)) {
    const preview = document.createElement('canvas');
    drawProof(preview, proof);
    const thumb = document.createElement('canvas');
    thumb.width = 80;
    thumb.height = 56;
    thumb.getContext('2d').drawImage(preview, 0, 0, 80, 56);
    thumbnails.set(proof.id, thumb.toDataURL());
  }
  const thumb = document.createElement('img');
  thumb.className = 'mini-print';
  thumb.alt = '';
  thumb.src = thumbnails.get(proof.id);
  const label = document.createElement('span');
  label.className = 'list-label';
  const info = document.createElement('span');
  info.className = 'list-meta';
  info.textContent = proof.id + ' · ' + statuses[proof.status];
  label.append(proof.title, info);
  button.append(thumb, label);
  li.append(button);
  return li;
}

function renderDetail(proof) {
  $('detail').hidden = !proof;
  if (!proof) return;
  $('proof-title').textContent = proof.title;
  $('proof-id').textContent = proof.id + ' / ' + proof.round + '차 교정';
  $('proof-status').textContent = statuses[proof.status];
  $('proof-status').dataset.tone = tone[proof.status];
  $('plate-code').textContent = proof.id + ' / ' + String(proof.round).padStart(2, '0');
  $('plate-format').textContent = proof.format + ' · 2도';
  $('maker').textContent = proof.maker;
  $('format').textContent = proof.format;
  $('edition').textContent = proof.edition + '부';
  $('due').textContent = proof.due;
  $('paper').replaceChildren(swatch(proof.paper, proof.sheet));
  $('inks').replaceChildren(...proof.inks.map(([label, color]) => swatch(label, color)));
  $('memo').textContent = proof.note;
  $('saved-feedback').textContent = proof.feedback || '';
  $('feedback-block').hidden = !proof.feedback;
  $('decision-actions').hidden = proof.status !== 'waiting';
  $('reopen').hidden = proof.status === 'waiting';
  const sheet = $('proof-sheet');
  sheet.setAttribute('aria-label', proof.title + '. ' + proof.inks.map(([name]) => name).join('·') + ' 두 색으로 찍은 ' + description[proof.art]);
  if (sheet.dataset.id !== proof.id) {
    drawProof(sheet, proof);
    sheet.dataset.id = proof.id;
  }
}

function render() {
  const all = getProofs();
  const filtered = filterProofs(all, $('find').value, $('status').value);
  if (!filtered.some(proof => proof.id === selected)) selected = filtered[0]?.id || '';
  $('proof-list').replaceChildren(...filtered.map(pickButton));
  $('match-count').textContent = filtered.length + '건';
  $('empty').hidden = filtered.length > 0;
  renderDetail(filtered.find(proof => proof.id === selected));
  const counts = Object.keys(statuses).map(key => all.filter(proof => proof.status === key).length);
  const summary = Object.values(statuses).map((status, index) => status + ' ' + counts[index] + '건').join(' · ');
  if ($('summary').textContent !== summary) $('summary').textContent = summary;
  if (counts.join() !== lastCounts) {
    if (distribution) distribution.update({values: counts});
    else distribution = chart($('distribution'), {type: 'bar', title: '교정지 수량', labels: Object.values(statuses), values: counts, unit: '건'});
    lastCounts = counts.join();
  }
}

$('proof-list').addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  selected = button.dataset.id;
  render();
  if (narrow.matches) $('queue').open = false;
  $('proof-title').focus();
});
$('find').addEventListener('input', render);
$('status').addEventListener('change', render);
$('reset').addEventListener('click', () => {
  $('find').value = '';
  $('status').value = 'all';
  render();
  $('find').focus();
});

function decide(id, status, feedback = '') {
  const proof = getProofs().find(item => item.id === id);
  if (!proof) return;
  const saved = saveDecision(id, status, feedback);
  if (dialog.open && saved) dialog.close();
  if (saved) {
    render();
    if (selected) $('proof-title').focus();
    else {
      $('queue').open = true;
      $('reset').focus();
    }
  }
  const name = status === 'waiting' ? '승인 대기로 되돌렸습니다.' : statuses[status] + '로 저장했습니다.';
  const message = saved ? proof.title + ' 교정지를 ' + name : '저장 공간에 접근할 수 없습니다. 브라우저 설정을 확인해 주세요.';
  showToast($('feedback-region'), message, {tone: saved ? 'success' : 'danger', duration: 6500});
}

$('approve').addEventListener('click', () => decide(selected, 'approved'));
$('reopen').addEventListener('click', () => decide(selected, 'waiting'));
$('request').addEventListener('click', () => {
  draftId = selected;
  $('revision-context').textContent = $('proof-title').textContent + ' · ' + draftId;
  $('feedback').value = '';
  clearError();
});
function clearError() {
  $('error').hidden = true;
  $('feedback').removeAttribute('aria-invalid');
  $('feedback').removeAttribute('aria-describedby');
}
$('feedback').addEventListener('input', clearError);
$('cancel').addEventListener('click', () => dialog.close());
$('revision-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!$('feedback').value.trim()) {
    $('feedback').setAttribute('aria-invalid', 'true');
    $('feedback').setAttribute('aria-describedby', 'error');
    $('error').hidden = false;
    $('feedback').focus();
    return;
  }
  decide(draftId, 'revision', $('feedback').value);
});
window.addEventListener('storage', event => {
  if (!event.key || event.key === 'gyeop-print.proof-decisions.v1') render();
});
render();
