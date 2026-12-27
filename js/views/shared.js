/** Markup helpers shared by the learn, exam and results views. */
import { esc, linkLabel } from '../utils.js';
import { progress } from '../storage.js';
import { mentionedAnswers, splitByAnswer } from '../explain.js';

/**
 * Escaped text with `code` spans and fenced blocks rendered as <code>
 * (not <pre>, which is not allowed inside <legend>).
 */
const textHtml = (text) =>
  esc(text)
    .replace(/```\w*\n([\s\S]*?)\n```/g, '<code>$1</code>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

export const stemHtml = (q) => textHtml(q.stem);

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
        <span class="option__body"><span lang="en">${textHtml(text)}</span>${badges.join('')}</span>`;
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
  return `${q.hint_en ? `${h(level, 'Hint', ' lang="en"')}<p lang="en">${textHtml(q.hint_en)}</p>` : ''}${
    q.hint_pl ? `${h(level, 'Podpowiedź')}<p>${textHtml(q.hint_pl)}</p>` : ''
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

const LICENSE_URLS = { 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/' };

/** Author, source and licence of a question adapted from someone else's work. */
function attributionHtml(q, level) {
  const a = q.attribution;
  if (!a) return '';
  return `${h(level, 'Autor i licencja')}<p>Pytanie na podstawie <a href="${esc(a.url)}" lang="en">${esc(a.title)}</a>, autor: <span lang="en">${esc(a.author)}</span>, licencja <a href="${esc(LICENSE_URLS[q.license])}">${esc(q.license)}</a>. Zmiany: redakcja treści, kolejność odpowiedzi, wyjaśnienia, podpowiedzi i tłumaczenie.</p>`;
}

const optionHtml = (q, key) => `<b>${key}. <span lang="en">${textHtml(q.options[key])}</span></b>`;

/**
 * Explanation in which the text of an answer stands next to its letter.
 * @param {'en'|'pl'} lang
 */
export function explanationHtml(q, text, lang) {
  const attr = lang === 'en' ? ' lang="en"' : '';
  const parts = splitByAnswer(text, lang);
  const shown = new Set(parts.flatMap((p) => p.letters));
  const mentioned = mentionedAnswers(text).filter((key) => !shown.has(key));
  const body = parts
    .map(({ letters, text: t }) =>
      letters.length
        ? `<div class="answer-note"><p>${letters.map((key) => optionHtml(q, key)).join('<br>')}</p><p${attr}>${textHtml(t)}</p></div>`
        : `<p${attr}>${textHtml(t)}</p>`,
    )
    .join('');
  return `${body}${
    mentioned.length ? `<div class="answer-note"><p>${mentioned.map((key) => optionHtml(q, key)).join('<br>')}</p></div>` : ''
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
    ${h(sub, 'Explanation', ' lang="en"')}${explanationHtml(q, q.explanation_en, 'en')}
    ${h(sub, 'Wyjaśnienie')}${explanationHtml(q, q.explanation_pl, 'pl')}
    ${q.traps_pl ? `${h(sub, 'Pułapki')}${explanationHtml(q, q.traps_pl, 'pl')}` : ''}
    ${abbrHtml(q, sub)}
    ${
      q.glossary?.length
        ? `${h(sub, 'Słowniczek')}<ul class="plain-list">${q.glossary
            .map((g) => `<li><b lang="en">${textHtml(g.en)}</b> – ${textHtml(g.pl)}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${sourcesHtml(q, sub)}
    ${attributionHtml(q, sub)}
  </section>`;
}

/** Toggle button for flagging; label stays constant, state is aria-pressed. */
export const flagButtonHtml = (q) =>
  `<button type="button" class="toggle" data-action="flag" aria-pressed="${progress.isFlagged(q.id)}">Oznacz do powtórki</button>`;
