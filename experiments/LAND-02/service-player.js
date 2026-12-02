import { subscribe, captionsKey, captionsEnabled, setCaptions, getPosition, setPosition, mediaURL } from './service-model.js';

function mountCaptions(container, video) {
  const element = video.querySelector('track');
  const track = element.track;
  const panel = container.querySelector('[data-captions]');
  const text = panel.querySelector('[data-cue]');
  const button = panel.querySelector('button');
  let webkitFullscreen = false;
  let nativeReady = false;
  let inline;
  let mode;

  function showCue() {
    if (panel.hidden || text.hidden) return;
    const cue = Array.from(track.activeCues || [], item => item.getCueAsHTML().textContent).join('\n');
    if (text.textContent !== cue) text.textContent = cue;
  }

  function sync() {
    const enabled = captionsEnabled();
    const fullscreen = webkitFullscreen || video.webkitDisplayingFullscreen || document.fullscreenElement === video;
    inline = !fullscreen;
    mode = enabled ? (inline ? 'hidden' : 'showing') : 'disabled';
    if (track.mode !== mode) track.mode = mode;
    panel.hidden = !inline;
    text.hidden = !enabled;
    video.classList.toggle('service-inline-captions', inline);
    const pressed = String(enabled);
    if (button.getAttribute('aria-pressed') !== pressed) {
      button.setAttribute('aria-pressed', pressed);
      // Apply the new foreground and background together when the setting changes.
      for (const animation of button.getAnimations()) animation.finish();
    }
    button.querySelector('span').textContent = enabled ? '켜짐' : '꺼짐';
    showCue();
  }

  button.addEventListener('click', () => setCaptions(!captionsEnabled()));
  track.addEventListener('cuechange', showCue);
  element.addEventListener('load', showCue);
  video.addEventListener('seeked', showCue);
  video.textTracks.addEventListener('change', () => {
    if (track.mode === mode) return;
    if (nativeReady && !inline) setCaptions(track.mode !== 'disabled');
    sync();
  });
  video.addEventListener('emptied', () => { nativeReady = false; });
  video.addEventListener('loadedmetadata', () => {
    sync();
    nativeReady = true;
  });
  document.addEventListener('fullscreenchange', sync);
  video.addEventListener('webkitbeginfullscreen', () => {
    webkitFullscreen = true;
    sync();
  });
  video.addEventListener('webkitendfullscreen', () => {
    webkitFullscreen = false;
    sync();
  });
  subscribe(key => { if (key === captionsKey || key === null) sync(); });
  sync();
}

export function mountPlayer(container, lesson) {
  const video = container.querySelector('video');
  const loading = container.querySelector('[data-video-loading]');
  const notice = container.querySelector('[data-video-error]');
  const source = mediaURL(lesson, 'mp4');
  let download;
  let blobURL;
  let canSave = false;
  let lastPosition = 0;

  video.querySelector('track').src = mediaURL(lesson, 'vtt');
  video.dataset.lessonSrc = source;
  mountCaptions(container, video);

  function updateState(state) {
    container.dataset.playerState = state;
    container.dispatchEvent(new Event('service:media'));
  }

  function restorePosition() {
    if (!Number.isFinite(video.duration)) return;
    const position = getPosition(lesson);
    if (position > 0 && position < video.duration - 0.3) video.currentTime = position;
    lastPosition = video.currentTime;
    canSave = true;
    loading.hidden = true;
    notice.hidden = true;
    updateState('ready');
  }

  function remember(force = false) {
    if (!canSave || video.readyState === 0 || !Number.isFinite(video.currentTime)) return;
    if (Math.abs(video.currentTime - lastPosition) < (force ? .001 : .5)) return;
    // An idle copy must not overwrite the position advanced in another tab.
    lastPosition = video.currentTime;
    setPosition(lesson, lastPosition);
  }

  function showError() {
    canSave = false;
    loading.hidden = true;
    notice.hidden = false;
    updateState('error');
  }

  function release() {
    canSave = false;
    download?.abort();
    if (!blobURL) return;
    const url = blobURL;
    blobURL = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }

  async function load(retry = false) {
    release();
    loading.hidden = false;
    notice.hidden = true;
    updateState('loading');
    const request = new AbortController();
    download = request;
    try {
      // Match CLASS-01's full GETs so the browser can seek inside the local Blob.
      const response = await fetch(source, { signal: request.signal, cache: retry ? 'reload' : 'default' });
      if (!response.ok) throw new Error('Video request failed');
      const blob = await response.blob();
      if (request.signal.aborted) return;
      blobURL = URL.createObjectURL(blob);
      video.src = blobURL;
    } catch {
      if (!request.signal.aborted) showError();
    }
  }

  video.addEventListener('loadedmetadata', restorePosition);
  video.addEventListener('timeupdate', () => remember());
  for (const event of ['seeked', 'pause', 'ended']) {
    video.addEventListener(event, () => remember(true));
  }
  video.addEventListener('error', () => {
    if (blobURL && video.error) showError();
  });
  notice.querySelector('button').addEventListener('click', () => load(true));
  window.addEventListener('pagehide', () => {
    remember(true);
    release();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) load();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) remember(true);
  });
  load();
}
