// Questions adapted from other authors show the author and licence (CC BY-SA 4.0).
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations, expectNoHorizontalScroll, openHome } from './helpers.js';

test.use({ viewport: { width: 320, height: 640 } });

async function answerFirst(page, section) {
  await openHome(page);
  await page.getByRole('radio', { name: 'WAS' }).or(page.getByRole('button', { name: 'WAS', exact: true })).first().click();
  await page.getByLabel('Zakres').selectOption(`s:${section}`);
  await page.getByRole('button', { name: 'Zacznij naukę' }).click();
  await page.locator('input[name="answer"]').first().check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await expect(page.locator('#fb-verdict')).toBeFocused();
}

test('adapted question shows author, source and licence', async ({ page }) => {
  await answerFirst(page, 'was-practice');
  const feedback = page.locator('#feedback');
  await expect(feedback.getByRole('heading', { name: 'Autor i licencja' })).toBeVisible();
  await expect(feedback.getByRole('link', { name: 'was-practice' })).toHaveAttribute('href', 'https://github.com/robfentress/was-practice');
  await expect(feedback.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeVisible();
  await expectNoAxeViolations(page, 'adapted question feedback');
  await expectNoHorizontalScroll(page, 'adapted question feedback');
});

test('own question shows no third-party attribution', async ({ page }) => {
  await answerFirst(page, 'dodatkowe');
  await expect(page.getByRole('heading', { name: 'Autor i licencja' })).toHaveCount(0);
});

test('every question in the bank fits 320 px and shows no raw backticks', async ({ page }) => {
  await openHome(page);
  const problems = await page.evaluate(async () => {
    const { stemHtml, optionsHtml, hintHtml, feedbackHtml } = await import('/js/views/shared.js');
    const bank = await (await fetch('/questions.json')).json();
    const main = document.querySelector('main');
    const found = [];
    for (const q of bank) {
      main.innerHTML = `<form class="question"><fieldset><legend lang="en">${stemHtml(q)}</legend>
        ${optionsHtml(q, { chosen: 'A', reveal: true })}</fieldset></form>
        <div class="box">${hintHtml(q)}</div>${feedbackHtml(q, 'A')}`;
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      if (overflow > 0) found.push(`${q.id}: ${overflow}px overflow`);
      if (main.textContent.includes('`')) found.push(`${q.id}: raw backtick`);
    }
    return found;
  });
  expect(problems).toEqual([]);
});
