// Notes, flashcards and the optional sync (GitHub API is mocked).
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations, expectNoHorizontalScroll, openHome, startExam, startLearn } from './helpers.js';

const V1 = { a: { 'CPACC-D1A-001': { n: 1, w: 0, last: 'B', ok: true } }, f: { 'CPACC-D1A-002': 1 } };
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64');
const seed = (page, items) =>
  page.addInitScript((entries) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, JSON.stringify(v));
  }, items);
const local = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('cw.v1')));

async function mockGitHub(page, { isPrivate = true, files = {}, conflictOnce = false } = {}) {
  const gh = { files, puts: 0, auth: [] };
  let conflict = conflictOnce;
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request();
    gh.auth.push(req.headers().authorization);
    const name = req.url().split('/contents/')[1];
    if (!name) return route.fulfill({ json: { private: isPrivate } });
    if (req.method() === 'PUT') {
      if (conflict) {
        conflict = false;
        return route.fulfill({ status: 409, json: {} });
      }
      gh.puts += 1;
      gh.files[name] = JSON.parse(Buffer.from(req.postDataJSON().content, 'base64').toString());
      return route.fulfill({ json: {} });
    }
    if (!gh.files[name]) return route.fulfill({ status: 404, json: {} });
    return route.fulfill({ json: { sha: 'x', content: b64(gh.files[name]) } });
  });
  return gh;
}

async function connect(page, repo = 'me/study') {
  await page.getByText('Synchronizacja (opcjonalnie)').click();
  await page.getByLabel('Prywatne repozytorium').fill(repo);
  await page.getByLabel('Token GitHub').fill('test-token');
  await page.getByRole('button', { name: 'Połącz' }).click();
}

test('v1 results and flags survive answering, noting and reloading', async ({ page }) => {
  await seed(page, { 'cw.v1': V1 });
  await startLearn(page);
  await page.locator('input[name=answer]').first().check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await page.getByLabel('Twoja notatka').fill('mylę impairment i disability');
  await page.getByRole('button', { name: 'Następne pytanie' }).click();
  await page.reload();
  await expect(page.getByLabel('Pytania')).toContainText('Z notatką (1)');
  await expect(page.getByLabel('Pytania')).toContainText('Oznaczone do powtórki (1)');
  const s = await local(page);
  expect(s.a['CPACC-D1A-001']).toMatchObject({ last: 'B', ok: true });
});

test('card appears only after answering and can be reviewed', async ({ page }) => {
  await startLearn(page);
  const add = page.getByRole('button', { name: 'Dodaj do fiszek' });
  await expect(add).toBeHidden();
  await page.locator('input[name=answer]').first().check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await add.click();
  await expect(page.locator('[data-card]')).toContainText('Fiszka:');
  await expect(page.locator('[data-card]')).toBeFocused();
  await expectNoAxeViolations(page, 'note with card');
  await page.getByRole('button', { name: 'Zakończ sesję' }).click();
  await page.getByRole('button', { name: 'Wróć do strony głównej' }).click();
  await page.getByRole('button', { name: 'Powtórz fiszki' }).click();
  await page.getByRole('button', { name: 'Pokaż odpowiedź' }).click();
  await expect(page.locator('#back-title')).toBeFocused();
  await expectNoAxeViolations(page, 'card back');
  await page.getByRole('button', { name: 'Umiem' }).click();
  await expect(page.getByRole('heading', { name: 'Koniec powtórki: 1 z 1' })).toBeFocused();
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByText('do powtórki teraz: 0')).toBeVisible();
});

test('nothing is sent anywhere without sync', async ({ page }) => {
  const outside = [];
  page.on('request', (r) => r.url().startsWith('http://localhost') || outside.push(r.url()));
  await startLearn(page);
  await page.getByLabel('Twoja notatka').fill('x');
  await page.waitForTimeout(600);
  expect(outside).toEqual([]);
});

test('sync form fits 320 px, has no axe violations and refuses a public repository', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const gh = await mockGitHub(page, { isPrivate: false });
  await openHome(page);
  await connect(page);
  await expect(page.locator('#sync-error')).toContainText('publiczne');
  await expectNoAxeViolations(page, 'sync form');
  await expectNoHorizontalScroll(page, 'sync form');
  expect(gh.puts).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem('cw.sync'))).toBeNull();
});

