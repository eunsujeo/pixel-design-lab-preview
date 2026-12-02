(() => {
  'use strict';

  function createPlayer(canvas, draw, onChange = () => {}) {
    let sequence = { frames: [], loop: false };
    let frame = 0;
    let playing = false;
    let enabled = true;
    let visible = true;
    let timer;

    function stopTimer() {
      clearTimeout(timer);
      timer = undefined;
    }

    function update(drawFrame = true) {
      if (enabled && drawFrame && sequence.frames.length) draw(canvas, sequence.frames[frame], frame);
      onChange({ frame, count: sequence.frames.length, playing, enabled });
    }

    function schedule() {
      stopTimer();
      if (!enabled || !playing || !visible || document.hidden || sequence.frames.length < 2) return;
      const duration = sequence.frames[frame].dur;
      timer = setTimeout(() => {
        if (frame === sequence.frames.length - 1 && !sequence.loop) {
          playing = false;
          update(false);
          return;
        }
        frame = (frame + 1) % sequence.frames.length;
        update();
        schedule();
      }, Number.isFinite(duration) && duration > 0 ? duration : 120);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(canvas);
    document.addEventListener('visibilitychange', schedule);

    return {
      setSequence(next) {
        sequence = next;
        frame = 0;
        update();
        schedule();
      },
      setEnabled(value) {
        enabled = value;
        update();
        schedule();
      },
      play() {
        if (!enabled || sequence.frames.length < 2 || playing) return;
        if (frame === sequence.frames.length - 1 && !sequence.loop) frame = 0;
        playing = true;
        update();
        schedule();
      },
      pause() {
        playing = false;
        stopTimer();
        update(false);
      },
      seek(index) {
        playing = false;
        if (sequence.frames.length) {
          frame = ((index % sequence.frames.length) + sequence.frames.length) % sequence.frames.length;
        }
        stopTimer();
        update();
      },
      redraw() { update(); },
      destroy() {
        stopTimer();
        observer.disconnect();
        document.removeEventListener('visibilitychange', schedule);
      },
    };
  }

  window.CharacterPlayer = { createPlayer };
})();
