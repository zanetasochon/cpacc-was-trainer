/** Markup helpers shared by the learn, exam and results views. */
import { esc, linkLabel } from '../utils.js';
import { progress } from '../storage.js';

/** Question stem: escaped, `code` spans rendered as <code>. */
export const stemHtml = (q) => esc(q.stem).replace(/`([^`]+)`/g, '<code>$1</code>');

const h = (level, content, attrs = '') => `<h${level}${attrs}>${content}</h${level}>`;

/**
 * Radio options for a question.
 * @param {object} q
 * @param {{name?: string, chosen?: string, reveal?: boolean, interactive?: boolean}} [opts]
 *   reveal: mark the correct answer and the chosen one with text badges,
 *   so the result is not conveyed by colour alone (WCAG 1.4.1).
 */
export function optionsHtml(q, { name = 'answer', chosen, reveal = false, interactive = true } = {}) {
  return Object.entries(q.options)
    .map(([key, text]) => {
      const isAnswer = key === q.answer;
      const isChosen = key === chosen;
      const cls = ['option'];
      const badges = [];
      if (reveal && isAnswer) {
        cls.push('option--correct');
        badges.push('<span class="badge badge--correct">✓ Poprawna odpowiedź</span>');
      }
      if (reveal && isChosen && !isAnswer) {
        cls.push('option--wrong');
        badges.push('<span class="badge badge--wrong">✗ Twoja odpowiedź</span>');
      }
      if (reveal && isChosen && isAnswer) badges.push('<span class="badge badge--correct">Twoja odpowiedź</span>');
      const body = `<span class="option__key">${key}.</span>
        <span class="option__body"><span lang="en">${esc(text)}</span>${badges.join('')}</span>`;
      if (!interactive) return `<div class="${cls.join(' ')}">${body}</div>`;
      return `<label class="${cls.join(' ')}" data-key="${key}">
        <input type="radio" name="${name}" value="${key}"${isChosen ? ' checked' : ''}${reveal ? ' disabled' : ''}>${body}</label>`;
    })
    .join('');
}

/** Tags with the question id and topic. */
export const metaHtml = (q) =>
  `<span class="tag" lang="en"><span class="visually-hidden">ID: </span>${esc(q.id)}</span>${
    q.topic ? ` <span class="tag" lang="en"><span class="visually-hidden">Temat: </span>${esc(q.topic)}</span>` : ''
  }`;

export function abbrHtml(q, level) {
  if (!q.abbr?.length) return '';
  return `${h(level, 'Skróty')}<ul class="plain-list">${q.abbr
    .map((x) => `<li><b lang="en">${esc(x.a)}</b> = <span lang="en">${esc(x.en)}</span>: ${esc(x.pl)}</li>`)
    .join('')}</ul>`;
}

export function hintHtml(q, level = 3) {
  return `${q.hint_en ? `${h(level, 'Hint', ' lang="en"')}<p lang="en">${esc(q.hint_en)}</p>` : ''}${
    q.hint_pl ? `${h(level, 'Podpowiedź')}<p>${esc(q.hint_pl)}</p>` : ''
  }${abbrHtml(q, level)}`;
}

export const hasHint = (q) => Boolean(q.hint_en || q.hint_pl || q.abbr?.length);

function sourcesHtml(q, level) {
  const urls = (q.source?.urls || []).filter((u) => /^https?:\/\//.test(u));
  const page = q.source?.bok_page;
  if (!urls.length && !page) return '';
  return `${h(level, 'Źródła')}${page ? `<p>Body of Knowledge, s. ${esc(page)}</p>` : ''}${
    urls.length
      ? `<ul class="plain-list">${urls.map((u) => `<li><a href="${esc(u)}" lang="en">${esc(linkLabel(u))}</a></li>`).join('')}</ul>`
      : ''
  }`;
}

/**
 * Feedback after answering.
 * @param {object} q
 * @param {string|undefined} choice
 * @param {{level?: number, idPrefix?: string}} [opts] heading level of the verdict
 */
export function feedbackHtml(q, choice, { level = 3, idPrefix = 'fb' } = {}) {
  const ok = choice === q.answer;
  const sub = level + 1;
  const verdict = ok
    ? 'Dobrze!'
    : `${choice ? 'Źle.' : 'Brak odpowiedzi.'} Poprawna odpowiedź: ${esc(q.answer)}`;
  return `<section class="feedback box" aria-labelledby="${idPrefix}-verdict">
    ${h(level, verdict, ` id="${idPrefix}-verdict" class="verdict verdict--${ok ? 'correct' : 'wrong'}"`)}
    ${h(sub, 'Explanation', ' lang="en"')}<p lang="en">${esc(q.explanation_en)}</p>
    ${h(sub, 'Wyjaśnienie')}<p>${esc(q.explanation_pl)}</p>
    ${q.traps_pl ? `${h(sub, 'Pułapki')}<p>${esc(q.traps_pl)}</p>` : ''}
    ${abbrHtml(q, sub)}
    ${
      q.glossary?.length
        ? `${h(sub, 'Słowniczek')}<ul class="plain-list">${q.glossary
            .map((g) => `<li><b lang="en">${esc(g.en)}</b> – ${esc(g.pl)}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${sourcesHtml(q, sub)}
  </section>`;
}

/** Toggle button for flagging; label stays constant, state is aria-pressed. */
export const flagButtonHtml = (q) =>
  `<button type="button" class="toggle" data-action="flag" aria-pressed="${progress.isFlagged(q.id)}">Oznacz do powtórki</button>`;
