/** Optional sync with a private GitHub repository: status and settings. */
import { esc } from '../utils.js';
import { announce } from '../a11y.js';
import { connect, disconnect, onSyncStatus, syncNow, syncRepo, syncStatus } from '../sync.js';
import { go } from '../router.js';

export function syncHtml() {
  const { kind, text } = syncStatus();
  if (syncRepo()) {
    return `<p>Synchronizacja z prywatnym repozytorium <b>${esc(syncRepo())}</b>.</p>
      <p id="sync-status" class="sync-status${kind === 'error' ? ' is-error' : ''}">${esc(text)}</p>
      <div class="row"><button type="button" id="sync-now">Synchronizuj teraz</button>
      <button type="button" id="sync-off">Rozłącz</button></div>`;
  }
  return `<details class="sync">
      <summary>Synchronizacja (opcjonalnie)</summary>
      <p>Zapisuje kopię wyników, notatek i fiszek w Twoim prywatnym repozytorium na GitHubie. Token zostaje w tej przeglądarce i trafia tylko do GitHuba.</p>
      <form id="sync-form" novalidate>
        <label for="sync-repo">Prywatne repozytorium (nazwa-konta/nazwa)</label>
        <input id="sync-repo" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="sync-error">
        <label for="sync-token">Token GitHub z dostępem tylko do tego repozytorium</label>
        <input id="sync-token" type="password" autocomplete="off" aria-describedby="sync-help sync-error">
        <p id="sync-help" class="muted">Utwórz go w <a href="https://github.com/settings/personal-access-tokens/new">ustawieniach GitHuba</a>: „Only select repositories”, uprawnienie Contents: Read and write.</p>
        <p id="sync-error" class="error" role="alert"></p>
        <button type="submit" class="primary">Połącz</button>
      </form>
    </details>`;
}

let stopListening = () => {};

export function bindSync(main) {
  stopListening();
  stopListening = onSyncStatus(({ kind, text }) => {
    const line = document.getElementById('sync-status');
    if (!line) return;
    line.textContent = text;
    line.classList.toggle('is-error', kind === 'error');
  });

  main.querySelector('#sync-now')?.addEventListener('click', async () => {
    await syncNow();
    announce(syncStatus().text);
  });
  main.querySelector('#sync-off')?.addEventListener('click', () => {
    disconnect();
    go('home');
    announce('Rozłączono. Wyniki zostają w tej przeglądarce.');
  });
  main.querySelector('#sync-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = main.querySelector('#sync-error');
    error.textContent = '';
    announce('Łączę z GitHubem.');
    try {
      await connect(main.querySelector('#sync-repo').value, main.querySelector('#sync-token').value);
      go('home');
      announce(`Połączono. ${syncStatus().text}`);
    } catch (err) {
      error.textContent = err.message;
    }
  });
}
