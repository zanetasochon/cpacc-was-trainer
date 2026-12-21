/**
 * Minimal view router. Each view renders into <main> and may return a
 * cleanup function that runs before the next view is shown.
 */
import { focusElement, setTitle } from './a11y.js';

const views = new Map();
let cleanup = null;

export const root = () => document.getElementById('main');

export function register(name, view) {
  views.set(name, view);
}

export function go(name, params = {}) {
  if (cleanup) cleanup();
  cleanup = null;
  const view = views.get(name);
  if (!view) throw new Error(`Unknown view: ${name}`);
  const result = view(params);
  if (typeof result === 'function') cleanup = result;
}

/**
 * Replace the content of <main>, update the title and (unless disabled)
 * move focus to the view's heading so keyboard and screen reader users
 * start reading at the new content (WCAG 2.4.3).
 * @param {string} html
 * @param {{title: string[], focus?: boolean}} options
 */
export function mount(html, { title, focus = true }) {
  const main = root();
  main.innerHTML = html;
  main.removeAttribute('aria-busy');
  setTitle(...title);
  if (focus) focusElement(main.querySelector('[data-view-heading]') || main.querySelector('h2'));
  return main;
}
