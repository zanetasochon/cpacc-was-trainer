/**
 * Progress, notes and flashcards persisted in localStorage. Compatible with v1,
 * which stored only `a` (without times) and `f` (with the value 1).
 *   a: { [questionId]: { n, w, last, ok, t0?, t? } }  t0/t = first/last answer (ms)
 *   f: { [questionId]: ms }  positive = flagged, negative = unflagged, 1 = flag saved by v1
 *   e: [{ t, exam, ok, total, domains }]  finished mock exams
 *   m: { [questionId]: { x, t } }  private notes (empty x = removed)
 *   k: { [questionId]: { front, back_en, back_pl, box, due, t } }  flashcards ({ x: 1, t } = removed)
 *   r: ms of the last reset; anything older is dropped when copies are merged
 */
import { STORAGE_KEY } from './config.js';

const empty = (r = 0) => ({ a: {}, f: {}, e: [], m: {}, k: {}, r });
export const emptyState = () => empty();
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const normalize = (d) => ({ a: { ...obj(d?.a) }, f: { ...obj(d?.f) }, e: Array.isArray(d?.e) ? [...d.e] : [], m: { ...obj(d?.m) }, k: { ...obj(d?.k) }, r: Number(d?.r) || 0 });
const when = (x) => x?.t || 0;

function read() {
  try {
    return normalize(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return empty();
  }
}

let state = read();
const listeners = new Set();

function keepLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private mode or quota: progress simply is not kept */
  }
}

function changed() {
  keepLocal();
  listeners.forEach((fn) => fn());
}

/** Combine two copies; for each question the most recent answer wins. */
export function mergeStates(x, y) {
  const r = Math.max(x.r, y.r);
  const out = empty(r);
  for (const src of [x, y]) {
    for (const [id, v] of Object.entries(src.a)) {
      if (r && when(v) <= r) continue;
      const cur = out.a[id];
      if (!cur || when(v) > when(cur) || (when(v) === when(cur) && v.n > cur.n)) out.a[id] = v;
    }
    for (const [id, v] of Object.entries(src.f)) {
      if (r && Math.abs(v) <= r) continue;
      if (!out.f[id] || Math.abs(v) > Math.abs(out.f[id])) out.f[id] = v;
    }
    for (const part of ['m', 'k']) {
      for (const [id, v] of Object.entries(src[part])) {
        if (v.t > r && (!out[part][id] || v.t > out[part][id].t)) out[part][id] = v;
      }
    }
    for (const e of src.e) if (e.t > r && !out.e.some((o) => o.t === e.t && o.exam === e.exam)) out.e.push(e);
  }
  out.e.sort((p, q) => p.t - q.t);
  return out;
}

/** JSON with sorted keys, so equal states compare equal. */
export const canonical = (v) =>
  JSON.stringify(v, (_, x) =>
    x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x,
  );

export const progress = {
  attempt: (id) => state.a[id],
  isAnswered: (id) => Boolean(state.a[id]),
  isCorrect: (id) => Boolean(state.a[id]?.ok),
  isWrong: (id) => Boolean(state.a[id]) && !state.a[id].ok,
  isFlagged: (id) => state.f[id] > 0,
  snapshot: () => state,
  onChange: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  record(question, choice) {
    const now = Date.now();
    const r = { n: 0, w: 0, ...state.a[question.id] };
    if (!r.n) r.t0 = now;
    r.n += 1;
    r.t = now;
    r.last = choice;
    r.ok = choice === question.answer;
    if (!r.ok) r.w += 1;
    state.a[question.id] = r;
    changed();
  },

  recordExam(result) {
    state.e.push({ t: Date.now(), ...result });
    changed();
  },

  toggleFlag(id) {
    state.f[id] = state.f[id] > 0 ? -Date.now() : Date.now();
    changed();
    return state.f[id] > 0;
  },

  note: (id) => state.m[id]?.x || '',
  setNote(id, text) {
    if (text === (state.m[id]?.x || '')) return;
    state.m[id] = { x: text, t: Date.now() };
    changed();
  },

  /** Is the note newer than the card, so that a new card should follow? */
  awaitsCard: (id) => Boolean(state.m[id]?.x) && state.m[id].t > (state.k[id]?.t || 0),
  notesAwaitingCard: () => Object.keys(state.m).filter((id) => progress.awaitsCard(id)),

  card: (id) => (state.k[id] && !state.k[id].x ? state.k[id] : null),
  setCard(id, { front, back_en, back_pl }) {
    state.k[id] = { front, back_en, back_pl, box: 0, due: 0, t: Date.now() };
    changed();
  },
  removeCard(id) {
    state.k[id] = { x: 1, t: Date.now() };
    changed();
  },
  /** Leitner boxes: a known card comes back after 1, 2, 4, 7, then 14 days. */
  gradeCard(id, known) {
    const card = state.k[id];
    const now = Date.now();
    const box = known ? Math.min(card.box + 1, 5) : 0;
    state.k[id] = { ...card, box, due: known ? now + [0, 1, 2, 4, 7, 14][box] * 864e5 : now, t: now };
    changed();
  },

  /** Take over flashcards written by Claude, unless ours changed later. */
  mergeCards(cards, knownIds) {
    let added = 0;
    for (const [id, c] of Object.entries(obj(cards))) {
      if (!knownIds.has(id) || !(c?.t > (state.k[id]?.t || state.r))) continue;
      if (![c.front, c.back_en, c.back_pl].every((x) => typeof x === 'string' && x)) continue;
      state.k[id] = { front: c.front, back_en: c.back_en, back_pl: c.back_pl, box: 0, due: 0, t: c.t };
      added += 1;
    }
    if (added) changed();
    return added;
  },

  /** Merge the synced copy in. Returns true when it changed this copy. */
  mergeRemote(data) {
    const next = mergeStates(state, normalize(data));
    if (canonical(next) === canonical(state)) return false;
    state = next;
    keepLocal();
    return true;
  },

  reset() {
    state = empty(Date.now());
    changed();
  },
};
