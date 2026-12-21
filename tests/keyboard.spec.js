// Keyboard, focus management, status messages, timing and persistence.
import { test, expect } from '@playwright/test';
import { openHome, startExam, startLearn } from './helpers.js';

test('skip link is the first tab stop and moves focus to main content', async ({ page }) => {
  await openHome(page);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Przejdź do treści' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('learn flow works with the keyboard alone', async ({ page }) => {
  await openHome(page);
  await page.getByLabel('Pytania').focus();
  await page.keyboard.press('Tab'); // -> "Zacznij naukę"
  await expect(page.getByRole('button', { name: 'Zacznij naukę' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: /^Pytanie 1 z/ })).toBeFocused();
  await expect(page).toHaveTitle(/^Pytanie 1 z \d+ – Nauka CPACC – Trening CPACC i WAS$/);

  await page.keyboard.press('Tab'); // first radio in the group
  await page.keyboard.press('Space');
  await expect(page.locator('input[name="answer"]:checked')).toHaveCount(1);
  await page.keyboard.press('Enter'); // submits the form
  await expect(page.locator('#fb-verdict')).toBeFocused();
  await expect(page.locator('#fb-verdict')).toHaveText(/Dobrze!|Źle\./);

  await page.getByRole('button', { name: /Następne pytanie|Podsumowanie sesji/ }).press('Enter');
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
});

test('submitting without an answer shows a text error and focuses the options', async ({ page }) => {
  await startLearn(page);
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await expect(page.locator('#question-error')).toHaveText(/Wybierz jedną odpowiedź/);
  await expect(page.locator('#question-error')).toHaveAttribute('role', 'alert');
  await expect(page.locator('input[name="answer"]').first()).toBeFocused();
});

test('feedback marks answers with text, not colour alone', async ({ page }) => {
  await startLearn(page);
  await page.locator('input[name="answer"]').first().check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await expect(page.getByText('✓ Poprawna odpowiedź')).toBeVisible();
});

test('hint toggle exposes its state', async ({ page }) => {
  await startLearn(page);
  const toggle = page.getByRole('button', { name: 'Pokaż podpowiedź' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Ukryj podpowiedź' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#hint')).toBeVisible();
});

test('flag toggle keeps its name and announces the change', async ({ page }) => {
  await startLearn(page);
  const flag = page.getByRole('button', { name: 'Oznacz do powtórki' });
  await flag.click();
  await expect(flag).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#live-polite')).toHaveText('Oznaczono do powtórki.');
});

test('English content is marked with lang="en"', async ({ page }) => {
  await startLearn(page);
  await expect(page.locator('legend')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.option__body > span[lang="en"]')).toHaveCount(4);
});

test('exam without time limit has no timer', async ({ page }) => {
  await startExam(page, 'Bez limitu czasu');
  await expect(page.getByText('Bez limitu czasu')).toBeVisible();
  await expect(page.locator('#clock')).toHaveCount(0);
});

test('timed exam warns before the end and finishes when time is up', async ({ page }) => {
  await page.clock.install();
  await startExam(page, '2 godziny');
  await expect(page.locator('#clock')).toHaveText(/^(2:00:00|1:59:\d\d)$/);

  await page.clock.fastForward('01:50:01');
  await expect(page.locator('#live-polite')).toHaveText(/zostało 9 min|zostało 10 min/);

  await page.clock.fastForward('00:10:00');
  await expect(page.getByRole('heading', { level: 2, name: /^Wynik:/ })).toBeFocused();
  await expect(page.getByText('Czas minął.', { exact: false }).first()).toBeVisible();
});

test('exam map buttons expose current question and state', async ({ page }) => {
  await startExam(page);
  await page.locator('input[name="answer"]').first().check();
  await page.getByText('Mapa pytań').click();
  const first = page.getByRole('button', { name: 'Pytanie 1, odpowiedziane' });
  await expect(first).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Pytanie 3, bez odpowiedzi' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Pytanie 3 z/ })).toBeFocused();
});

test('switching exam during a mock exam asks first; Escape cancels and restores focus', async ({ page }) => {
  await startExam(page);
  const was = page.getByRole('button', { name: 'WAS' });
  await was.click();
  const dialog = page.getByRole('dialog', { name: 'Przerwać egzamin próbny?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Wróć do egzaminu' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(was).toBeFocused();
  await expect(page.getByRole('heading', { level: 2, name: /^Pytanie 1 z/ })).toBeVisible();
});

test('switching exam updates the pressed state and announces it', async ({ page }) => {
  await openHome(page);
  await page.getByRole('button', { name: 'WAS' }).click();
  await expect(page.getByRole('button', { name: 'WAS' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'CPACC' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#live-polite')).toHaveText(/^Wybrano WAS/);
  await expect(page.getByRole('heading', { level: 2, name: /^WAS:/ })).toBeVisible();
});

test('progress saved by v1 is still read (storage compatibility)', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cw.v1', JSON.stringify({ a: { 'CPACC-D1A-001': { n: 1, w: 0, last: 'B', ok: true } }, f: {} }));
  });
  await openHome(page);
  await expect(page.getByText('Przerobione 1 z', { exact: false })).toBeVisible();
});

test('reset asks for confirmation in a dialog', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('cw.v1', JSON.stringify({ a: { 'CPACC-D1A-001': { n: 1, w: 0, last: 'B', ok: true } }, f: {} }));
    }
  });
  await openHome(page);
  await page.getByRole('button', { name: 'Wyczyść moje wyniki' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wyczyść wyniki' }).click();
  await expect(page.locator('#live-polite')).toHaveText('Wyniki wyczyszczone.');
  await expect(page.getByText('Przerobione 1 z', { exact: false })).toHaveCount(0);
});

test('text spacing override (WCAG 1.4.12) does not cause overflow at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await startLearn(page);
  await page.addStyleTag({
    content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}',
  });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('targets are at least 24 by 24 CSS px (WCAG 2.5.8)', async ({ page }) => {
  await startExam(page);
  await page.getByText('Mapa pytań').click();
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, select, summary, input, .skip-link')]
      .filter((el) => el.offsetParent !== null)
      // A radio or checkbox wrapped in its <label> uses the whole label as its target.
      .map((el) => ({ el: el.outerHTML.slice(0, 60), r: (el.closest('label') || el).getBoundingClientRect() }))
      .filter(({ r }) => r.width < 24 || r.height < 24)
      .map(({ el }) => el),
  );
  expect(small).toEqual([]);
});
