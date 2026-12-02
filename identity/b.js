(() => {
  const root = document.documentElement;
  if (root.dataset.direction !== 'b') return;

  function setPublicationMarks() {
    for (const brand of document.querySelectorAll('.wordmark, .masthead .brand')) {
      if (brand.querySelector('.b-monogram')) continue;
      const mark = document.createElement('span');
      mark.className = 'b-monogram';
      mark.textContent = 'PX';
      mark.setAttribute('aria-hidden', 'true');
      brand.prepend(mark);
    }
    for (const meter of document.querySelectorAll('.course-progress progress[max="3"]')) {
      if (meter.parentElement.classList.contains('b-progress-track')) continue;
      const track = document.createElement('span');
      track.className = 'b-progress-track';
      meter.replaceWith(track);
      track.append(meter);
    }
  }

  setPublicationMarks();
  window.addEventListener('hashchange', () => requestAnimationFrame(setPublicationMarks));
})();
