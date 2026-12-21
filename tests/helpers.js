import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Run axe on the current page and fail with a readable list of violations. */
export async function expectNoAxeViolations(page, label) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join('\n    ')}`,
  );
  expect(summary, `axe violations on ${label}`).toEqual([]);
}

/** WCAG 1.4.10 Reflow: no horizontal scrolling of the page. */
export async function expectNoHorizontalScroll(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `horizontal overflow on ${label}`).toBeLessThanOrEqual(0);
}

export async function openHome(page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: /w banku/ })).toBeVisible();
}

export async function startLearn(page) {
  await openHome(page);
  await page.getByLabel('Pytania').selectOption('all');
  await page.getByRole('button', { name: 'Zacznij naukę' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Pytanie 1 z/ })).toBeFocused();
}

export async function startExam(page, time = 'Bez limitu czasu') {
  await openHome(page);
  await page.getByRole('radio', { name: new RegExp(time) }).check();
  await page.getByRole('button', { name: 'Start egzaminu' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Pytanie 1 z/ })).toBeFocused();
}
