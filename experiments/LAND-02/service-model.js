// CLASS-01 and LAND-02 share an origin and the same independent storage fields.
export const lessons = [
  {
    id: 'greenhouse',
    number: '01',
    name: '유리 온실',
    title: '네 가지 녹색으로 깊이 만들기',
    topic: '색과 명도',
    summary: '유리 온실의 잎을 네 가지 녹색으로 나누어 가까운 부분과 먼 부분을 구분합니다.',
    practice: '가장 밝은 녹색은 앞잎 한쪽에만 찍고, 그림을 작게 줄여도 앞뒤가 읽히는지 확인합니다.',
  },
  {
    id: 'night-train',
    number: '02',
    name: '밤 기차',
    title: '창문 간격으로 움직임 그리기',
    topic: '간격과 리듬',
    summary: '밤 기차의 밝은 창문 사이 간격을 바꾸어 한 장의 그림에 움직임을 표현합니다.',
    practice: '두 줄을 번갈아 보며 어느 부분에서 눈이 잠깐 멈추는지 찾아보세요.',
  },
  {
    id: 'alley',
    number: '03',
    name: '비 갠 골목',
    title: '반사로 젖은 골목 그리기',
    topic: '빛과 반사',
    summary: '간판의 색을 물웅덩이에 옮기고 가로로 끊어 그려 젖은 바닥을 표현합니다.',
    practice: '웅덩이 외곽선을 지워도 젖은 길이 떠오르면 완성입니다.',
  },
];

const mediaRoot = '../../media/';
export const mediaURL = (lesson, extension) => mediaRoot + lesson.id + '.' + extension;
export const lessonURL = lesson => 'lesson.html?id=' + lesson.id;
export const findLesson = id => lessons.find(lesson => lesson.id === id);
export const nextLesson = lesson => lessons[lessons.indexOf(lesson) + 1];

const legacyKey = 'pixel-workshop.class-01.v1';
const prefix = 'pixel-workshop.class-01.v2.';
const lastKey = prefix + 'last-lesson';
export const captionsKey = prefix + 'captions';
const memory = new Map();
const subscribers = new Set();

function read(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function notify(key) {
  for (const callback of subscribers) callback(key);
}

function write(key, value) {
  const text = String(value);
  if (read(key) === text) return;
  try {
    localStorage.setItem(key, text);
    memory.delete(key);
  } catch {
    memory.set(key, text);
  }
  notify(key);
}

function legacySnapshot() {
  try {
    return JSON.parse(read(legacyKey) || 'null');
  } catch {
    return null;
  }
}

function field(lesson, name) {
  return prefix + lesson.id + '.' + name;
}

function record(lesson, legacy) {
  const previous = legacy?.lessons?.[lesson.id];
  const completion = read(field(lesson, 'complete'));
  const saved = read(field(lesson, 'position'));
  const position = saved === null ? previous?.position : Number(saved);
  return {
    complete: completion === null ? previous?.complete === true : completion === 'true',
    position: Number.isFinite(position) && position > 0 ? position : 0,
  };
}

export function learningState() {
  const legacy = legacySnapshot();
  const last = findLesson(read(lastKey) ?? legacy?.lastLesson) || null;
  const records = Object.fromEntries(lessons.map(lesson => [lesson.id, record(lesson, legacy)]));
  const completed = lessons.filter(lesson => records[lesson.id].complete).length;
  return { last, records, completed };
}

export function lessonStatus(state, lesson) {
  const { complete, position } = state.records[lesson.id];
  if (complete) return 'complete';
  if (position > 0 || state.last === lesson) return 'active';
  return 'new';
}

export const markVisited = lesson => write(lastKey, lesson.id);
export const setComplete = (lesson, value) => write(field(lesson, 'complete'), value);
export const setPosition = (lesson, seconds) => write(field(lesson, 'position'), seconds);
export const getPosition = lesson => record(lesson, legacySnapshot()).position;
export const captionsEnabled = () => read(captionsKey) !== 'off';
export const setCaptions = enabled => write(captionsKey, enabled ? 'on' : 'off');
export const isPositionUpdate = key => key?.startsWith(prefix) && key.endsWith('.position');

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export function subscribe(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

window.addEventListener('storage', ({ key }) => {
  if (key === null || key === legacyKey || key.startsWith(prefix)) notify(key);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) notify(null);
});
