(() => {
  const find = (id) => document.getElementById(id);
  const weeks = [
    { start: 16, loans: [24, 42, 38, 55, 60, 89, 66], returns: [54, 36, 41, 46, 50, 72, 62] },
    { start: 23, loans: [27, 49, 41, 58, 67, 103, 75], returns: [82, 43, 47, 39, 60, 56, 70] },
  ];
  const weekdays = ['월', '화', '수', '목', '금', '토', '일'];
  const notes = [
    { id: '01', title: '빗물을 보내는 이음새', subject: '재료', place: '육교 아래',
      text: ['난간 밑 철판 두 장은 끝이 포개져 있다. 이음새 아래로 손가락 너비의 빗물 자국이 이어진다.', '물을 흘려보내는 방향은 철판의 직선과 조금 다르다. 철판 끝에서 한 번 꺾인 자국을 따라가면 그늘 속 배수구가 보인다.'] },
    { id: '02', title: '계단의 마지막 한 단', subject: '형태', place: '동네 계단',
      text: ['계단 끝의 넓은 단에 두 사람이 나란히 앉아 있었다. 걷는 사람들은 그 앞에서 자연스럽게 오른쪽으로 돌아섰다.', '같은 돌과 같은 높이가 이어지다가 깊이만 두 배로 늘어난다. 앉은 사람이 자리를 뜬 뒤에도 그 부분은 작은 마당처럼 보였다.'] },
    { id: '03', title: '닫히는 셔터의 박자', subject: '소리', place: '저녁 시장',
      text: ['셔터를 반쯤 내릴 때까지는 좁은 금속음이 일정하게 이어졌다. 손을 고쳐 잡는 순간 소리가 끊겼다.', '마지막 한 뼘은 훨씬 빨랐다. 바닥과 만나는 둔한 소리 뒤로 맞은편 가게에서 다른 셔터가 움직이기 시작했다.'] },
    { id: '04', title: '창 하나 너비의 그늘', subject: '형태', place: '서쪽 골목',
      text: ['오후의 골목에서 처마 그림자가 창틀 위를 가로질렀다. 빛이 닿은 유리 한쪽에는 맞은편 벽의 거친 표면이 비쳤다.', '발걸음을 두 걸음 옮기자 벽의 반사가 사라졌다. 창의 크기는 같았지만 밝은 부분과 어두운 부분이 완전히 다른 면으로 읽혔다.'] },
    { id: '05', title: '닳은 손잡이의 광택', subject: '재료', place: '오래된 문구점',
      text: ['무광의 황동 손잡이 가운데에만 띠 모양의 빛이 맺혀 있었다. 엄지를 얹으면 그 띠가 손 아래 꼭 들어왔다.', '손잡이 양끝의 나사 근처에는 갈색이 짙게 남아 있었다. 여러 손이 같은 높이에서 문을 밀고 닫은 흔적이다.'] },
    { id: '06', title: '지붕 끝에서 떨어지는 비', subject: '소리', place: '버스 정류장',
      text: ['지붕 위에서는 비가 얇게 흩어지는 소리가 났다. 끝에 모인 물은 긴 간격을 두고 벤치 뒤 양철 덮개를 두드렸다.', '같은 비가 한 걸음 거리 안에서 두 가지 속도로 들렸다. 버스가 떠나고 난 다음에도 느린 쪽의 박자는 한동안 그대로였다.'] },
  ];
  let activeEntry = notes[0].id;

  function renderLedger() {
    const week = weeks[Number(find('period').value)];
    const metric = document.querySelector('input[name="metric"]:checked').value;
    const label = metric === 'loans' ? '대출' : '반납';
    const values = week[metric];
    const total = values.reduce((sum, value) => sum + value, 0);
    const peak = Math.max(...values);
    const peakIndex = values.indexOf(peak);
    find('total-label').textContent = '주간 ' + label + ' 합계';
    find('metric-name').textContent = label;
    find('total').textContent = total;
    find('peak').textContent = '하루 평균 ' + (total / values.length).toFixed(1).replace(/\.0$/, '') + '권';
    find('insight').textContent = weekdays[peakIndex] + '요일 ' + label + '이 ' + peak + '권으로 가장 많았습니다.';
    const rows = values.map((value, i) => {
      const row = document.createElement('tr');
      const day = document.createElement('th');
      day.scope = 'row';
      day.textContent = '11.' + (week.start + i) + ' ' + weekdays[i];
      const visual = document.createElement('td');
      visual.className = 'bar-cell';
      visual.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('span');
      bar.className = 'bar';
      bar.style.setProperty('--length', (value / 120 * 100) + '%');
      visual.append(bar);
      const count = document.createElement('td');
      count.textContent = value;
      row.append(day, visual, count);
      return row;
    });
    find('days').replaceChildren(...rows);
    return label + ' 합계 ' + total + '권';
  }

  function renderEntry(note) {
    find('entry').hidden = !note;
    if (!note) return;
    find('entry-mark').dataset.note = note.id;
    find('entry-meta').textContent = note.id + ' / ' + note.subject + ' · ' + note.place;
    find('entry-title').textContent = note.title;
    find('entry-text').replaceChildren(...note.text.map((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      return p;
    }));
  }

  function renderIndex() {
    const query = find('search').value.trim().normalize('NFC').toLocaleLowerCase('ko');
    const subject = find('subject').value;
    const matches = notes.filter((note) => {
      const text = [note.title, note.place, note.subject, ...note.text].join(' ');
      return (!subject || note.subject === subject) && text.includes(query);
    });
    const selected = matches.find((note) => note.id === activeEntry) || matches[0];
    if (selected) activeEntry = selected.id;
    find('count').textContent = matches.length + '편';
    find('empty').hidden = matches.length > 0;
    find('entries').replaceChildren(...matches.map((note) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.entry = note.id;
      button.setAttribute('aria-controls', 'entry');
      if (note === selected) button.setAttribute('aria-current', 'true');
      const number = document.createElement('span');
      number.className = 'number num';
      number.textContent = note.id;
      const mark = document.createElement('span');
      mark.className = 'sample';
      mark.dataset.note = note.id;
      mark.setAttribute('aria-hidden', 'true');
      const topic = document.createElement('small');
      topic.textContent = note.subject;
      const title = document.createElement('span');
      title.textContent = note.title;
      button.append(mark, number, title, topic);
      item.append(button);
      return item;
    }));
    renderEntry(selected);
    return '일치하는 기록 ' + matches.length + '편';
  }

  function showRoute() {
    const explore = location.hash === '#explore';
    const pane = explore ? 'explore' : 'analytics';
    find('explore-panel').hidden = !explore;
    find('analytics-panel').hidden = explore;
    document.querySelectorAll('.switch a').forEach((link) => {
      if (link.hash === '#' + pane) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (window.KIT) {
      window.KIT.refresh(find(pane + '-panel'));
      document.body.classList.add('service-kit-ready');
    }
    document.title = (explore ? '도시 관찰 노트' : '도서관 이용 기록') + ' · 픽셀 공방';
  }

  find('period').addEventListener('change', () => { find('status').textContent = renderLedger(); });
  document.querySelector('.choices').addEventListener('change', () => { find('status').textContent = renderLedger(); });
  find('search').addEventListener('input', () => { find('status').textContent = renderIndex(); });
  find('subject').addEventListener('change', () => { find('status').textContent = renderIndex(); });
  find('entries').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-entry]');
    if (!button) return;
    activeEntry = button.dataset.entry;
    renderIndex();
    find('entry').focus();
  });
  find('reset').addEventListener('click', () => {
    find('search').value = '';
    find('subject').value = '';
    find('status').textContent = renderIndex();
    find('search').focus();
  });
  document.querySelector('.skip').addEventListener('click', (event) => {
    event.preventDefault();
    find('main').focus();
  });
  window.addEventListener('hashchange', showRoute);
  showRoute();
  renderLedger();
  renderIndex();
})();
