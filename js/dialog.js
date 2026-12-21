/**
 * Accessible confirmation built on the native <dialog> element:
 * modal, focus is trapped and returned by the browser, Esc cancels.
 */
import { esc } from './utils.js';

let counter = 0;

/**
 * @param {{title: string, body: string, confirm: string, cancel?: string, danger?: boolean}} options
 * @returns {Promise<boolean>}
 */
export function confirmDialog({ title, body, confirm, cancel = 'Anuluj', danger = false }) {
  counter += 1;
  const id = `dlg-${counter}`;
  const opener = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.setAttribute('aria-describedby', `${id}-body`);
  dialog.innerHTML = `
    <h2 id="${id}-title">${esc(title)}</h2>
    <p id="${id}-body">${esc(body)}</p>
    <div class="row actions">
      <button type="button" value="cancel" autofocus>${esc(cancel)}</button>
      <button type="button" value="confirm" class="${danger ? 'danger' : 'primary'}">${esc(confirm)}</button>
    </div>`;
  document.body.append(dialog);

  return new Promise((resolve) => {
    let result = false;
    dialog.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      result = button.value === 'confirm';
      dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
      resolve(result);
    });
    dialog.showModal();
  });
}
