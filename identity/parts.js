(() => {
  const courses = [
    ['greenhouse','네 가지 녹색으로 깊이 만들기','색과 명도'],
    ['night-train','창문 간격으로 움직임 그리기','간격과 리듬'],
    ['alley','반사로 젖은 골목 그리기','빛과 반사']
  ];
  const term = document.querySelector('#term');
  const list = document.querySelector('#examples');
  const empty = document.querySelector('#empty');
  const params = new URLSearchParams(location.search);
  const courseLink = id => 'study.html?' + params + '#lesson/' + id;
  document.querySelector('[data-open-lesson]').href = courseLink(courses[0][0]);
  courses.forEach(([id, title, topic], index) => {
    const item = document.createElement('li');
    item.innerHTML = '<a><span class="syllabus-number"></span><span class="syllabus-text"><strong data-type-role="card"></strong><span></span></span><span class="syllabus-arrow" aria-hidden="true">↗</span></a>';
    item.querySelector('a').href = courseLink(id);
    item.querySelector('.syllabus-number').textContent = '0' + (index + 1);
    item.querySelector('strong').textContent = title;
    item.querySelector('.syllabus-text > span').textContent = topic;
    list.append(item);
  });
  const filter = () => {
    for (const item of list.children) item.hidden = !item.textContent.includes(term.value.trim());
    empty.hidden = [...list.children].some(item => !item.hidden);
  };
  term.addEventListener('input', filter);
  document.querySelector('#clear').onclick = () => { term.value = ''; filter(); term.focus(); };
  const update = () => {
    const count = document.querySelectorAll('.study-check:checked').length;
    const label = '총 3강 중 ' + count + '강 완료';
    const bar = document.querySelector('progress');
    bar.value = count;
    bar.setAttribute('aria-label',label);
    document.querySelector('.progress-label').textContent = label;
  };
  document.querySelector('.checks').onchange = update;
  update();
  const trigger = document.querySelector('#load');
  trigger.onclick = () => {
    trigger.disabled = true;
    document.querySelector('#loaded').hidden = true;
    document.querySelector('#loading').hidden = false;
    setTimeout(() => {
      document.querySelector('#loading').hidden = true;
      document.querySelector('#loaded').hidden = false;
      trigger.disabled = false;
    },1200);
  };
})();
