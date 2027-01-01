# Trening CPACC i WAS (IAAP)

Interaktywny trener do egzaminów IAAP **CPACC** i **WAS**: 789 pytań wielokrotnego wyboru po angielsku, z wyjaśnieniami po angielsku i po polsku, pułapkami językowymi, podpowiedziami (EN + PL), rozwinięciami skrótów i odnośnikami do źródeł.

An interactive practice tool for the IAAP **CPACC** and **WAS** exams: 789 multiple-choice questions in English with explanations in English and Polish, hints, expanded abbreviations and source links.

## Jak korzystać / How to use
- Online: https://zanetasochon.github.io/cpacc-was-trainer/
- Lokalnie: `npm start` (albo `python3 -m http.server`) i otwórz `http://localhost:8000`. Plik `index.html` otwarty bezpośrednio z dysku nie zadziała, bo przeglądarka nie wczyta modułów JS ani `questions.json`.
- Tryb nauki: komentarz po każdej odpowiedzi. Tryb egzaminu: 100 (CPACC) lub 75 (WAS) pytań, z limitem 2 h, 3 h albo bez limitu czasu, wynik per domena.
- Przy każdym pytaniu możesz zapisać notatkę, a po odpowiedzi fiszka powstaje z niej sama. Przycisk „Dodaj do fiszek” robi fiszkę bez notatki. Fiszki, które umiesz, wracają po 1, 2, 4, 7 i 14 dniach.
- Wyniki, notatki i fiszki zapisują się tylko w Twojej przeglądarce (localStorage). Opcjonalnie możesz włączyć kopię w swoim **prywatnym** repozytorium na GitHubie (sekcja „Twoje wyniki”). Trener odmawia zapisu w publicznym.

## Ważne / Important
- Pytania opracowane na podstawie CPACC/WAS Body of Knowledge i materiałów źródłowych do niego. Każde pytanie sprawdził drugi, niezależny przegląd, ale błędy są możliwe.
- Questions developed from the CPACC/WAS Body of Knowledge and its source materials.
- 89 pytań (sekcja „was-practice”) to opracowanie otwartego zbioru [was-practice](https://github.com/robfentress/was-practice) (Rob Fentress i współautorzy, CC BY-SA 4.0). Sekcja „dodatkowe” to własne pytania na luki w banku, a „POUR” ćwiczy przypisywanie barier i kryteriów sukcesu WCAG do czterech zasad.
- Progi zaliczenia w trybie egzaminu (75% / 60%) to robocze założenie, nie oficjalna wartość IAAP (IAAP podaje wynik skalowany 200–800, próg 600).
- **Niezależny projekt, niepowiązany z IAAP.** / **Independent project, not affiliated with IAAP.**

## Dostępność / Accessibility
Cel: WCAG 2.2 AA. Szczegóły, sposób testowania i znane ograniczenia: [ACCESSIBILITY.md](ACCESSIBILITY.md).

## Struktura

```
index.html          szkielet strony (landmarki, regiony aria-live)
css/app.css         style, tokeny kolorów z kontrastami
icons/              favicon (SVG + PNG), ikona dla iOS
fonts/              Schibsted Grotesk (SIL OFL 1.1), hostowany lokalnie
js/main.js          start aplikacji, przełącznik egzaminu
js/router.js        widoki, tytuł strony, fokus po zmianie widoku
js/a11y.js          komunikaty aria-live, fokus, tytuł
js/dialog.js        dialog potwierdzenia (<dialog>)
js/storage.js       postęp w localStorage (klucz cw.v1, zgodny z wersją 1)
js/questions.js     wczytywanie i filtrowanie pytań
js/sync.js          opcjonalna synchronizacja z prywatnym repo (API GitHuba, bez backendu)
js/explain.js       dzieli wyjaśnienie na części i dobiera do litery treść odpowiedzi
js/views/           home, learn, exam, results, cards, note, sync-settings, shared
tests/              walidacja danych, Playwright + axe-core
```

## Rozwój / Development
```sh
npm install
npm start      # serwer lokalny
npm run lint   # ESLint + html-validate (a11y)
npm test       # dane + testy dostępności i klawiatury (Playwright + axe-core)
```
Commity w formacie Conventional Commits, zob. [CONTRIBUTING.md](CONTRIBUTING.md).

## Format pytań
`questions.json` to tablica obiektów: `id, exam, domain, section, topic, style, difficulty, stem, options{A–D}, answer, explanation_en, explanation_pl, traps_pl, hint_en, hint_pl, glossary, abbr, source{bok_page, urls}`. Pytania innych autorów mają też `license` i `attribution{author, title, url, question}`.

Zgłoszenia błędów: Issues w tym repozytorium.

## Licencja / License
- Kod (HTML, CSS, JS, testy): MIT, zob. `LICENSE`.
- Font Schibsted Grotesk: SIL OFL 1.1, zob. `fonts/OFL.txt`.
- Pytania (`questions.json`): CC BY 4.0. Możesz je kopiować i przerabiać, podając autorkę: Żaneta Sochoń, „Poza Barierami”.
- Wyjątek: pytania z polem `license` (sekcja „was-practice”) są na licencji [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Autor oryginału: Rob Fentress i współautorzy, [was-practice](https://github.com/robfentress/was-practice). Zmiany: wybór i redakcja pytań, kolejność odpowiedzi, dodane wyjaśnienia, podpowiedzi i tłumaczenie. Przeróbki tych pytań trzeba udostępniać na tej samej licencji.
