(() => {
  const fields = {};
  for (const name of ['screen','art','width','lesson','left','right']) fields[name] = document.getElementById(name);
  const directions = { base:'Baseline', a:'A · Refined Pixel', b:'B · Editorial Pixel', c:'C · Expressive Pixel' };
  for (const field of [fields.left,fields.right]) {
    for (const [key,label] of Object.entries(directions)) field.add(new Option(label,key));
  }
  const defaults = {left:'base',right:'a',screen:'home',art:'off',width:matchMedia('(max-width:720px)').matches ? '390' : '1440',lesson:'greenhouse'};
  const fill = () => {
    const params = new URLSearchParams(location.search);
    for (const [key,field] of Object.entries(fields)) {
      const value = params.get(key);
      field.value = [...field.options].some(x => x.value === value) ? value : defaults[key];
    }
  };
  const panels = [...document.querySelectorAll('.panel')];
  const origin = window.location.origin;
  // A curriculum anchor scrolls its containing windows in some browsers.
  // Keep the controls in place unless a reader has moved since the selection.
  let interactions = 0;
  const pendingScroll = new WeakMap();
  for (const event of ['wheel','touchstart','pointerdown','keydown']) {
    window.addEventListener(event, () => interactions++, {passive:true,capture:true});
  }
  function pathFor(side) {
    const screen = fields.screen.value;
    const art = fields.art.value;
    const enabled = art === 'on' || (art === 'split' && side === 'left') || (art === 'reverse' && side === 'right');
    const study = screen === 'parts' ? 'study-parts.html' : screen === 'type' ? 'study-type.html' : 'study.html';
    const url = new URL(study,location.href);
    url.search = new URLSearchParams({d:fields[side].value,art:enabled?'on':'off'});
    if (study === 'study.html') url.hash = screen === 'lesson' ? 'lesson/' + fields.lesson.value : screen;
    return url;
  }
  function size(panel) {
    const stage = panel.querySelector('.stage'), frame = panel.querySelector('iframe');
    const available = stage.clientWidth;
    if (!available) return;
    const width = Number(fields.width.value), height = width === 390 ? 844 : 900;
    const scale = Math.min(1,available/width);
    frame.style.width = width+'px';
    frame.style.height = height+'px';
    frame.style.left = Math.max(0,(available - width*scale)/2)+'px';
    frame.style.transform = 'scale('+scale+')';
    stage.style.setProperty('--stage-height',height*scale+'px');
  }
  function draw() {
    document.getElementById('lesson-field').hidden = fields.screen.value !== 'lesson';
    for (const panel of panels) {
      const side = panel.dataset.panel, url = pathFor(side);
      const frame = panel.querySelector('iframe');
      frame.title = directions[fields[side].value]+' · '+fields.screen.selectedOptions[0].text;
      if (frame.dataset.requested !== url.href) {
        frame.dataset.requested = url.href;
        const embedded = new URL(url);
        // A native #home jump in an iframe can scroll the entire comparison page.
        if (embedded.hash === '#home') embedded.hash = '';
        if (embedded.hash === '#curriculum') {
          pendingScroll.set(frame,{y:window.scrollY,interaction:interactions});
        } else {
          pendingScroll.delete(frame);
        }
        frame.src = embedded.href;
      }
      panel.querySelector('.open').href = url.href;
      size(panel);
    }
  }
  for (const field of Object.values(fields)) field.addEventListener('change', () => {
    const url = new URL(location.href);
    for (const [key,el] of Object.entries(fields)) url.searchParams.set(key,el.value);
    history.replaceState(null,'',url);
    draw();
  });
  for (const panel of panels) {
    new ResizeObserver(() => size(panel)).observe(panel.querySelector('.stage'));
    // A reader can follow a lesson independently in either panel.
    const frame = panel.querySelector('iframe');
    const syncOpenLink = () => {
      try {
        const u = frame.contentWindow.location;
        if (u.origin !== origin) return;
        panel.querySelector('.open').href = u.href;
        const saved = pendingScroll.get(frame);
        if (u.hash === '#curriculum' && saved) {
          pendingScroll.delete(frame);
          requestAnimationFrame(() => {
            if (interactions === saved.interaction && !location.hash) window.scrollTo({top:saved.y,behavior:'instant'});
          });
        }
      } catch { /* Keep the original link if a reader opens an external source. */ }
    };
    frame.addEventListener('load', () => {
      syncOpenLink();
      try { frame.contentWindow.addEventListener('hashchange',syncOpenLink); } catch {}
    });
  }
  const sides = [...document.querySelectorAll('.sides button')];
  for (const button of sides) button.addEventListener('click', () => {
    document.getElementById('panels').dataset.side = button.dataset.side;
    for (const b of sides) b.setAttribute('aria-pressed', String(b === button));
    panels.forEach(size);
  });
  window.addEventListener('popstate', () => { fill(); draw(); });
  const showSavedType = () => {
    document.querySelector('#saved-type-note').hidden = !window.WorkshopType.read();
  };
  window.addEventListener('storage',showSavedType);
  window.addEventListener('pageshow',showSavedType);
  showSavedType(); fill(); draw();
})();
