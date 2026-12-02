(() => {
  const key = 'pixel-workshop.type-01.applied.v1';
  const system = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", system-ui, sans-serif';
  const pretendard = '"Lab Pretendard", ' + system;
  const commonWeights = [100, 200, 300, 400, 500, 600, 700, 800, 900];
  const fonts = {
    system: { label: '기존 시스템 서체', stack: system, weights: commonWeights, korean: '기기의 한글 시스템 서체' },
    galmuri: { label: 'Galmuri11', stack: '"Lab Galmuri11", ' + pretendard, weights: [400, 700], korean: 'Galmuri11' },
    geist: { label: 'Geist Pixel Square', stack: '"Lab Geist Pixel", ' + pretendard, weights: [400], korean: 'Pretendard 대체' },
    pixelify: { label: 'Pixelify Sans', stack: '"Lab Pixelify", ' + pretendard, weights: [400, 500, 600, 700], korean: 'Pretendard 대체' },
    pretendard: { label: 'Pretendard', stack: pretendard, weights: commonWeights, korean: 'Pretendard' },
  };
  const limits = {
    heading: { size: [24, 64], spacing: [-6, 12], leading: [105, 170] },
    body: { size: [14, 24], spacing: [-4, 12], leading: [125, 200] },
  };
  const defaults = {
    heading: { font: 'galmuri', size: 40, weight: 700, spacing: -3, leading: 130 },
    body: { font: 'pretendard', size: 17, weight: 400, spacing: 0, leading: 165 },
  };

  function normalizeRole(value, role) {
    const fallback = defaults[role];
    const font = Object.hasOwn(fonts, value?.font) ? value.font : fallback.font;
    const choices = fonts[font].weights;
    const requested = Number.isFinite(value?.weight) ? value.weight : fallback.weight;
    const weight = choices.reduce((best, candidate) =>
      Math.abs(candidate - requested) < Math.abs(best - requested) ? candidate : best);
    const dimension = name => {
      const [min, max] = limits[role][name];
      const raw = value?.[name];
      return Number.isFinite(raw) ? Math.max(min, Math.min(max, Math.round(raw))) : fallback[name];
    };
    return { font, weight, size: dimension('size'), spacing: dimension('spacing'), leading: dimension('leading') };
  }

  function normalize(value) {
    return { heading: normalizeRole(value?.heading, 'heading'), body: normalizeRole(value?.body, 'body') };
  }

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      return saved?.heading && saved?.body ? normalize(saved) : null;
    } catch {
      return null;
    }
  }

  function save(value) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(normalize(value)));
      else localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  function paint(element, selection) {
    element.toggleAttribute('data-workshop-type', Boolean(selection));
    for (const role of ['heading', 'body']) {
      const style = selection?.[role];
      const values = style ? {
        family: fonts[style.font].stack,
        size: style.size + 'px',
        weight: style.weight,
        spacing: style.spacing / 100 + 'em',
        leading: style.leading / 100,
      } : { family: null, size: null, weight: null, spacing: null, leading: null };
      for (const [name, value] of Object.entries(values)) {
        const variable = '--type-' + role + '-' + name;
        if (value === null) element.style.removeProperty(variable);
        else element.style.setProperty(variable, value);
      }
    }
  }

  window.WorkshopType = { key, fonts, limits, defaults, normalize, read, save, paint };

  const page = document.documentElement;
  if (page.hasAttribute('data-typography-site')) {
    const sync = () => paint(page, read());
    sync();
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) sync();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) sync();
    });
  }
})();
