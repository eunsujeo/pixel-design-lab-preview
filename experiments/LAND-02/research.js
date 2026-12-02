(() => {
  const width = document.querySelector('#width');
  const view = document.querySelector('#view');
  const panels = document.querySelector('#panels');
  const update = () => {
    const pair = view.value === 'pair';
    document.querySelector('#width-label').hidden = !pair;
    const captures = pair
      ? [[width.value,'original','LAND-01 · 원본'],[width.value,'landing','LAND-02 · 개선']]
      : [['1440',view.value,'데스크톱'],['390',view.value,'모바일']];
    const figures = captures.map(([w,name,title]) => {
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = title + ' · ' + w + 'px';
      const container = document.createElement('div');
      container.className = 'shot' + (w === '390' ? ' mobile' : '');
      container.tabIndex = 0;
      container.setAttribute('aria-label',caption.textContent);
      const link = document.createElement('a');
      link.href = '../../reviews/evidence/LAND-02/' + w + '-' + name + '.png';
      link.target = '_blank';
      link.rel = 'noopener';
      const img = document.createElement('img');
      img.src = link.href;
      img.alt = caption.textContent + ' ' + view.selectedOptions[0].text + ' 전체 화면';
      link.append(img); container.append(link); figure.append(caption,container);
      return figure;
    });
    panels.replaceChildren(...figures);
  };
  width.onchange = update;
  view.onchange = update;
  if (matchMedia('(max-width:700px)').matches) width.value = '390';
  update();
})();
