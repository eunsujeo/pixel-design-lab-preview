import { proofs } from './proofs.js';

export const statuses = {waiting: '승인 대기', revision: '수정 요청', approved: '승인 완료'};
const storageKey = 'gyeop-print.proof-decisions.v1';

function readDecisions() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function getProofs() {
  const saved = readDecisions();
  return proofs.map(proof => {
    const entry = saved[proof.id];
    if (!entry || !Object.hasOwn(statuses, entry.status)) return proof;
    return {...proof, status: entry.status, feedback: typeof entry.feedback === 'string' ? entry.feedback : ''};
  });
}

export function saveDecision(id, status, feedback = '') {
  if (!proofs.some(proof => proof.id === id) || !Object.hasOwn(statuses, status)) return false;
  const data = readDecisions();
  data[id] = {status, feedback: feedback.trim()};
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function filterProofs(items, query, status) {
  const term = query.trim().normalize().toLocaleLowerCase();
  return items.filter(proof =>
    (status === 'all' || proof.status === status) &&
    [proof.title, proof.maker, proof.id].some(text => text.normalize().toLocaleLowerCase().includes(term))
  );
}
