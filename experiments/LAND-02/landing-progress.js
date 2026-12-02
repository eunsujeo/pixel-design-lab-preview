// 랜딩과 수강 화면을 잇는다: Engineer의 진도 모듈(service-model.js)을 읽어 풍경의 역 표식과 주 단추에 알린다.
import { lessons, learningState, lessonStatus, lessonURL, formatTime, subscribe } from './service-model.js';

const SHAPE = { new: 'todo', active: 'doing', complete: 'done' }, WORD = { new: '안 봄', active: '보는 중', complete: '완료' };

function next(state) {   // 다음에 볼 수업: 마지막으로 본 수업 → 그 뒤의 안 끝난 수업 → 처음의 안 끝난 수업
  const open = l => !state.records[l.id].complete;
  if (state.last && open(state.last)) return state.last;
  if (state.last) { const later = lessons.slice(lessons.indexOf(state.last) + 1).find(open); if (later) return later; }
  return lessons.find(open) || null;
}

function publish() {
  const state = learningState(), n = next(state), fresh = !state.last && state.completed === 0;
  const pos = n ? state.records[n.id].position : 0, time = pos > 0 ? formatTime(pos) : '', no = n ? Number(n.number) + '강' : '';
  const detail = {
    completed: state.completed, total: lessons.length,
    stations: Object.fromEntries(lessons.map(l => { const s = lessonStatus(state, l), p = state.records[l.id].position; return [l.id, { shape: SHAPE[s], word: s === 'active' && p > 0 ? `보는 중 · ${formatTime(p)}` : WORD[s] }]; })),
    href: lessonURL(n || lessons[0]),
    label: fresh ? null : !n ? '처음부터 다시 보기' : time ? `이어서 보기 · ${no} ${time}` : `다음 수업 · ${no}`,
    short: fresh ? null : !n ? '다시 보기' : time ? `${no} 이어 보기` : `${no} 보기`,
  };
  window.LAND_PROGRESS = detail;
  window.dispatchEvent(new CustomEvent('land:progress', { detail }));
}
publish();
subscribe(publish);
