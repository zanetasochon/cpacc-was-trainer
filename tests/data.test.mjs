// Validates questions.json so that content edits cannot break the app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8'));
const KEYS = ['A', 'B', 'C', 'D'];
const REQUIRED = ['id', 'exam', 'domain', 'section', 'stem', 'options', 'answer', 'explanation_en', 'explanation_pl'];

test('bank is a non-empty array', () => {
  assert.ok(Array.isArray(questions) && questions.length > 0);
});

test('ids are unique', () => {
  const ids = questions.map((q) => q.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dupes, []);
});

test('every question has the required fields and a valid answer', () => {
  const problems = [];
  for (const q of questions) {
    for (const key of REQUIRED) if (q[key] === undefined || q[key] === '') problems.push(`${q.id}: missing ${key}`);
    if (!['CPACC', 'WAS'].includes(q.exam)) problems.push(`${q.id}: bad exam ${q.exam}`);
    if (!['I', 'II', 'III'].includes(q.domain)) problems.push(`${q.id}: bad domain ${q.domain}`);
    const keys = Object.keys(q.options || {});
    if (keys.join() !== KEYS.join()) problems.push(`${q.id}: options must be A–D, got ${keys.join()}`);
    if (!keys.includes(q.answer)) problems.push(`${q.id}: answer ${q.answer} not in options`);
    for (const u of q.source?.urls || []) if (!/^https?:\/\//.test(u)) problems.push(`${q.id}: invalid url ${u}`);
  }
  assert.deepEqual(problems, []);
});

test('each exam has enough questions per domain for a mock exam', () => {
  const need = { CPACC: { I: 40, II: 40, III: 20 }, WAS: { I: 30, II: 30, III: 15 } };
  for (const [exam, domains] of Object.entries(need)) {
    for (const [d, n] of Object.entries(domains)) {
      const have = questions.filter((q) => q.exam === exam && q.domain === d).length;
      assert.ok(have >= n, `${exam} domain ${d}: ${have} < ${n}`);
    }
  }
});

test('questions adapted from other authors carry a licence and an attribution', () => {
  const problems = [];
  for (const q of questions) {
    if (!q.license && !q.attribution) continue;
    if (q.license !== 'CC BY-SA 4.0') problems.push(`${q.id}: unexpected licence ${q.license}`);
    for (const key of ['author', 'title', 'url']) if (!q.attribution?.[key]) problems.push(`${q.id}: missing attribution.${key}`);
  }
  assert.deepEqual(problems, []);
});
