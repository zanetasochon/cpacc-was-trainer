# Deklaracja dostępności

**Cel:** zgodność z [WCAG 2.2](https://www.w3.org/TR/WCAG22/) na poziomie **AA**.

**Stan:** zmiany z wersji 2.0 przeszły testy automatyczne i przegląd kodu pod kątem kryteriów WCAG 2.2 A/AA. Pełny ręczny audyt z czytnikami ekranu jest w toku, dlatego status to na razie *częściowa zgodność do potwierdzenia*, a nie deklaracja pełnej zgodności.

## Co jest zrobione

| Obszar | Rozwiązanie | WCAG |
|---|---|---|
| Struktura | Landmarki (`header`, `main`, `footer`), jeden `h1`, nagłówek `h2` w każdym widoku, link „Przejdź do treści” | 1.3.1, 2.4.1, 2.4.6 |
| Język | Strona `lang="pl"`, treść pytań, odpowiedzi, wyjaśnień i podpowiedzi po angielsku w `lang="en"` | 3.1.1, 3.1.2 |
| Tytuł strony | Zmienia się z widokiem, np. „Pytanie 3 z 100 – Egzamin CPACC – Trening CPACC i WAS” | 2.4.2 |
| Fokus | Po zmianie widoku fokus trafia na nagłówek; po sprawdzeniu odpowiedzi na werdykt; po zamknięciu dialogu wraca do przycisku | 2.4.3 |
| Widoczny fokus | Obrys 3 px z kontrastem ≥ 3:1 w trybie jasnym i ciemnym | 2.4.7, 1.4.11 |
| Komunikaty | Wynik, oznaczenia, zmiana egzaminu i ostrzeżenia o czasie w regionach `aria-live`, bez przenoszenia fokusu | 4.1.3 |
| Błędy | Brak wybranej odpowiedzi albo pusty zakres nauki: komunikat tekstowy przy polu (`role="alert"`) | 3.3.1, 3.3.2 |
| Kolor | Poprawna i błędna odpowiedź opisane tekstem („✓ Poprawna odpowiedź”, „✗ Twoja odpowiedź”); stan przycisków i mapy pytań pokazany kształtem (✓, ⚑, podkreślenie), nie tylko kolorem | 1.4.1 |
| Kontrast | Tekst ≥ 4,5:1 (np. nagłówek: biały na `#00704a` = 6,2:1; wcześniej `#00a86b` = 3,1:1) | 1.4.3 |
| Czas | Egzamin można uruchomić bez limitu czasu albo z dodatkową godziną; ostrzeżenia 10 min i 1 min przed końcem | 2.2.1 |
| Dopasowanie | Brak przewijania w poziomie przy 320 px; tabela wyników przewija się we własnym regionie; odstępy tekstu można zmieniać | 1.4.4, 1.4.10, 1.4.12 |
| Cele dotykowe | Przyciski min. 44 × 44 px; całe pole odpowiedzi jest klikalne | 2.5.8 |
| Dialogi | Natywny `<dialog>` z `showModal()`: fokus w środku, Esc zamyka, fokus wraca | 2.1.2, 2.4.3 |
| Preferencje | Tryb jasny/ciemny wg systemu, `prefers-reduced-motion`, tryb wysokiego kontrastu (`forced-colors`) | 1.4.11 |
| Pomoc | Stała stopka z linkiem do zgłoszeń na każdej stronie | 3.2.6 |

Kryteria 2.4.11 (Focus Not Obscured), 2.5.7 (Dragging), i 3.3.7 (Redundant Entry) są spełnione, bo aplikacja nie ma przyklejonych elementów, przeciągania ani formularzy wieloetapowych. 3.3.8 (Accessible Authentication): jedyne pole uwierzytelniania to token opcjonalnej synchronizacji, który można wkleić; nie trzeba go zapamiętywać ani przepisywać.

## Jak testujemy

- **Automatycznie (CI):** axe-core (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) dla każdego widoku i stanu, w szerokościach 320, 768 i 1280 px, w trybie jasnym i ciemnym; html-validate z presetem a11y; testy Playwright dla klawiatury, fokusu, komunikatów, czasu, reflow, odstępów tekstu i rozmiaru celów.
- **Ręcznie (do zrobienia przed deklaracją pełnej zgodności):** NVDA + Firefox, VoiceOver + Safari (macOS i iOS), TalkBack + Chrome, powiększenie 200% i 400%, tryb wysokiego kontrastu Windows.

## Znane ograniczenia

- Postęp egzaminu próbnego nie przetrwa odświeżenia strony (wyniki nauki i oznaczenia się zapisują).
- Linki do źródeł prowadzą do stron zewnętrznych, za których dostępność projekt nie odpowiada.

## Zgłoś problem

[Załóż issue w repozytorium](https://github.com/zanetasochon/cpacc-was-trainer/issues) i opisz, na jakiej stronie, z jakim sprzętem lub technologią asystującą wystąpił problem.
