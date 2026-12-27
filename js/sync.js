/**
 * Optional sync with a private GitHub repository the user owns.
 *   progress.json  written here: { summary, notes, state }
 *   cards.json     written by Claude from the notes, read here:
 *                  { auto: true, cards: { [questionId]: { front, back_en, back_pl, t } } }
 *                  `auto` says that new notes get a card soon, so the app waits for it.
 * The token stays in this browser and is sent only to api.github.com.
 */
import { SYNC_KEY } from './config.js';
import { progress, canonical, emptyState } from './storage.js';
import { allQuestions } from './questions.js';

const API = 'https://api.github.com/repos/';
const DELAY = 30000;
const NOTE_DELAY = 2000;
const CARD_POLL = 15000;
const CARD_WAIT = 15 * 60000;
const listeners = new Set();
let config = readConfig();
let status = { kind: 'off', text: '' };
let onRemoteChange = () => {};
let stored = null; // canonical state known to be in the repository
let timer = null;
let running = null;
let auto = false; // cards.json is filled by Claude shortly after a note
let pollTimer = null;
let pollUntil = 0;

function readConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(SYNC_KEY));
    return c?.repo && c?.token ? c : null;
  } catch {
    return null;
  }
}

export const syncStatus = () => status;
export const writesCards = () => Boolean(config) && auto;
export const syncRepo = () => config?.repo || '';
export const onSyncStatus = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function setStatus(kind, text) {
  status = { kind, text };
  listeners.forEach((fn) => fn(status));
}

