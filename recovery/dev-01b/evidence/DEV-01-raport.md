# DEV-01 — raport konsolidacji, 15.12.2026
Status: audyt częściowy; integracja produkcyjna zablokowana.

## GitHub
main i r49-catalog-integration: 7acc4d8337bf16b26ddbe38406de2b5dff6bdad4, identyczne. feature/central-i18n: c19ad864fd4a9e264cc2de44f92909efa7b1b3cc, 11 commitów naprzód, 2 wstecz; wspólna baza 67568959fe366f4cbbeda5126711ccb65d2a0025. Commit 9f356da: HTTP 422. Index main: blob 27f537e9a37324b07df2e63444a23333c6384472, 2671158 znaków. README.md, package.json, sw.js, manifest.json na głównym poziomie zwróciły 404; nie przesądza to o innych ścieżkach. Nie zmieniono GitHub ani produkcji.

## Odzyskane materiały i testy
Pięć oryginalnych ZIP, kontrola CRC bez błędów. Node 22.16.0, wszystkie pliki *.test.mjs w każdym archiwum: RC48 54/54, RC49 54/54, Final 108/108 (zawiera kopię zagnieżdżoną), Checkpoint 73/73, R22 270/270. Łącznie 559 wykonań, nie unikalnych przypadków. Logi w pakiecie. Nie testowano aplikacji main, Androida, przeglądarki, push ani usług produkcyjnych.

## Porównanie
138.0: według dokumentacji baza 417b3d9, Hybrid Premium; kod nieodzyskany. 139.1 C: według wcześniejszych raportów W2, migracje, historia odczytów, kopia odzyskiwania; kod nieodzyskany. 139.2 RC48: 18 ocen Bafang M510/M600. RC49: 8 ocen BT F020.B504; dodano README-RC49.md, audit-rc49.json, test-results-rc49.txt; zmieniono wyłącznie review-queue.json i verified-evidence.json. Final: 2137 rekordów, 755 ocen, 21 otwartych rozbieżności według README; research only. R22: moduły model lookup, preview, migration, rollback, version store, release manifest, signed release, offline, evidence i osobny UI. Checkpoint: audyty i quality gate, brak index.html. Index RC48/49/Final i master_rc1 w R22 ma 2588 bajtów i identyczny blob 6707a678731b13118abd52e5636e7adcace46a82; UI integracji R22 ma 1360 bajtów. Żaden nie jest zamiennikiem index main.

## Plan
1. Zabezpieczyć stary workspace z .git i zmianami roboczymi; odzyskać 9f356da i 417b3d9, porównać z main. Nie resetować starego workspace.
2. Utworzyć izolowaną gałąź konsolidacji dopiero po zabezpieczeniu źródeł. Przenieść testy i18n selektywnie; nie kopiować konfiguracji wdrożeniowej bez przeglądu.
3. Przywrócić Service Core i sprawdzić W1/W2, historię, koszty, własne interwały i izolację kont. Dopiero potem adapter katalogu; porównać Final z R22, nie nadpisywać nowszych dowodów starszymi.
4. Zachować autoApply=false; wymagać zweryfikowanego dopasowania, podpisanego manifestu i testów rollback/offline/IndexedDB/dwóch kart.
5. Testy regresji pełnej aplikacji, siedmiu języków, Androida i push w środowisku testowym; żadnego wdrożenia bez zgody.

Rekomendacja: main jako tymczasowa baza powłoki aplikacji, odzyskany 139.1 C jako kandydat silnika, Final jako źródło katalogu badawczego, R22 jako kandydat warstwy integracji. Nie ustalono ostatecznej bazy scalonej. Brak pełnego kodu 139.1 C i potwierdzenia integracji blokuje zamknięcie DEV-01.
