const previous = new URLSearchParams(location.search).get('v') === '1';
const library = previous ? '../pixel-commons/lib/' : './lib/';
const style = document.createElement('link');
style.rel = 'stylesheet';
style.href = library + 'pixel-commons.css';
document.head.prepend(style);
const { enhance } = await import(library + 'components.js');
const id = name => document.getElementById(name);
const title = id('name');
const period = id('period');
const attach = id('attach');
const notify = id('notify');
const dialog = id('confirmation');
let published = false;
let syncing = false;

function tell(message) {
  if (window.parent !== window) window.parent.postMessage(message, location.origin);
}

function state() {
  return {
    title: title.value, period: period.value, attach: attach.checked, notify: notify.checked,
    tab: document.querySelector('[aria-selected="true"]').id, published
  };
}

function paint() {
  const valid = Boolean(title.value.trim());
  title.setAttribute('aria-invalid', String(!valid));
  const progress = published ? 100 : valid ? 75 : 50;
  id('progress').value = progress;
  id('percent').textContent = progress + '%';
  id('status').textContent = published ? '발행 완료' : '초안';
  id('status').dataset.tone = published ? 'success' : 'neutral';
  id('publish').disabled = !valid || published;
  id('summary-title').textContent = valid ? title.value : '제목 미입력';
  id('dialog-name').textContent = title.value;
  id('summary-details').textContent = [period.value, attach.checked ? '데이터 첨부' : '첨부 없음', notify.checked ? '알림 켬' : '알림 끔'].join(' · ');
}

function broadcast() {
  paint();
  if (!syncing) tell({ kind: 'report', data: state() });
}

enhance(id('sheet'));
id('fields').addEventListener('input', () => { published = false; broadcast(); });
document.addEventListener('pc:tabchange', broadcast);
dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'publish') { published = true; broadcast(); }
  dialog.returnValue = '';
});
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== window.parent) return;
  const { kind, prefs, data } = event.data ?? {};
  if (kind === 'appearance') {
    const root = document.documentElement;
    root.dataset.theme = prefs.theme;
    root.dataset.pixel = prefs.pixel;
    if (!previous && prefs.palette) root.dataset.palette = prefs.palette;
    else delete root.dataset.palette;
  } else if (kind === 'report') {
    syncing = true;
    title.value = data.title;
    period.value = data.period;
    attach.checked = data.attach;
    notify.checked = data.notify;
    published = data.published;
    if (['edit', 'summary'].includes(data.tab) && id(data.tab).getAttribute('aria-selected') !== 'true') {
      id(data.tab).click();
    }
    paint();
    syncing = false;
  }
});
new ResizeObserver(() => tell({ kind: 'height', height: document.body.getBoundingClientRect().height })).observe(document.body);
paint();
tell({ kind: 'ready' });
