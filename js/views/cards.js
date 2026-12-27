/** Flashcard review: question, reveal, then "know it" or "not yet". */
import { session } from '../state.js';
import { progress } from '../storage.js';
import { announce, focusElement } from '../a11y.js';
import { confirmDialog } from '../dialog.js';
import { go, mount } from '../router.js';
import { esc } from '../utils.js';

export const dueCards = (questions) => questions.filter((q) => (progress.card(q.id)?.due ?? Infinity) <= Date.now());

export function cardsView({ questions }) {
  const order = questions
    .filter((q) => progress.card(q.id))
    .sort((a, b) => progress.card(a.id).box - progress.card(b.id).box || progress.card(a.id).due - progress.card(b.id).due);
  session.run = { mode: 'cards' };
  let known = 0;
  let seen = 0;

  const show = (i) => {
    if (i >= order.length) {
      const main = mount(
        `<h2 data-view-heading>Koniec powtórki: ${known} z ${seen}</h2>
        <p>Fiszki oznaczone „Umiem” wrócą za kilka dni, pozostałe są od razu do powtórki.</p>
        <div class="row"><button type="button" class="primary" id="home">Wróć do strony głównej</button></div>`,
        { title: ['Koniec powtórki', 'Fiszki'] },
      );
      main.querySelector('#home').addEventListener('click', () => go('home'));
      return;
    }
    const q = order[i];
    const card = progress.card(q.id);
    const note = progress.note(q.id);
    const title = `Fiszka ${i + 1} z ${order.length}`;
    const main = mount(
      `<h2 data-view-heading>${title}</h2>
      <p><span class="tag" lang="en">${esc(q.id)}</span></p>
      <div class="box"><p class="flashcard__front" lang="en">${esc(card.front)}</p></div>
      <div class="row" id="reveal-row">
        <button type="button" class="primary" id="reveal">Pokaż odpowiedź</button>
        <button type="button" id="end">Zakończ powtórkę</button>
      </div>
      <div id="back" hidden>
        <section class="box" aria-labelledby="back-title">
          <h3 id="back-title">Odpowiedź</h3>
          <p lang="en">${esc(card.back_en)}</p>
          <p>${esc(card.back_pl)}</p>
          ${note ? `<p class="muted">Twoja notatka: ${esc(note)}</p>` : ''}
        </section>
        <div class="row">
          <button type="button" class="primary" data-grade="1">Umiem</button>
          <button type="button" data-grade="0">Jeszcze nie</button>
          <button type="button" class="danger" id="remove">Usuń fiszkę</button>
        </div>
      </div>`,
      { title: [title, 'Fiszki'] },
    );
    main.querySelector('#end').addEventListener('click', () => (seen ? show(order.length) : go('home')));
    main.querySelector('#reveal').addEventListener('click', () => {
      main.querySelector('#reveal-row').remove();
      main.querySelector('#back').hidden = false;
      focusElement(main.querySelector('#back-title'));
    });
    main.querySelectorAll('[data-grade]').forEach((b) =>
      b.addEventListener('click', () => {
        const ok = b.dataset.grade === '1';
        progress.gradeCard(q.id, ok);
        seen += 1;
        if (ok) known += 1;
        show(i + 1);
      }),
    );
    main.querySelector('#remove').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Usunąć fiszkę?',
        body: 'Notatka przy pytaniu zostanie. Fiszkę możesz z niej zrobić jeszcze raz.',
        confirm: 'Usuń fiszkę',
        danger: true,
      });
      if (!ok) return;
      progress.removeCard(q.id);
      show(i + 1);
      announce('Fiszka usunięta.');
    });
  };
  show(0);
}
