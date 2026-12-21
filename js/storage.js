/**
 * Progress persisted in localStorage.
 * Shape (unchanged from v1 for backwards compatibility):
 *   { a: { [questionId]: { n, w, last, ok } }, f: { [questionId]: 1 } }
 */
import { STORAGE_KEY } from './config.js';

const empty = () => ({ a: {}, f: {} });

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && typeof data === 'object') return { a: data.a || {}, f: data.f || {} };
  } catch {
    /* storage unavailable or corrupted: start fresh */
  }
  return empty();
}

let state = read();

function write() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private mode or quota: progress simply is not kept */
  }
}

export const progress = {
  attempt: (id) => state.a[id],
  isAnswered: (id) => Boolean(state.a[id]),
  isCorrect: (id) => Boolean(state.a[id]?.ok),
  isWrong: (id) => Boolean(state.a[id]) && !state.a[id].ok,
  isFlagged: (id) => Boolean(state.f[id]),

  record(question, choice) {
    const r = state.a[question.id] || { n: 0, w: 0 };
    r.n += 1;
    r.last = choice;
    r.ok = choice === question.answer;
    if (!r.ok) r.w += 1;
    state.a[question.id] = r;
    write();
  },

  toggleFlag(id) {
    if (state.f[id]) delete state.f[id];
    else state.f[id] = 1;
    write();
    return Boolean(state.f[id]);
  },

  reset() {
    state = empty();
    write();
  },
};
