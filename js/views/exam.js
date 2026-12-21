/** Mock exam: timed (or untimed) run with a question map. */
import { DOMAIN_WEIGHTS, EXAM_LENGTH, TIME_WARNINGS } from '../config.js';
import { byExam } from '../questions.js';
import { session } from '../state.js';
import { progress } from '../storage.js';
import { announce } from '../a11y.js';
import { confirmDialog } from '../dialog.js';
import { go, mount } from '../router.js';
import { formatClock, formatDuration, pluralQuestions, shuffle } from '../utils.js';
import { flagButtonHtml, metaHtml, optionsHtml, stemHtml } from './shared.js';

let ticker = null;

export function stopTimer() {
  clearInterval(ticker);
  ticker = null;
}

function drawQuestions(exam) {
  const pool = byExam(exam);
  const n = EXAM_LENGTH[exam];
  let picked = [];
  for (const d of Object.keys(DOMAIN_WEIGHTS)) {
    picked = picked.concat(shuffle(pool.filter((q) => q.domain === d)).slice(0, Math.round(n * DOMAIN_WEIGHTS[d])));
  }
  if (picked.length < n) picked = picked.concat(shuffle(pool.filter((q) => !picked.includes(q))).slice(0, n - picked.length));
  return shuffle(picked);
}

const secondsLeft = (run) => (run.endsAt ? Math.max(0, Math.floor((run.endsAt - Date.now()) / 1000)) : null);
const answeredCount = (run) => Object.keys(run.answers).length;

function startTimer() {
  stopTimer();
  const run = session.run;
  if (!run.endsAt) return;
  const warned = new Set();
  ticker = setInterval(() => {
    const left = secondsLeft(run);
    const clock = document.getElementById('clock');
    if (clock) clock.textContent = formatClock(left);
    for (const minutes of TIME_WARNINGS) {
      if (left <= minutes * 60 && !warned.has(minutes)) {
        warned.add(minutes);
        if (left > 0) announce(`Uwaga: zostało ${formatDuration(left)} do końca egzaminu.`, { assertive: minutes <= 1 });
      }
    }
    if (left <= 0) finishExam({ timeUp: true });
  }, 1000);
}

export function examView({ start = false, minutes = null } = {}) {
  if (start) {
    session.run = {
      mode: 'exam',
      exam: session.exam,
      questions: drawQuestions(session.exam),
      index: 0,
      answers: {},
      endsAt: minutes ? Date.now() + minutes * 60_000 : null,
      mapOpen: false,
    };
    startTimer();
  }
  renderQuestion();
}

function mapButton(run, q, i) {
  const answered = Boolean(run.answers[q.id]);
  const flagged = progress.isFlagged(q.id);
  const cls = [answered && 'is-answered', flagged && 'is-flagged'].filter(Boolean).join(' ');
  const state = [answered ? 'odpowiedziane' : 'bez odpowiedzi', flagged && 'oznaczone'].filter(Boolean).join(', ');
  return `<li><button type="button" class="${cls}" data-index="${i}" aria-label="Pytanie ${i + 1}, ${state}"${
    i === run.index ? ' aria-current="step"' : ''
  }>${i + 1}</button></li>`;
}