test('sync uploads existing v1 results, takes Claude cards, survives a conflict', async ({ page }) => {
  await seed(page, { 'cw.v1': V1 });
  const card = { front: 'Is <b>impairment</b> a barrier?', back_en: 'No.', back_pl: 'Nie.', t: 5 };
  const gh = await mockGitHub(page, { conflictOnce: true, files: { 'cards.json': { cards: { 'CPACC-D1A-002': card, bogus: card } } } });
  await openHome(page);
  await connect(page);
  await expect(page.locator('#sync-status')).toContainText('Zsynchronizowano');
  await expectNoAxeViolations(page, 'connected');
  const saved = gh.files['progress.json'];
  expect(saved.summary.sections['CPACC-D1A']).toMatchObject({ done: 1, ok: 1, flagged: 1 });
  expect(saved.summary).toMatchObject({ undated: 1, cards: 1 });
  expect(gh.puts).toBe(1);
  await page.getByRole('button', { name: 'Synchronizuj teraz' }).click();
  await expect(page.locator('#live-polite')).toContainText('Zsynchronizowano');
  expect(gh.puts).toBe(1);
  await page.getByRole('button', { name: 'Powtórz fiszki' }).click();
  await expect(page.locator('.flashcard__front')).toHaveText('Is <b>impairment</b> a barrier?');
});

test('another device gets the results; reset is not undone by the old copy', async ({ page }) => {
  const state = { a: { 'CPACC-D1A-001': { n: 1, w: 0, last: 'B', ok: true, t: 1000, t0: 1000 } }, f: {}, e: [], m: {}, k: {}, r: 0 };
  const gh = await mockGitHub(page, { files: { 'progress.json': { state } } });
  await seed(page, { 'cw.sync': { repo: 'me/study', token: 'test-token' } });
  await openHome(page);
  await expect(page.getByText('Przerobione 1 z')).toBeVisible();
  await page.getByRole('button', { name: 'Wyczyść moje wyniki' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wyczyść wyniki' }).click();
  await page.getByRole('button', { name: 'Synchronizuj teraz' }).click();
  await expect.poll(() => Object.keys(gh.files['progress.json'].state.a).length).toBe(0);
  await expect(page.getByText('Przerobione 1 z')).toHaveCount(0);
});

test('mock exam result is kept', async ({ page }) => {
  await startExam(page);
  await page.locator('input[name=answer]').first().check();
  await page.getByRole('button', { name: 'Zakończ egzamin' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Zakończ i pokaż wynik' }).click();
  await expect(page.getByRole('heading', { name: /^Wynik:/ })).toBeVisible();
  expect((await local(page)).e[0]).toMatchObject({ exam: 'CPACC', total: 100 });
});

test('explanations show the text of the answers next to their letters', async ({ page }) => {
  // Older questions may explain the answer without letters, so use a section where every explanation has them.
  await openHome(page);
  await page.getByLabel('Zakres').selectOption('s:ogólne');
  await page.getByRole('button', { name: 'Zacznij naukę' }).click();
  await page.locator('input[name=answer]').first().check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  const note = page.locator('.feedback .answer-note').first();
  const [key, text] = (await note.locator('b').first().textContent()).split(/\. (.*)/s);
  await expect(page.locator('#question-form .option').nth('ABCD'.indexOf(key))).toContainText(text);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoAxeViolations(page, 'explanation with answers');
  await expectNoHorizontalScroll(page, 'explanation with answers');
});

test('without Claude a note becomes a card by itself after answering', async ({ page }) => {
  await startLearn(page);
  await page.getByLabel('Twoja notatka').fill('nie znam słowa');
  await page.locator('input[name=answer]').first().check();
  await expect(page.locator('[data-card]')).toBeEmpty();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await expect(page.locator('[data-card]')).toContainText('Fiszka:');
  await expect(page.locator('[data-card-status]')).toBeEmpty();
});

test('a note is sent at once and the card written by Claude appears by itself', async ({ page }) => {
  await page.clock.install();
  const gh = await mockGitHub(page, { files: { 'cards.json': { auto: true, cards: {} } } });
  await seed(page, { 'cw.sync': { repo: 'me/study', token: 'test-token' } });
  await openHome(page);
  await expect(page.locator('#sync-status')).toContainText('Zsynchronizowano');
  await startLearn(page);
  await page.locator('input[name=answer]').first().check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  const field = page.getByLabel('Twoja notatka');
  await field.fill('nie rozumiem słowa evident');
  await field.blur();
  await expect(page.locator('[data-card-status]')).toContainText('Claude pisze fiszkę');
  await expectNoAxeViolations(page, 'waiting for a card');
  await page.clock.runFor(3000);
  await expect.poll(() => Object.keys(gh.files['progress.json']?.notes || {}).length).toBe(1);
  const [id, note] = Object.entries(gh.files['progress.json'].notes)[0];
  gh.files['cards.json'].cards[id] = { front: 'What is evident?', back_en: 'Easy to see.', back_pl: 'Widoczny.', t: Date.parse(note.at) + 1000 };
  await page.clock.runFor(16000);
  await expect(page.locator('[data-card]')).toContainText('What is evident?');
  await expect(page.locator('[data-card-status]')).toBeEmpty();
  await page.clock.runFor(100);
  await expect(page.locator('#live-polite')).toHaveText('Fiszka z notatki jest gotowa.');
});
