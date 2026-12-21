# Trening CPACC i WAS (IAAP)

Interaktywny trener do egzaminów IAAP **CPACC** i **WAS**: 646 pytań wielokrotnego wyboru po angielsku, z wyjaśnieniami po angielsku i po polsku, pułapkami językowymi, podpowiedziami (EN + PL), rozwinięciami skrótów i odnośnikami do źródeł.

An interactive practice tool for the IAAP **CPACC** and **WAS** exams: 646 multiple-choice questions in English with explanations in English and Polish, hints, expanded abbreviations and source links.

## Jak korzystać / How to use
- Online: https://zanetasochon.github.io/cpacc-was-trainer/
- Lokalnie: uruchom prosty serwer w tym folderze, np. `python3 -m http.server`, i otwórz `http://localhost:8000`. (Plik `index.html` otwarty bezpośrednio z dysku nie wczyta `questions.json`.)
- Tryb nauki: komentarz po każdej odpowiedzi. Tryb egzaminu: 100 (CPACC) lub 75 (WAS) pytań na czas, wynik per domena.
- Postęp zapisuje się tylko w Twojej przeglądarce (localStorage).

## Ważne / Important
- To **nie są prawdziwe pytania egzaminacyjne IAAP**. Pytania są autorskie, napisane na podstawie publicznych materiałów IAAP (Content Outline, Body of Knowledge) i źródeł, do których BoK linkuje. Każde pytanie sprawdził drugi, niezależny przegląd, ale błędy są możliwe.
- These are **not real IAAP exam questions**. They are original items based on IAAP's public Content Outlines, Bodies of Knowledge and the sources they link to.
- Progi zaliczenia w trybie egzaminu (75% / 60%) to robocze założenie, nie oficjalna wartość IAAP (IAAP podaje wynik skalowany 200–800, próg 600).
- Not affiliated with or endorsed by IAAP.

## Format pytań
`questions.json` to tablica obiektów: `id, exam, domain, section, topic, style, difficulty, stem, options{A–D}, answer, explanation_en, explanation_pl, traps_pl, hint_en, hint_pl, glossary, abbr, source{bok_page, urls}`.

Zgłoszenia błędów: Issues w tym repozytorium.

## Licencja / License
- Kod (`index.html`): MIT, zob. `LICENSE`.
- Pytania (`questions.json`): CC BY 4.0. Możesz je kopiować i przerabiać, podając autorkę: Żaneta Sochoń, „Poza Barierami”.