function renderQuestion() {
  const run = session.run;
  const q = run.questions[run.index];
  const n = run.index + 1;
  const total = run.questions.length;
  const last = n === total;
  const left = secondsLeft(run);

  const main = mount(
    `<div class="row exam-status">
      ${left === null ? '<p class="timer">Bez limitu czasu</p>' : `<p class="timer">Pozostały czas: <span id="clock">${formatClock(left)}</span></p>`}
      <p class="muted" id="answered-count">Odpowiedziano ${answeredCount(run)} z ${total}</p>
    </div>
    <h2 data-view-heading>Pytanie ${n} z ${total}</h2>
    <p class="row">${metaHtml(q)}</p>
    <fieldset class="question">
      <legend lang="en">${stemHtml(q)}</legend>
      ${optionsHtml(q, { chosen: run.answers[q.id] })}
    </fieldset>
    <div class="row">
      <button type="button" id="prev"${run.index ? '' : ' disabled'}>Poprzednie pytanie</button>
      <button type="button" class="primary" id="next">${last ? 'Zakończ i zobacz wynik' : 'Następne pytanie'}</button>
      ${flagButtonHtml(q)}
      <button type="button" id="finish">Zakończ egzamin</button>
    </div>
    <details id="map"${run.mapOpen ? ' open' : ''}>
      <summary>Mapa pytań</summary>
      <ul class="legend-list" aria-label="Legenda mapy pytań">
        <li><span class="swatch swatch--answered" aria-hidden="true"></span>odpowiedziane (podkreślenie)</li>
        <li><span class="swatch swatch--flagged" aria-hidden="true">⚑</span>oznaczone do powtórki</li>
      </ul>
      <ol class="qmap" aria-label="Pytania egzaminu">${run.questions.map((x, i) => mapButton(run, x, i)).join('')}</ol>
    </details>`,
    { title: [`Pytanie ${n} z ${total}`, `Egzamin ${run.exam}`] },
  );

  main.querySelectorAll('input[name="answer"]').forEach((input) =>
    input.addEventListener('change', () => {
      run.answers[q.id] = input.value;
      main.querySelector('#answered-count').textContent = `Odpowiedziano ${answeredCount(run)} z ${total}`;
      const btn = main.querySelector(`.qmap [data-index="${run.index}"]`);
      btn.outerHTML = mapButton(run, q, run.index).replace(/^<li>|<\/li>$/g, '');
      bindMap(main);
    }),
  );

  main.querySelector('#prev').addEventListener('click', () => {
    run.index -= 1;
    renderQuestion();
  });
  main.querySelector('#next').addEventListener('click', () => {
    if (last) confirmFinish();
    else {
      run.index += 1;
      renderQuestion();
    }
  });
  main.querySelector('#finish').addEventListener('click', confirmFinish);
  main.querySelector('[data-action="flag"]').addEventListener('click', (e) => {
    const on = progress.toggleFlag(q.id);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    const btn = main.querySelector(`.qmap [data-index="${run.index}"]`);
    btn.outerHTML = mapButton(run, q, run.index).replace(/^<li>|<\/li>$/g, '');
    bindMap(main);
    announce(on ? 'Oznaczono do powtórki.' : 'Usunięto oznaczenie.');
  });
  main.querySelector('#map').addEventListener('toggle', (e) => {
    run.mapOpen = e.currentTarget.open;
  });
  bindMap(main);
}

function bindMap(main) {
  main.querySelectorAll('.qmap button').forEach((b) => {
    b.onclick = () => {
      session.run.index = Number(b.dataset.index);
      renderQuestion();
    };
  });
}

async function confirmFinish() {
  const run = session.run;
  const missing = run.questions.length - answeredCount(run);
  const ok = await confirmDialog({
    title: 'Zakończyć egzamin?',
    body: missing
      ? `Masz ${missing} ${pluralQuestions(missing)} bez odpowiedzi. Po zakończeniu nie zmienisz już odpowiedzi.`
      : 'Odpowiedziano na wszystkie pytania. Po zakończeniu nie zmienisz już odpowiedzi.',
    confirm: 'Zakończ i pokaż wynik',
    cancel: 'Wróć do egzaminu',
  });
  if (ok && session.run === run) finishExam();
}

/** Ends the exam, records answers and shows the results view. */
export function finishExam({ timeUp = false } = {}) {
  stopTimer();
  const run = session.run;
  if (!run || run.mode !== 'exam') return;
  // A confirmation left open when time runs out must not cover the results.
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  run.questions.forEach((q) => {
    if (run.answers[q.id]) progress.record(q, run.answers[q.id]);
  });
  go('results', { run, timeUp });
}

/** True when an exam is in progress (used before switching exams). */
export const examInProgress = () => session.run?.mode === 'exam';
