/** Mock exam results: score per domain and full answer review. */
import { DOMAINS, LEVELS } from '../config.js';
import { session } from '../state.js';
import { progress } from '../storage.js';
import { announce } from '../a11y.js';
import { go, mount } from '../router.js';
import { esc, percent } from '../utils.js';
import { bindNote, noteHtml } from './note.js';
import { feedbackHtml, optionsHtml, stemHtml } from './shared.js';

const level = (pc) => LEVELS.find((l) => pc >= l.min).label;
const preview = (text, max = 110) => (text.length > max ? `${text.slice(0, max)}…` : text);

export function resultsView({ run, timeUp = false }) {
  session.run = null;
  const domains = Object.keys(DOMAINS[run.exam]);
  const rows = domains.map((d) => {
    const qs = run.questions.filter((q) => q.domain === d);
    const ok = qs.filter((q) => run.answers[q.id] === q.answer).length;
    return { d, total: qs.length, ok };
  });
  const correct = rows.reduce((sum, r) => sum + r.ok, 0);
  const total = run.questions.length;
  const pc = percent(correct, total);
  progress.recordExam({
    exam: run.exam,
    ok: correct,
    total,
    domains: Object.fromEntries(rows.map((r) => [r.d, { ok: r.ok, total: r.total }])),
  });

  const review = run.questions
    .map((q, i) => {
      const choice = run.answers[q.id];
      const ok = choice === q.answer;
      return `<details>
        <summary><span aria-hidden="true">${ok ? '✓' : '✗'} </span>Pytanie ${i + 1}: ${ok ? 'dobrze' : choice ? 'źle' : 'bez odpowiedzi'}. <span lang="en">${esc(preview(q.stem))}</span></summary>
        <p class="review-stem" lang="en">${stemHtml(q)}</p>
        ${optionsHtml(q, { chosen: choice, reveal: true, interactive: false })}
        <p>Twoja odpowiedź: ${esc(choice || 'brak')}</p>
        ${feedbackHtml(q, choice, { level: 3, idPrefix: `review-${i}` })}
        ${noteHtml(q)}
      </details>`;
    })
    .join('');

  const main = mount(
    `<h2 data-view-heading>Wynik: ${correct} z ${total} (${pc}%)</h2>
    ${timeUp ? '<p class="box note"><strong>Czas minął.</strong> Egzamin zakończył się automatycznie, a odpowiedzi do tej pory zostały ocenione.</p>' : ''}
    <p class="box note">IAAP nie publikuje progu procentowego (wynik skalowany 200–800, zaliczenie od 600). Progi poniżej (75% i 60%) to robocze założenie do treningu, nie oficjalne przeliczenie.</p>
    <div class="table-wrap" role="region" aria-labelledby="domain-caption" tabindex="0">
      <table>
        <caption id="domain-caption">Wynik według domen, egzamin ${esc(run.exam)}</caption>
        <thead><tr><th scope="col">Domena</th><th scope="col">Wynik</th><th scope="col">Ocena</th></tr></thead>
        <tbody>${rows
          .map((r) => {
            const p = percent(r.ok, r.total);
            return `<tr><th scope="row" lang="en">${esc(DOMAINS[run.exam][r.d])}</th><td>${r.ok} z ${r.total} (${p}%)</td><td>${level(p)}</td></tr>`;
          })
          .join('')}</tbody>
      </table>
    </div>
    <h2>Przegląd odpowiedzi</h2>
    <p class="muted">Rozwiń pytanie, żeby zobaczyć wyjaśnienie.</p>
    ${review}
    <div class="row"><button type="button" class="primary" id="home">Wróć do strony głównej</button></div>`,
    { title: [`Wynik ${pc}%`, `Egzamin ${run.exam}`] },
  );

  run.questions.forEach((q) => bindNote(main, q));
  main.querySelector('#home').addEventListener('click', () => go('home'));
  announce(timeUp ? `Czas minął. Wynik: ${pc} procent.` : `Wynik: ${pc} procent.`, { assertive: timeUp });
}
