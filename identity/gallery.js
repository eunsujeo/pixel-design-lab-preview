(() => {
  const fields = ['screen','width','art'].map(id=>document.getElementById(id));
  const choices = {base:'Baseline',a:'A · Refined Pixel',b:'B · Editorial Pixel',c:'C · Expressive Pixel'};
  const container = document.querySelector('#gallery');
  function render() {
    const [screen,width,art] = fields.map(field=>field.value);
    const items = [];
    for (const [dir,label] of Object.entries(choices)) {
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = label;
      const link = document.createElement('a');
      link.href = 'identity/captures/'+width+'/'+dir+'-'+art+'-'+screen+'.webp';
      link.target = '_blank';
      link.rel = 'noopener';
      const image = document.createElement('img');
      image.alt = label+' · '+fields[0].selectedOptions[0].text+' · '+width+'px · 그림 '+fields[2].selectedOptions[0].text;
      image.src = link.href;
      link.append(image);
      figure.append(caption,link); items.push(figure);
    }
    container.replaceChildren(...items);
  }
  function restore() {
    const params = new URLSearchParams(location.search);
    for (const field of fields) {
      const value = params.get(field.id);
      if ([...field.options].some(option=>option.value===value)) field.value = value;
    }
    render();
  }
  fields.forEach(field=>field.onchange = () => {
    const url = new URL(location.href);
    fields.forEach(f=>url.searchParams.set(f.id,f.value));
    history.replaceState(null,'',url);render();
  });
  restore();
})();
