/** Entry point: wires the header exam switch, registers views, loads data. */
import { EXAMS } from './config.js';
import { session } from './state.js';
import { loadQuestions, byExam } from './questions.js';
import { announce } from './a11y.js';
import { confirmDialog } from './dialog.js';
import { go, register, root } from './router.js';
import { pluralQuestions } from './utils.js';
import { homeView } from './views/home.js';
import { learnView } from './views/learn.js';
import { examView, examInProgress } from './views/exam.js';
import { resultsView } from './views/results.js';
import { cardsView } from './views/cards.js';
import { startSync } from './sync.js';

register('home', homeView);
register('learn', learnView);
register('exam', examView);
register('results', resultsView);
register('cards', cardsView);

function syncSwitch() {
  for (const exam of EXAMS) {
    document.getElementById(`exam-${exam}`).setAttribute('aria-pressed', String(exam === session.exam));
  }
}

async function selectExam(exam) {
  if (exam === session.exam && !session.run) return;
  if (examInProgress()) {
    const ok = await confirmDialog({
      title: 'Przerwać egzamin próbny?',
      body: 'Egzamin jest w toku. Jeśli przełączysz egzamin, odpowiedzi z tej próby nie zostaną zapisane.',
      confirm: 'Przerwij egzamin',
      cancel: 'Wróć do egzaminu',
      danger: true,
    });
    if (!ok) return;
  }
  session.exam = exam;
  syncSwitch();
  go('home', { focus: false });
  const n = byExam(exam).length;
  announce(`Wybrano ${exam}: ${n} ${pluralQuestions(n)} w banku.`);
}

for (const exam of EXAMS) {
  document.getElementById(`exam-${exam}`).addEventListener('click', () => selectExam(exam));
}

/** Refresh the start page when results arrive from another device, without stealing focus. */
function refreshHome() {
  const main = root();
  if (session.run || !main.querySelector('#learn-form')) return;
  if (main.contains(document.activeElement) && document.activeElement !== main) return; // do not disturb a form in use
  go('home', { focus: false });
}

loadQuestions()
  .then(() => {
    syncSwitch();
    go('home', { focus: false });
    startSync(refreshHome);
  })
  .catch(() => {
    const main = root();
    main.removeAttribute('aria-busy');
    main.innerHTML =
      '<p role="alert" class="box note">Nie udało się wczytać pytań. Sprawdź połączenie i odśwież stronę. Jeśli otwierasz plik z dysku, uruchom lokalny serwer (zob. README).</p>';
  });
