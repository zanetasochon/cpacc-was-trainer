/**
 * Private note for a question, and its flashcard. The card follows the note by itself:
 * written by Claude when the user's repository has that set up, else made from the question.
 */
import { esc } from '../utils.js';
import { announce } from '../a11y.js';
import { progress } from '../storage.js';
import { sendNote, writesCards } from '../sync.js';

const MAX = 1000;
const IDLE = 10000; // a pause in typing after which the note counts as finished

const cardHtml = (card) =>
  card
    ? `<p><b>Fiszka:</b> <span lang="en">${esc(card.front)}</span></p>
       <p><span lang="en">${esc(card.back_en)}</span><br>${esc(card.back_pl)}</p>`
    : '';

export const noteHtml = (q) => {
  const card = progress.card(q.id);
  return `<div class="note-box box" data-note="${esc(q.id)}">
    <label for="note-${esc(q.id)}">Co sprawiło trudność? Twoja notatka</label>
    <textarea id="note-${esc(q.id)}" rows="3" maxlength="${MAX}">${esc(progress.note(q.id))}</textarea>
    <div class="row" data-add-row${card ? ' hidden' : ''}><button type="button" data-add>Dodaj do fiszek</button></div>
    <p class="muted" data-card-status></p>
    <div data-card>${cardHtml(card)}</div>
  </div>`;
};

/**
 * The note is available at once; the card shows the answer, so it waits for `answered`.
 * @returns {() => void} call it when the question has just been answered
 */
export function bindNote(main, q, { answered = () => true } = {}) {
  const box = main.querySelector(`[data-note="${CSS.escape(q.id)}"]`);
  const field = box.querySelector('textarea');
  const row = box.querySelector('[data-add-row]');
  const cardBox = box.querySelector('[data-card]');
  const cardStatus = box.querySelector('[data-card-status]');
  let timer;
  let idle;
  const save = () => {
    clearTimeout(timer);
    progress.setNote(q.id, field.value.trim());
  };
  field.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
    clearTimeout(idle);
    idle = setTimeout(finish, IDLE);
  });
  const makeCard = () => progress.setCard(q.id, { front: q.stem, back_en: q.options[q.answer], back_pl: q.explanation_pl });

  const show = () => {
    const card = progress.card(q.id);
    const waiting = writesCards() && progress.awaitsCard(q.id);
    row.hidden = !answered() || Boolean(card) || waiting;
    cardStatus.textContent = waiting ? 'Claude pisze fiszkę z tej notatki. Pojawi się tu sama, możesz iść dalej.' : '';
    cardBox.innerHTML = answered() ? cardHtml(card) : '';
  };
  const sync = () => {
    // Without Claude the card is made here, once the answer may be shown.
    if (answered() && !writesCards() && progress.note(q.id) && !progress.card(q.id) && progress.awaitsCard(q.id)) {
      makeCard();
      announce('Dodano fiszkę.');
    }
    show();
  };
  function finish() {
    clearTimeout(idle);
    save();
    if (progress.awaitsCard(q.id)) sendNote();
    if (box.isConnected) sync();
  }
  field.addEventListener('change', finish);

  let shownCard = progress.card(q.id)?.t;
  const stop = progress.onChange(() => {
    if (!box.isConnected) return stop();
    const card = progress.card(q.id);
    const isNew = card && card.t !== shownCard;
    shownCard = card?.t;
    show();
    if (isNew && writesCards() && answered()) announce('Fiszka z notatki jest gotowa.');
  });
  show();

  box.querySelector('[data-add]').addEventListener('click', () => {
    save();
    makeCard();
    show();
    cardBox.setAttribute('tabindex', '-1');
    cardBox.focus();
    announce('Dodano fiszkę.');
  });
  return sync;
}
