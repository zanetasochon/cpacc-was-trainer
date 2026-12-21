// Automated WCAG 2.2 A/AA checks (axe-core) for every view and state,
// at mobile, tablet and desktop widths, in light and dark colour schemes.
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations, expectNoHorizontalScroll, openHome, startExam, startLearn } from './helpers.js';

const viewports = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
];

for (const scheme of ['light', 'dark']) {
  for (const vp of viewports) {
    test.describe(`${scheme} / ${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height }, colorScheme: scheme });

      test('home', async ({ page }) => {
        await openHome(page);
        await expectNoAxeViolations(page, 'home');
        await expectNoHorizontalScroll(page, 'home');
      });

      test('learn: question, hint, error and feedback', async ({ page }) => {
        await startLearn(page);
        await page.getByRole('button', { name: 'Pokaż podpowiedź' }).click();
        await expectNoAxeViolations(page, 'learn question with hint');
        await expectNoHorizontalScroll(page, 'learn question');

        await page.getByRole('button', { name: 'Sprawdź' }).click();
        await expect(page.locator('#question-error')).not.toBeEmpty();
        await expectNoAxeViolations(page, 'learn error');

        await page.locator('input[name="answer"]').first().check();
        await page.getByRole('button', { name: 'Sprawdź' }).click();
        await expect(page.locator('#fb-verdict')).toBeFocused();
        await expectNoAxeViolations(page, 'learn feedback');
        await expectNoHorizontalScroll(page, 'learn feedback');
      });

      test('exam: question, map, dialog and results', async ({ page }) => {
        await startExam(page, '2 godziny');
        await page.locator('input[name="answer"]').first().check();
        await page.getByText('Mapa pytań').click();
        await expectNoAxeViolations(page, 'exam with map');
        await expectNoHorizontalScroll(page, 'exam with map');

        await page.getByRole('button', { name: 'Zakończ egzamin' }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expectNoAxeViolations(page, 'finish dialog');

        await page.getByRole('button', { name: 'Zakończ i pokaż wynik' }).click();
        await expect(page.getByRole('heading', { level: 2, name: /^Wynik:/ })).toBeFocused();
        await page.locator('details summary').first().click();
        await expectNoAxeViolations(page, 'results');
        await expectNoHorizontalScroll(page, 'results');
      });
    });
  }
}
