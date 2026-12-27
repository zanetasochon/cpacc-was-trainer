// The text of an answer is shown next to its letter in the explanations.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mentionedAnswers, splitByAnswer } from '../js/explain.js';

const questions = JSON.parse(readFileSync(new URL('../questions.json', import.meta.url), 'utf8'));
const letters = (text, lang) => splitByAnswer(text, lang).map((p) => p.letters.join(''));

test('splits an explanation at each answer', () => {
  assert.deepEqual(letters('C is correct: yes. A seeks cures. B and D are wrong.', 'en'), ['C', 'A', 'BD']);
  assert.deepEqual(letters('Poprawna jest C: tak. A szuka wyleczenia, B opiera się na litości, D – źle.', 'pl'), ['C', 'A', 'B', 'D']);
});

test('does not take the article "A" or a level for an answer', () => {
  assert.deepEqual(letters('B is correct. A screen reader user is not helped.', 'en'), ['B']);
  assert.deepEqual(mentionedAnswers('Kryterium jest na poziomie A, a Annex B to co innego. 2.4.3 kolejność (A).'), []);
  assert.deepEqual(mentionedAnswers('Naprawa jest dozwolona (A źle), afazja (B), a „only” w C i D zawęża.'), ['B', 'C', 'D']);
});

test('no explanation loses text', () => {
  const squash = (text) => (text || '').replace(/\s/g, '');
  for (const q of questions) {
    for (const [key, lang] of [['explanation_en', 'en'], ['explanation_pl', 'pl'], ['traps_pl', 'pl']]) {
      assert.equal(squash(splitByAnswer(q[key], lang).map((p) => p.text).join('')), squash(q[key]), `${q.id} ${key}`);
    }
  }
});
