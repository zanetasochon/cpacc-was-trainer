/** Accessibility helpers: live announcements, focus and document title. */
import { APP_TITLE } from './config.js';

let politeTimer;

/**
 * Announce a status message (WCAG 4.1.3) through the persistent live region
 * in index.html. The region is cleared first so repeated messages are read.
 * @param {string} message
 * @param {{assertive?: boolean}} [options]
 */
export function announce(message, { assertive = false } = {}) {
  const region = document.getElementById(assertive ? 'live-assertive' : 'live-polite');
  if (!region) return;
  region.textContent = '';
  clearTimeout(politeTimer);
  politeTimer = setTimeout(() => {
    region.textContent = message;
  }, 50);
}

/** Move focus to an element that is not natively focusable (e.g. a heading). */
export function focusElement(el) {
  if (!el) return;
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: false });
}

/** Unique, descriptive page title per view (WCAG 2.4.2). */
export function setTitle(...parts) {
  document.title = [...parts.filter(Boolean), APP_TITLE].join(' – ');
}