async function call(path, { method = 'GET', body, cfg = config } = {}) {
  const res = await fetch(`${API}${cfg.repo}${path}`, {
    method,
    cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw Object.assign(new Error(`GitHub ${res.status}`), { status: res.status });
  return res.json();
}

const decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
function encode(text) {
  let bin = '';
  for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte);
  return btoa(bin);
}

async function readFile(name) {
  try {
    const file = await call(`/contents/${name}`);
    return { sha: file.sha, data: JSON.parse(decode(file.content)) };
  } catch (e) {
    if (e.status === 404) return { sha: undefined, data: null };
    throw e;
  }
}

const localDay = (ms) => new Date(ms).toLocaleDateString('sv-SE'); // YYYY-MM-DD, local time

export function buildSummary(state) {
  const sections = {};
  const days = {};
  let undated = 0; // answered before times were recorded
  for (const q of allQuestions()) {
    const key = `${q.exam}-${q.section}`;
    const s = (sections[key] ||= { total: 0, done: 0, ok: 0, flagged: 0, notes: 0 });
    s.total += 1;
    if (state.f[q.id] > 0) s.flagged += 1;
    if (state.m[q.id]?.x) s.notes += 1;
    const r = state.a[q.id];
    if (!r) continue;
    s.done += 1;
    if (r.ok) s.ok += 1;
    if (r.t0) {
      const day = (days[localDay(r.t0)] ||= { firstTime: 0, sections: {} });
      day.firstTime += 1;
      day.sections[key] = (day.sections[key] || 0) + 1;
    } else undated += 1;
  }
  const cards = Object.values(state.k).filter((k) => !k.x);
  return {
    updated: new Date().toISOString(),
    sections,
    days,
    undated,
    cards: cards.length,
    cardsKnown: cards.filter((k) => k.box > 0).length,
    exams: state.e.slice(-20).map((e) => ({ ...e, t: new Date(e.t).toISOString() })),
  };
}

const buildNotes = (state) =>
  Object.fromEntries(
    Object.entries(state.m)
      .filter(([, note]) => note.x)
      .map(([id, note]) => [id, { text: note.x, at: new Date(note.t).toISOString() }]),
  );

/** @returns {Promise<boolean>} true when there were new cards */
async function takeCards() {
  const { data } = await readFile('cards.json');
  auto = data?.auto === true;
  return progress.mergeCards(data?.cards, new Set(allQuestions().map((q) => q.id))) > 0;
}

/** After a note: look for its card every few seconds, for a limited time. */
function pollCards() {
  clearTimeout(pollTimer);
  if (!writesCards() || Date.now() > pollUntil || !progress.notesAwaitingCard().length) return;
  pollTimer = setTimeout(async () => {
    try {
      if (!running && !document.hidden) await takeCards();
    } catch {
      /* the next round or the next sync tries again */
    }
    pollCards();
  }, CARD_POLL);
}

/** Send a finished note at once, so that its card can be written now. */
export function sendNote() {
  if (!writesCards()) return;
  pollUntil = Date.now() + CARD_WAIT;
  clearTimeout(timer);
  timer = setTimeout(syncNow, NOTE_DELAY);
  pollCards();
}

async function run() {
  setStatus('busy', 'Synchronizuję…');
  let merged = await takeCards();
  for (let attempt = 0; ; attempt += 1) {
    const remote = await readFile('progress.json');
    if (remote.data?.state && progress.mergeRemote(remote.data.state)) merged = true;
    stored = canonical(remote.data?.state || emptyState());
    const state = JSON.parse(canonical(progress.snapshot()));
    if (canonical(state) === stored) break;
    const content = `${JSON.stringify({ summary: buildSummary(state), notes: buildNotes(state), state }, null, 1)}\n`;
    try {
      await call('/contents/progress.json', {
        method: 'PUT',
        body: { message: 'chore: sync study progress', content: encode(content), sha: remote.sha },
      });
      stored = canonical(state);
      break;
    } catch (e) {
      // Another device wrote in the meantime: read again and merge.
      if (attempt >= 2 || (e.status !== 409 && e.status !== 422)) throw e;
    }
  }
  const time = new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  setStatus('ok', `Zsynchronizowano o ${time}.`);
  if (merged) onRemoteChange();
}

function describe(e) {
  if (e.status === 401) return 'GitHub odrzucił token. Mógł wygasnąć, połącz się ponownie.';
  if (e.status === 403 || e.status === 404) return 'Token nie ma dostępu do tego repozytorium (potrzebne: Contents, Read and write).';
  return 'Synchronizacja się nie udała. Wyniki są w tej przeglądarce, spróbuję ponownie.';
}

export function syncNow() {
  clearTimeout(timer);
  if (!config) return Promise.resolve();
  running ||= run()
    .catch((e) => {
      setStatus('error', describe(e));
      if (!e.status || e.status >= 500) timer = setTimeout(syncNow, 60000);
    })
    .finally(() => {
      running = null;
      if (config && status.kind === 'ok' && canonical(progress.snapshot()) !== stored) schedule();
    });
  return running;
}

function schedule() {
  if (!config || running) return;
  clearTimeout(timer);
  timer = setTimeout(syncNow, DELAY);
}

/** @throws {Error} with a message for the user */
export async function connect(repoInput, tokenInput) {
  const repo = repoInput.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, '');
  const token = tokenInput.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Podaj repozytorium w formacie nazwa-konta/nazwa-repozytorium.');
  if (!token) throw new Error('Wklej token.');
  const cfg = { repo, token };
  let info;
  try {
    info = await call('', { cfg });
  } catch (e) {
    throw new Error(describe(e), { cause: e });
  }
  if (info.private !== true) throw new Error('To repozytorium jest publiczne. Każdy widziałby Twoje notatki, więc wybierz prywatne.');
  config = cfg;
  localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
  await syncNow();
}

export function disconnect() {
  clearTimeout(timer);
  clearTimeout(pollTimer);
  auto = false;
  config = null;
  localStorage.removeItem(SYNC_KEY);
  setStatus('off', '');
}

export function startSync(refresh) {
  onRemoteChange = refresh;
  progress.onChange(schedule);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && config && canonical(progress.snapshot()) !== stored) syncNow();
  });
  pollUntil = Date.now() + CARD_WAIT; // cards for notes from the previous visit
  syncNow().then(pollCards);
}
