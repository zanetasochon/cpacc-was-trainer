/** Home: progress per domain, learn and mock-exam setup, reset. */
import { DOMAINS, DOMAIN_WEIGHTS, EXAM_LENGTH, TIME_LIMITS, DEFAULT_TIME_LIMIT } from '../config.js';
import { byExam, sectionsOf, filterQuestions } from '../questions.js';
import { progress } from '../storage.js';
import { session } from '../state.js';
import { announce } from '../a11y.js';
import { confirmDialog } from '../dialog.js';
import { go, mount } from '../router.js';
import { esc, percent, pluralQuestions } from '../utils.js';
import { stopTimer } from './exam.js';
import { dueCards } from './cards.js';
import { bindSync, syncHtml } from './sync-settings.js';

function domainStats(questions, domain) {
  const qs = questions.filter((q) => q.domain === domain);
  const done = qs.filter((q) => progress.isAnswered(q.id));
  const ok = done.filter((q) => progress.isCorrect(q.id));
  return { total: qs.length, done: done.length, ok: ok.length };
}

function statCard(exam, questions, domain) {
  const s = domainStats(questions, domain);
  const pc = percent(s.ok, s.done);
  const value = s.done
    ? `${pc}%<span class="visually-hidden"> poprawnych odpowiedzi</span>`
    : '–<span class="visually-hidden"> brak odpowiedzi</span>';
  return `<li class="box">
    <h3 lang="en">${esc(DOMAINS[exam][domain])}</h3>
    <p class="muted">Waga w egzaminie: ${DOMAIN_WEIGHTS[domain] * 100}%</p>
    <p class="stat__value">${value}</p>
    <div class="meter" aria-hidden="true"><span style="width:${percent(s.done, s.total)}%"></span></div>
    <p class="muted">Przerobione ${s.done} z ${s.total}, dobrze ${s.ok}</p>
  </li>`;
}

export function homeView({ focus = true } = {}) {
  stopTimer();
  session.run = null;
  const { exam } = session;
  const questions = byExam(exam);
  const domains = Object.keys(DOMAINS[exam]);
  const sections = sectionsOf(questions);
  const wrong = questions.filter((q) => progress.isWrong(q.id)).length;
  const noted = questions.filter((q) => progress.note(q.id)).length;
  const cards = questions.filter((q) => progress.card(q.id));
  const due = dueCards(questions).length;
  const flagged = questions.filter((q) => progress.isFlagged(q.id)).length;

  const main = mount(
    `<h2 data-view-heading>${exam}: ${questions.length} ${pluralQuestions(questions.length)} w banku</h2>
    <ul class="grid" role="list" aria-label="Postęp w domenach">${domains.map((d) => statCard(exam, questions, d)).join('')}</ul>

    <h2 id="learn-title">Nauka z komentarzem</h2>
    <form class="box" id="learn-form" aria-labelledby="learn-title" novalidate>
      <p>Po każdej odpowiedzi zobaczysz wyjaśnienie po angielsku i po polsku, pułapki i źródła.</p>
      <div class="fields">
        <div class="field">
          <label for="learn-scope">Zakres</label>
          <select id="learn-scope" name="scope">
            <option value="">Wszystkie domeny</option>
            <optgroup label="Domeny">${domains.map((d) => `<option value="${d}">Domena ${d}</option>`).join('')}</optgroup>
            <optgroup label="Sekcje">${sections.map((s) => `<option value="s:${esc(s)}">Sekcja ${esc(s)}</option>`).join('')}</optgroup>
          </select>
        </div>
        <div class="field">
          <label for="learn-which">Pytania</label>
          <select id="learn-which" name="which">
            <option value="new">Jeszcze nierobione</option>
            <option value="all">Wszystkie</option>
            <option value="wrong">Moje błędy (${wrong})</option>
            <option value="flag">Oznaczone do powtórki (${flagged})</option>
            <option value="note">Z notatką (${noted})</option>
          </select>
        </div>
      </div>
      <p id="learn-error" class="error" role="alert"></p>
      <button type="submit" class="primary">Zacznij naukę</button>
    </form>

    <h2>Fiszki</h2>
    <div class="box">
      <p>${
        cards.length
          ? `Fiszki z ${exam}: ${cards.length}, do powtórki teraz: ${due}.`
          : 'Nie masz jeszcze fiszek. Dodasz je przyciskiem „Dodaj do fiszek” pod notatką przy pytaniu.'
      }</p>
      ${
        cards.length
          ? `<div class="row">${due ? '<button type="button" class="primary" data-cards="due">Powtórz fiszki</button>' : ''}
        <button type="button" data-cards="all">Przejrzyj wszystkie</button></div>`
          : ''
      }
    </div>

    <h2 id="exam-title">Egzamin próbny</h2>
    <form class="box" id="exam-form" aria-labelledby="exam-title">
      <p>${EXAM_LENGTH[exam]} pytań losowanych według wag domen (40/40/20), bez podpowiedzi do końca. Na końcu wynik w każdej domenie, jak w raporcie IAAP.</p>
      <fieldset class="field">
        <legend>Limit czasu</legend>
        ${TIME_LIMITS.map(
          (t) => `<label class="check"><input type="radio" name="time" value="${t.id}"${
            t.id === DEFAULT_TIME_LIMIT ? ' checked' : ''
          }> ${esc(t.label)}</label>`,
        ).join('')}
      </fieldset>
      <p class="muted">Przy limicie czasu dostaniesz komunikat 10 minut i 1 minutę przed końcem. Po upływie czasu egzamin zakończy się sam.</p>
      <button type="submit" class="primary">Start egzaminu</button>
    </form>

    <h2>Twoje wyniki</h2>
    <div class="box">
      <p>Wyniki, notatki i fiszki zapisują się tylko w tej przeglądarce (localStorage), chyba że włączysz synchronizację.</p>
      ${syncHtml()}
      <button type="button" class="danger" id="reset">Wyczyść moje wyniki</button>
    </div>`,
    { title: [exam], focus },
  );

  main.querySelector('#learn-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const qs = filterQuestions(questions, { scope: data.get('scope'), which: data.get('which') });
    if (!qs.length) {
      main.querySelector('#learn-error').textContent =
        'Brak pytań dla tego wyboru. Zmień zakres albo rodzaj pytań.';
      main.querySelector('#learn-scope').focus();
      return;
    }
    go('learn', { questions: qs });
  });

  main.querySelector('#exam-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = new FormData(e.currentTarget).get('time');
    const limit = TIME_LIMITS.find((t) => t.id === id) || TIME_LIMITS[0];
    go('exam', { start: true, minutes: limit.minutes });
  });

  main.querySelectorAll('[data-cards]').forEach((b) =>
    b.addEventListener('click', () => go('cards', { questions: b.dataset.cards === 'due' ? dueCards(questions) : cards })),
  );

  bindSync(main);

  main.querySelector('#reset').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Wyczyścić wyniki?',
      body: 'Usuniesz historię odpowiedzi, oznaczenia, notatki i fiszki z obu egzaminów, także z synchronizowanej kopii. Tego nie da się cofnąć.',
      confirm: 'Wyczyść wyniki',
      danger: true,
    });
    if (!ok) return;
    progress.reset();
    go('home');
    announce('Wyniki wyczyszczone.');
  });
}
