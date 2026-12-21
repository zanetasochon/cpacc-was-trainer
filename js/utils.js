/** Small pure helpers. */

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape any value for safe use in HTML text and attribute values. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Fisher–Yates shuffle returning a new array. */
export function shuffle(items) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const percent = (part, whole) => (whole ? Math.round((100 * part) / whole) : 0);

/** Seconds -> "H:MM:SS". */
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Seconds -> spoken Polish duration, e.g. "1 godz. 5 min". */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h} godz. ${m} min`;
  if (m) return `${m} min`;
  return `${s} s`;
}

/** Polish plural for "pytanie": 1 pytanie, 2 pytania, 5 pytań. */
export function pluralQuestions(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (n === 1) return 'pytanie';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'pytania';
  return 'pytań';
}

/** Readable link text for a source URL: host + shortened path. */
export function linkLabel(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const path = decodeURIComponent(u.pathname).replace(/\/$/, '');
    const short = path.length > 48 ? `${path.slice(0, 45)}…` : path;
    return `${host}${short}`;
  } catch {
    return url;
  }
}
