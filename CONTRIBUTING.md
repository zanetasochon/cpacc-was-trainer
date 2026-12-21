# Jak współtworzyć / Contributing

## Commity: Conventional Commits

Każdy commit ma format [Conventional Commits](https://www.conventionalcommits.org/pl/v1.0.0/):

```
<typ>(<opcjonalny zakres>): <krótki opis w trybie rozkazującym>
```

Typy: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
Zmiana niekompatybilna: `!` po typie albo stopka `BREAKING CHANGE:`.

Przykłady:

- `feat(exam): add option to run the mock exam without a time limit`
- `fix(a11y): announce validation error when no answer is selected`
- `fix(questions): correct answer key in CPACC-D1A-012`

Format sprawdza [commitlint](https://commitlint.js.org/) w CI dla każdego pull requesta. Lokalnie: `npm run commitlint`.

## Dostępność to warunek wejścia

Zmiana w interfejsie musi:

1. przejść `npm run lint` (ESLint + html-validate z presetem a11y),
2. przejść `npm test` (walidacja `questions.json` + Playwright z axe-core w trzech szerokościach ekranu, w trybie jasnym i ciemnym, plus testy klawiatury i fokusu),
3. zostać sprawdzona ręcznie: sama klawiatura, czytnik ekranu (NVDA + Firefox/Chrome albo VoiceOver + Safari), powiększenie 200% i 400% (szerokość 320 px).

Testy automatyczne wyłapują tylko część problemów. Punkt 3 nie jest opcjonalny.

## Uruchomienie lokalne

```sh
npm install
npm start            # http://localhost:8000
npm test             # potrzebna przeglądarka: npx playwright install chromium
```
