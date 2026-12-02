(() => {
  const root = document.documentElement;
  if (!['a', 'b', 'c'].includes(root.dataset.direction)) return;

  function mount() {
    const players = new WeakMap();

    function updatePlayer(video) {
      const frame = video.closest('.video-frame');
      if (!frame) return;
      if (!players.has(video)) {
        const state = { started: false };
        players.set(video, state);
        for (const event of ['loadedmetadata', 'play', 'playing', 'pause', 'waiting', 'ended', 'error', 'emptied']) {
          video.addEventListener(event, () => {
            if (event === 'playing') state.started = true;
            if (event === 'emptied') state.started = false;
            updatePlayer(video);
          });
        }
      }
      const notice = frame.parentElement?.querySelector('.video-notice');
      let state = 'ready';
      if (video.error || (notice && !notice.hidden)) state = 'error';
      else if (video.ended) state = 'ended';
      else if (!video.paused) state = video.readyState < 3 ? 'waiting' : 'playing';
      else if (video.readyState < 1) state = 'loading';
      else if (players.get(video).started) state = 'paused';
      if (frame.dataset.studyMedia !== state) frame.dataset.studyMedia = state;
    }

    function updateProgress(bar) {
      const meter = bar.nextElementSibling?.classList.contains('study-progress-steps') ? bar.nextElementSibling : null;
      const { max, value } = bar;
      if (!Number.isInteger(max) || max > 12) {
        meter?.remove();
        return;
      }
      if (meter?.dataset.steps === String(max) && meter.dataset.value === String(value)) return;
      const steps = meter || document.createElement('span');
      steps.className = 'study-progress-steps';
      steps.setAttribute('aria-hidden', 'true');
      steps.dataset.steps = String(max);
      steps.dataset.value = String(value);
      if (steps.children.length !== max) {
        steps.replaceChildren(...Array.from({ length: max }, () => document.createElement('span')));
      }
      Array.from(steps.children).forEach((segment, index) => {
        segment.toggleAttribute('data-filled', index < Math.floor(value));
        segment.toggleAttribute('data-next', index === Math.floor(value));
      });
      if (!meter) bar.after(steps);
    }

    function update() {
      const hash = location.hash.slice(1);
      const screen = root.dataset.studyPage === 'classroom'
        ? hash.startsWith('lesson/') ? 'lesson' : ['curriculum', 'learning'].includes(hash) ? hash : 'home'
        : root.dataset.studyPage;
      if (root.dataset.studyScreen !== screen) root.dataset.studyScreen = screen;
      for (const bar of document.querySelectorAll('.course-progress progress')) updateProgress(bar);
      for (const video of document.querySelectorAll('.video-frame video')) updatePlayer(video);
      const learning = document.querySelector('.learning-page');
      if (learning) {
        learning.toggleAttribute('data-study-empty', learning.querySelector('.continue-label')?.textContent === '첫 수업 시작하기');
      }
      document.dispatchEvent(new Event('study:updated'));
    }

    update();
    window.addEventListener('hashchange', update);
    new MutationObserver(update).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['value', 'max', 'hidden'],
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
