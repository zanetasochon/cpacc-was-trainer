/** Question bank: loading and filtering. */
import { progress } from './storage.js';

let bank = [];

export async function loadQuestions(url = 'questions.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  bank = await res.json();
  return bank;
}

export const allQuestions = () => bank;

export const byExam = (exam) => bank.filter((q) => q.exam === exam);

export const sectionsOf = (questions) => [...new Set(questions.map((q) => q.section))].sort();

/**
 * @param {object[]} questions
 * @param {{scope: string, which: string}} filter
 *   scope: '' (all) | domain id | 's:<section>'
 *   which: 'new' | 'all' | 'wrong' | 'flag' | 'note'
 */
export function filterQuestions(questions, { scope, which }) {
  let qs = questions;
  if (scope.startsWith('s:')) qs = qs.filter((q) => q.section === scope.slice(2));
  else if (scope) qs = qs.filter((q) => q.domain === scope);

  if (which === 'new') qs = qs.filter((q) => !progress.isAnswered(q.id));
  if (which === 'wrong') qs = qs.filter((q) => progress.isWrong(q.id));
  if (which === 'flag') qs = qs.filter((q) => progress.isFlagged(q.id));
  if (which === 'note') qs = qs.filter((q) => progress.note(q.id));
  return qs;
}
