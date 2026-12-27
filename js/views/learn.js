/** Learn mode: one question at a time with feedback after each answer. */
import { session } from '../state.js';
import { progress } from '../storage.js';
import { announce, focusElement } from '../a11y.js';
import { go, mount } from '../router.js';
import { percent, shuffle } from '../utils.js';
import { bindNote, noteHtml } from './note.js';
import { feedbackHtml, flagButtonHtml, hasHint, hintHtml, metaHtml, optionsHtml, stemHtml } from './shared.js';

export function learnView({ questions }) {
  session.run = { mode: 'learn', questions: shuffle(questions), index: 0, correct: 0, answered: 0 };
  renderQuestion();
}

function renderQuestion() {
  const run = session.run;
  const q = run.questions[run.index];
  const n = run.index + 1;
  const total = run.questions.length;

  const main = mount(
    `<h2 data-view-heading>Pytanie ${n} z ${total}</h2>
    <p class="row">${metaHtml(q)} <span class="muted">Wynik w tej sesji: ${run.correct} z ${run.answered}</span></p>
    <form id="question-form" class="question" novalidate>
      <fieldset aria-describedby="question-error">
        <legend lang="en">${stemHtml(q)}</legend>
        ${optionsHtml(q)}
      </fieldset>
      <p id="question-error" class="error" role="alert"></p>
      <div class="row" id="question-actions">
        <button type="submit" class="primary" id="check">Sprawdź</button>
        ${hasHint(q) ? '<button type="button" id="hint-toggle" aria-expanded="false" aria-controls="hint">Pokaż podpowiedź</button>' : ''}
        ${flagButtonHtml(q)}
        <button type="button" id="end">Zakończ sesję</button>
      </div>
    </form>
    <div id="hint" class="box" hidden>${hintHtml(q, 3)}</div>
    <div id="feedback"></div>
    ${noteHtml(q)}`,
    { title: [`Pytanie ${n} z ${total}`, `Nauka ${session.exam}`] },
  );

  let done = false;
  const refreshNote = bindNote(main, q, { answered: () => done });

  const hintToggle = main.querySelector('#hint-toggle');
  hintToggle?.addEventListener('click', () => {
    const hint = main.querySelector('#hint');
    const open = hint.hidden;
    hint.hidden = !open;
    hintToggle.setAttribute('aria-expanded', String(open));
    hintToggle.textContent = open ? 'Ukryj podpowiedź' : 'Pokaż podpowiedź';
  });

  main.querySelector('[data-action="flag"]').addEventListener('click', (e) => {
    const on = progress.toggleFlag(q.id);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    announce(on ? 'Oznaczono do powtórki.' : 'Usunięto oznaczenie.');
  });

  main.querySelector('#end').addEventListener('click', () => (run.answered ? renderSummary() : go('home')));

  main.querySelector('#question-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const choice = new FormData(e.currentTarget).get('answer');
    const error = main.querySelector('#question-error');
    if (!choice) {
      error.textContent = 'Wybierz jedną odpowiedź (A, B, C albo D), a potem „Sprawdź”.';
      main.querySelector('input[name="answer"]').focus();
      return;
    }
    error.textContent = '';
    showFeedback(main, q, choice);
    done = true;
    refreshNote();
  });
}

function showFeedback(main, q, choice) {
  const run = session.run;
  progress.record(q, choice);
  run.answered += 1;
  if (choice === q.answer) run.correct += 1;

  // Re-render the options with text badges for correct / chosen answers.
  const fieldset = main.querySelector('#question-form fieldset');
  fieldset.querySelectorAll('.option').forEach((el) => el.remove());
  fieldset.insertAdjacentHTML('beforeend', optionsHtml(q, { chosen: choice, reveal: true }));
  main.querySelector('#check').remove();

  const last = run.index + 1 >= run.questions.length;
  main.querySelector('#feedback').innerHTML = `${feedbackHtml(q, choice, { level: 3 })}
    <div class="row"><button type="button" class="primary" id="next">${last ? 'Podsumowanie sesji' : 'Następne pytanie'}</button></div>`;
  main.querySelector('#next').addEventListener('click', () => {
    run.index += 1;
    if (run.index < run.questions.length) renderQuestion();
    else renderSummary();
  });
  focusElement(main.querySelector('#fb-verdict'));
}

function renderSummary() {
  const { correct, answered } = session.run;
  const main = mount(
    `<h2 data-view-heading>Koniec sesji: ${correct} z ${answered}</h2>
    <p>${percent(correct, answered)}% poprawnych odpowiedzi.</p>
    <div class="row"><button type="button" class="primary" id="home">Wróć do strony głównej</button></div>`,
    { title: ['Podsumowanie sesji', `Nauka ${session.exam}`] },
  );
  session.run = null;
  main.querySelector('#home').addEventListener('click', () => go('home'));
}
