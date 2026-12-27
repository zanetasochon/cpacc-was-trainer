/** Private note for a question, and a flashcard made from the question. */
import { esc } from '../utils.js';
import { announce } from '../a11y.js';
import { progress } from '../storage.js';

const MAX = 1000;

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
  let timer;
  const save = () => {
    clearTimeout(timer);
    progress.setNote(q.id, field.value.trim());
  };
  field.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  });
  field.addEventListener('change', save);

  const sync = () => {
    const card = progress.card(q.id);
    row.hidden = !answered() || Boolean(card);
    cardBox.innerHTML = answered() ? cardHtml(card) : '';
  };
  sync();

  box.querySelector('[data-add]').addEventListener('click', () => {
    save();
    progress.setCard(q.id, { front: q.stem, back_en: q.options[q.answer], back_pl: q.explanation_pl });
    sync();
    cardBox.setAttribute('tabindex', '-1');
    cardBox.focus();
    announce('Dodano fiszkę.');
  });
  return sync;
}
