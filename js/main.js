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

register('home', homeView);
register('learn', learnView);
register('exam', examView);
register('results', resultsView);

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

loadQuestions()
  .then(() => {
    syncSwitch();
    go('home', { focus: false });
  })
  .catch(() => {
    const main = root();
    main.removeAttribute('aria-busy');
    main.innerHTML =
      '<p role="alert" class="box note">Nie udało się wczytać pytań. Sprawdź połączenie i odśwież stronę. Jeśli otwierasz plik z dysku, uruchom lokalny serwer (zob. README).</p>';
  });
