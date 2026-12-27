/** Static configuration shared by all views. */

export const APP_TITLE = 'Trening CPACC i WAS';

/** localStorage key. Keep it stable so existing progress is not lost. */
export const STORAGE_KEY = 'cw.v1';

/** Repository and token of the optional sync. */
export const SYNC_KEY = 'cw.sync';

export const EXAMS = ['CPACC', 'WAS'];

export const DOMAINS = {
  CPACC: {
    I: 'I. Disabilities, Challenges & AT',
    II: 'II. Accessibility & Universal Design',
    III: 'III. Standards, Laws & Management',
  },
  WAS: {
    I: 'I. Creating Accessible Web Solutions',
    II: 'II. Identify Accessibility Issues',
    III: 'III. Remediating Issues',
  },
};

/** Share of questions per domain in a mock exam (IAAP content outline). */
export const DOMAIN_WEIGHTS = { I: 0.4, II: 0.4, III: 0.2 };

/** Number of questions in a mock exam. */
export const EXAM_LENGTH = { CPACC: 100, WAS: 75 };

/**
 * Time limit options for the mock exam, in minutes (null = no limit).
 * Offering "no limit" before the exam starts satisfies WCAG 2.2 SC 2.2.1
 * (Timing Adjustable: "turn off").
 */
export const TIME_LIMITS = [
  { id: '120', minutes: 120, label: '2 godziny (standard IAAP)' },
  { id: '180', minutes: 180, label: '3 godziny (+1 godzina dla osób, dla których angielski nie jest pierwszym językiem)' },
  { id: 'none', minutes: null, label: 'Bez limitu czasu' },
];
export const DEFAULT_TIME_LIMIT = '180';

/** Minutes left at which a screen reader warning is announced. */
export const TIME_WARNINGS = [10, 1];

/**
 * Working pass thresholds for the training report. IAAP publishes a scaled
 * score (200–800, pass from 600), not a percentage, so these are assumptions.
 */
export const LEVELS = [
  { min: 75, label: 'powyżej standardu' },
  { min: 60, label: 'blisko standardu' },
  { min: 0, label: 'poniżej standardu' },
];
