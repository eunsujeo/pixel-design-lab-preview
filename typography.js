const { key, fonts, limits, defaults, normalize, read, save, paint } = window.WorkshopType;
const template = document.querySelector('#sample');
const baseline = document.querySelector('#baseline');
const draftSheet = document.querySelector('#draft');
const apply = document.querySelector('#apply');
const restore = document.querySelector('#restore');
const pin = document.querySelector('#pin');
const unpin = document.querySelector('#unpin');
const applyState = document.querySelector('#apply-state');
const notice = document.querySelector('#comparison-notice');
const controls = Object.fromEntries(['size', 'weight', 'spacing', 'leading'].map(name => [name, document.getElementById(name)]));
const families = {
  heading: document.getElementById('heading-font'),
  body: document.getElementById('body-font'),
};
let applied = read();
let draft = normalize(applied || defaults);
let pinned = null;
let role = 'heading';

for (const sheet of [baseline, draftSheet]) sheet.append(template.content.cloneNode(true));
for (const [target, select] of Object.entries(families)) {
  for (const [id, font] of Object.entries(fonts)) select.add(new Option(font.label, id));
  select.value = draft[target].font;
  select.addEventListener('change', () => {
    draft[target].font = select.value;
    draft = normalize(draft);
    updateControls();
    updateDraft();
  });
}

function fontSummary(target, pair) {
  const definition = document.createElement('dl');
  for (const [name, label] of [['heading', '제목'], ['body', '본문']]) {
    const font = fonts[pair?.[name]?.font || 'system'];
    const line = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    const fallback = document.createElement('small');
    fallback.textContent = '한글 ' + (font.korean === '기기의 한글 시스템 서체' ? '시스템 서체' : font.korean);
    description.append(font.label, fallback);
    line.append(term, description);
    definition.append(line);
  }
  target.replaceChildren(definition);
}

function readouts() {
  const { size, spacing, leading } = draft[role];
  for (const [name, value] of Object.entries({
    size: size + ' px',
    spacing: (spacing / 100).toFixed(2) + ' em',
    leading: leading + '%',
  })) {
    document.querySelector('#' + name + '-output').value = value;
    controls[name].setAttribute('aria-valuetext', value);
  }
}

function updateControls() {
  const active = draft[role];
  const weights = fonts[active.font].weights;
  controls.weight.replaceChildren(...weights.map(value => new Option(String(value), String(value))));
  controls.weight.disabled = weights.length === 1;
  document.querySelector('#weight-note').textContent = weights.length === 1 ? '이 서체는 400 굵기를 제공합니다.' : '';
  for (const [name, element] of Object.entries(controls)) {
    if (name !== 'weight') [element.min, element.max] = limits[role][name];
    element.value = active[name];
  }
  readouts();
  showDerivedSizes();
}

function showDerivedSizes() {
  const readout = document.querySelector('#derived-sizes');
  readout.hidden = role !== 'heading';
  if (readout.hidden) return;
  const sizes = [['section', '목차'], ['card', '수업명'], ['wordmark', '워드마크']].map(([name, label]) => {
    const node = draftSheet.querySelector('[data-type-role="' + name + '"]');
    const pixels = Math.round(parseFloat(getComputedStyle(node).fontSize) * 100) / 100;
    return label + ' ' + pixels + 'px';
  });
  readout.textContent = sizes.join(' · ');
}

function updateDraft() {
  paint(draftSheet.querySelector('.sample'), draft);
  fontSummary(document.querySelector('#draft-fonts'), draft);
  showDerivedSizes();
}

function updateBaseline() {
  document.querySelector('#baseline-title').textContent = pinned ? '고정한 조합' : '기존 공방';
  paint(baseline.querySelector('.sample'), pinned);
  fontSummary(document.querySelector('#baseline-fonts'), pinned);
  unpin.hidden = !pinned;
}

function showApplied(message) {
  restore.disabled = !applied;
  applyState.textContent = message || (applied
    ? '공방 사용 중 · ' + fonts[applied.heading.font].label + ' / ' + fonts[applied.body.font].label
    : '공방 사용 중 · 기본 디자인');
}

for (const element of document.querySelectorAll('input[name="role"]')) {
  element.addEventListener('change', () => {
    role = element.value;
    updateControls();
  });
}
for (const [name, element] of Object.entries(controls)) {
  element.addEventListener(name === 'weight' ? 'change' : 'input', () => {
    draft[role][name] = Number(element.value);
    readouts();
    paint(draftSheet.querySelector('.sample'), draft);
    showDerivedSizes();
  });
}

pin.addEventListener('click', () => {
  pinned = normalize(draft);
  updateBaseline();
  notice.textContent = '현재 실험 조합을 A에 고정했습니다.';
});
unpin.addEventListener('click', () => {
  pinned = null;
  updateBaseline();
  pin.focus();
  notice.textContent = 'A에 기존 공방 서체를 표시합니다.';
});
const comparison = document.querySelector('.comparison');
const mobileSides = [...comparison.querySelectorAll('[data-side]')];
for (const button of mobileSides) {
  button.addEventListener('click', () => {
    comparison.dataset.mobileSide = button.dataset.side;
    for (const control of mobileSides) control.setAttribute('aria-pressed', String(control === button));
  });
}
apply.addEventListener('click', () => {
  if (!save(draft)) {
    showApplied('브라우저 설정을 저장할 수 없습니다.');
    return;
  }
  applied = normalize(draft);
  showApplied('적용 완료 · 공방에서 확인할 수 있습니다.');
});
restore.addEventListener('click', () => {
  if (!save(null)) {
    showApplied('브라우저 설정을 복구할 수 없습니다.');
    return;
  }
  applied = null;
  apply.focus();
  showApplied('복구 완료 · 공방이 기본 디자인으로 돌아갔습니다.');
});
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  applied = read();
  showApplied();
});

updateControls();
updateDraft();
updateBaseline();
showApplied();
