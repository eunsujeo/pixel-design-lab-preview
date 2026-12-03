const settings = document.querySelector('.settings');
const frames = [...document.querySelectorAll('iframe')];
let report = null;

function appearance() {
  return Object.fromEntries(new FormData(settings));
}

function send(frame, message) {
  frame.contentWindow.postMessage(message, location.origin);
}

function updateAppearance() {
  const prefs = appearance();
  document.documentElement.dataset.theme = prefs.theme;
  for (const frame of frames) send(frame, { kind: 'appearance', prefs });
}

settings.addEventListener('change', updateAppearance);
window.addEventListener('message', event => {
  if (event.origin !== location.origin) return;
  const active = frames.find(frame => frame.contentWindow === event.source);
  if (!active) return;
  const { kind, data, height } = event.data ?? {};
  if (kind === 'ready') {
    send(active, { kind: 'appearance', prefs: appearance() });
    if (report) send(active, { kind: 'report', data: report });
  } else if (kind === 'height' && Number.isFinite(height)) {
    active.style.height = Math.ceil(height) + 'px';
  } else if (kind === 'report') {
    report = data;
    for (const frame of frames) if (frame !== active) send(frame, { kind, data });
  }
});
