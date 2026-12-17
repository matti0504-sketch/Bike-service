# DEV-03R • WIP • przekazanie do nadzoru

Rekomenduję niezależne sprawdzenie czterech korekt. Odbiór pełnych danych i dowodów producentów pozostaje otwarty. Gałąź feature/dev-03-component-database, wejście 5a68ebfa8dec6ff3ca772cfab177da8690ccdcb2, kod 1b9009a57911e8759bb08d191a5af61ff3be1aa2. Dokumentacja i dowody w następnym commicie. CHECKPOINT.txt podaje obie rewizje. CHANGES.DEV03R.txt obejmuje różnicę względem wejścia.

## Korekty i wyniki

| Kryterium | Wynik lokalny | Dowód w evidence/dev03r |
|---|---|---|
| QA-03-01 | PASS. Nieznany sufiks pozostaje kandydatem. Próba zapisu „FOX 36 Unknown Gen 99” zachowała tekst bez ID i roku. | node.log, marker.log |
| QA-03-02 | PASS. Lista wariantów, dopasowanie dokładnego kodu niezależnie od kolejności, odmowa przy dwóch zgodnych lub sprzecznych kodach. Dwa warianty jednego modelu wyłącznie w syntetycznych testach modułu. W formularzu sprawdzono istniejący kod DU-EP801. | node.log, ui.log |
| QA-03-03 | PASS. Osobne pole year i zgodna treść wymagana dla ograniczonego rocznika. Brak roku nie przydziela reguły E. Heurystyka B nadal może zaproponować ten sam próg. | node.log, ui.log, d1.log |
| QA-03-04 | PASS w środowisku lokalnym. Odmowa przy utracie znacznika, starym kontrolerze, zmianie wydania i konflikcie dwóch otwartych kart. Zwykła edycja offline działa po odmowie. | marker.log, ui.log, storage.log |

Mechanizm W2 pozostaje lokalny i offline. navigator.onLine nie rozstrzyga dostępności serwera na pętli zwrotnej. Zapis planV1 wymaga świeżego odczytu lokalnego modułu z unikalnym parametrem, dodatniego transferu w Resource Timing, zgodności skrótu i braku pośrednictwa Service Workera. Po 5 sekundach bez wyniku następuje odmowa. Nie uruchamiamy komunikacji z zewnętrznym katalogiem. Test starego workera wykorzystał rzeczywisty kontroler Chromium z syntetyczną zachowaną odpowiedzią. Test utraty połączenia przerwał żądanie przez Playwright. Druga edycja katalogu jest testowa.

Podejście konserwatywne blokuje akceptację także pod aktualnym kontrolerem i przy braku danych pomiarowych przeglądarki. Użyj świeżego profilu bez kontrolera do prób na syntetycznych danych. Nie czyść profilu z danymi użytkownika. Przy braku potwierdzenia aplikacja informuje o zachowaniu planu. To zabezpieczenie lokalnego wydania zakłada zaufany serwer plików. Nie wykryje celowego wystawienia całego starszego pakietu przez administratora. Nie zmieniano ADR, kontraktu historii ani blokady chmury.

## Regresja i ograniczenia

[Macierz](DEV-03R-macierz-testow.csv) zawiera 38 PASS, 0 FAIL, 1 BLOCKED i 10 NOT RUN. Liczby obejmują pokrywające się grupy. D1-R01–21, w tym DEV02-Z1–3 dla D2, M08, 14 testów Node 24.22.3 i Chromium 156 na Linuxie. Rzeczywiste magazyny W1/W2, syntetyczny garaż, restart, konflikt, zachowanie historii, odczytów, kotwic, kosztów i cykli. Siedem języków 320 i 430 px. D1-R17 obejmuje przeniesienie planu. Pełne ADR-001 i ADR-002, pięć niezmienionych zestawów D, pełny zestaw Node, ocena formalna oraz produkcja pozostają NOT RUN. Historyczny P07 pozostaje FAIL z odstępstwem. Nie przenoszono zaliczeń P07-R.

Podczas przygotowania testu przeglądarki CSP odrzuciła wykonanie tekstowego warunku oczekiwania. Zastosowano funkcję bez zmiany CSP. Pierwsze porównanie W2 obejmowało zapis otwarcia edytora (zmienione revision i records). Pomiar przed zgodą przeniesiono za otwarcie formularza. Po odmowie porównano całe W2, aktywny interwał W1 oraz możliwość dalszego zapisu. Na testowanej rewizji przebieg zakończony bez błędów.

[Raport jakości](DEV-03R-jakosc.md) i [rozliczenie 11 braków oraz 21 spraw](DEV-03R-materialy.csv). Brak nowego materiału, brak nowych weryfikacji technicznych, brak zatwierdzonych reguł. Identyfikatory, słowniki, autoApply=false i blokady badawcze zachowane. Brak działań DEV-04, zmian konfiguracji, merge, pilotażu i wdrożenia.

## Build i pakiet

Dwa niezależne katalogi git archive, obie pary zgodne bajtowo. DEV-03R ma 33 pliki, 3 591 515 B, SHA-256 9da237942bb3627a5909432e4eb885d37623885abf3bc6d4b5b3e15c889188b8. RB1 ma 17 plików, 3 354 811 B, SHA-256 d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e. Instrukcje w README.md i rollback/README.md. Logi w evidence/dev03r. Skan sygnatur sekretów ma ograniczoną czułość.
