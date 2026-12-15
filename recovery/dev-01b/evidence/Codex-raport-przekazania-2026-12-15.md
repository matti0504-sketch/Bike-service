# Raport przekazania BikeService do E-Enduro Service – Development (źródło przekazane przez właściciela)

**Pochodzenie:** raport z wcześniejszej sesji Codex wklejony przez właściciela do DEV-01B. Poniżej uporządkowana redakcyjnie treść źródła, nie nowa weryfikacja. Dane z testów fizycznego telefonu/środowiska testowego pochodzą z potwierdzeń użytkownika. Ostatni potwierdzony lokalny stan: BikeService 139.1 C, `9f356da411f276f807fd8e4efdac568d6161ccba`, `feature/bikeservice-139.1-service-core`; przed awarią czysty katalog roboczy. Następna próba `/workspace` zatrzymała się przed wykonaniem poleceń (`Selected environment is unavailable`), publikacja na GitHub i dostępność po awarii niepotwierdzone.

## Historia wersji, stan i referencje z raportu
| Wersja | Zmiany | Gałąź / SHA według raportu |
|---|---|---|
| 132.0–133.0 | HTML 132 do porównania; centralne i18n, 7 języków, po 793 wpisy; użytkownik wgrał 133 na GitHub i potwierdził Android | `feature/central-i18n` → `c19ad86`; historyczny `origin/main` → `6756895` |
| 134.0–134.1 | PLN/EUR/USD/GBP/CZK/CHF, niezależne język/waluta/jednostki, formaty regionalne, zachowanie waluty kosztu; wspólne skróty h, min, d, km, mi, km/h, mph, bar, psi | `feature/bikeservice-134-international` → `1f7680e` (dokumentacja kryteriów audytu znaków) |
| 134.2 | audyt licencji/praw autorskich, checklisty zamiast wybranych instrukcji rozbiórki, oficjalne linki, niezależność i pierwszeństwo dokumentacji producentów w 7 językach | brak oddzielnego SHA |
| 135.0–135.1 | Google/Firebase Auth, trwała sesja, panel, wylogowanie, gość, architektura synchronizacji, Free/Pro, płatności, przyszłe integracje; fizyczny Android 135.1 potwierdzony | `feature/bikeservice-135-accounts` → `d15f7d0`; `feature/bikeservice-1351-firebase` → `7bea485` |
| 136.0–136.1 | dobrowolny W1, osobne dane gościa/konta, kopia przed synchronizacją, offline, konflikty, usunięcia, odzyskiwanie, zabezpieczenia i przerwane logowanie; zatwierdzono po testach `bikeservice-test` | `feature/bikeservice-136-sync` → `54d2b8b`, reguły `99db08f`; `feature/bikeservice-1361-sync-security` → `1076115` |
| 137.0 | PWA Web Push, wyprzedzenie, deduplikacja, właściwy rower/element; potwierdzony na Androidzie Worker/D1/rejestracja i Push przy zamknięciu; test kalendarza oddzielny problem | `feature/bikeservice-137-background-reminders` → `835ab67` |
| 138.0 | Hybrid Premium w całej aplikacji, logo/ikony/favicon, cztery statusy, zdjęcia rowerów, czytelność dystansu/czasu/kosztów w historii | `feature/bikeservice-138-visual-ux`, baza `b08ad06`, końcowy `417b3d9` (baza Service Core) |
| 139.0 | audyt katalogu, interwałów, poradników i silnika; zatwierdzono Service Intelligence, projekt techniczny, macierz 87 testów, 9 kryteriów | `417b3d9` |
| 139.1 A–C | A: h/km/d/m, ANY/ALL, strefy, brak danych. B: Garaż/Harmonogram, klasy źródeł, zakres poradników. C: trwały W2, historia odczytów, identyfikatory egzemplarzy, migracja, kopie/odzyskiwanie | `feature/bikeservice-139.1-service-core` → A `4f3ae77`, B `a2d92c8`, C pełny SHA powyżej. A/B zaakceptowane, C czeka na zatwierdzenie. |

PR #1: wielojęzyczność i 133.0; `c19ad86` opisano jako synchronizację roboczego PR z przetestowaną 133.0 na main; scalenie niepotwierdzone w źródle. Dla 139.1 potwierdzono tylko lokalne commity, brak potwierdzenia publikacji/PR.

## Pełny wykaz 11 ścieżek zmienionych w C (według źródła)
1. `index.html`
2. `build_local_139_1.py`
3. `service-core/history-projection.mjs`
4. `service-core/storage-local.mjs`
5. `service-core/legacy-138.mjs`
6. `service-core/local.mjs`
7. `tests/service_history.mjs`
8. `tests/local_history_browser.py`
9. `tests/browser_i18n.py`
10. `tests/local_service_core.py`
11. `service-core/ETAP-C.md`

Wcześniejszy kod: `service-core/units-calendar.mjs`, `evaluate.mjs`, `models.mjs`, `evidence.mjs`, `tests/service_core_engine.mjs`, `tests/service_core_browser.py`, `firestore.rules`, manifest/ikony PWA, `reminder-plan.js`, `service-notices.js`, `service-notice-worker.js`.

## Historyczne wyniki (nie powtórzone w DEV-01B)
| Zakres | Wynik z raportu |
|---|---|
| 134.2 | 359 wariantów poradników × 7 języków, Pixel 7 |
| 136.1 Firestore | 7/7 w rzeczywistym emulatorze Google Cloud Shell, demo-bikeservice, reguły `99db08f` |
| 136.1 rzeczywiste | Google Auth, zapis/odzyskanie chmury, dwukierunkowa synchronizacja, izolacja dwóch kont, offline, migracja gościa, scalanie przejazdów Chrome/Firefox, synchronizacja usunięć — potwierdzone przez właściciela |
| 137.0–138.0 | 9 zestawów przeglądarkowych, 3 testy planowania i nadawcy; Android Web Push przy zamknięciu, HTTP 201, przekierowanie; Pixel 7 i szerokości 320–430 px |
| 139.1 B | 9/9 regresji browser, 28/28 silnik/przypomnienia, 49 kombinacji szerokości/języka, 888 wpisów na język |
| 139.1 C | 36/36 Node, 49 kombinacji szerokości/języka w obu edytorach, po 12 porównań strona/SW w dwóch Chromium; import W1 do niezmienionej 138, cykl eksport/import 139.1, odrzucenie uszkodzonej kopii, wznowienie po awarii bez podwójnego kosztu; 920 wpisów na język |
| Ostatnia regresja C | wcześniejsza 9/9, ostatnia 8 zaliczonych, końcowy `browser_i18n.py` nieodczytany; Firestore emulator zatrzymany przy pobieraniu JAR |
| Macierz C | 87 = 48 zaliczonych + 15 częściowych + 24 odłożone; m.in. pełny konflikt dwóch kart różnych wersji i rzeczywista relacja covers pozostają częściowe |

## W1/W2, PUSH, komercjalizacja i otwarte sprawy (źródło)
- C: ZIP do lokalnych testów **31 plików**, manifest SHA-256, 6 zrzutów, raport HTML, macierz 87 XLSX; zweryfikowane przed awarią, dostępność po awarii niepotwierdzona. ZIP zawiera zbudowaną aplikację, nie kopię `.git`. Brak odrębnej kopii historii Git.
- W2 działało lokalnie (warunki, tryb, strefa, odczyty). Kopia W1 pomija rozszerzenia i lokalne serwisy bez odczytu godzin i ich koszty. Pełna kopia 139.1 obejmuje W1 i W2. Aktywny Web Push korzysta z W1 — status może się różnić od W2 w aplikacji.
- Problem kalendarzowego Push 137.0: pierwszy zamknięty test zawiódł mimo Cron co 5 min. Przed otwarciem aplikacji `due` i `next_try` w D1 były NULL. Po otwarciu powiadomienie się pojawiło i zapisano przyszły termin. Po wykonaniu serwisu i zamknięciu termin pozostał. Przyczyna nieustalona; wynik następnego testu (północ 16.12.2026) nieodnotowany. Właściciel dodał `fetch_redirect_error` do `wrangler.toml`, diagnostykę w `worker.mjs`, usunął tymczasowe powiadomienie diagnostyczne ze SW. Obecność tych zmian w lokalnym repo niepotwierdzona; awaria zablokowała utrwalenie kodu.
- Komercjalizacja: Inter i JetBrains Mono SIL OFL 1.1 potwierdzone w źródle; logo/grafiki/ikony/starsze materiały oraz nazwa BikeService pozostają do weryfikacji. Katalog zatwierdzonych dowodów 139.1 pusty, brak zweryfikowanej relacji covers dla konkretnego wariantu.
- D i E wymagają odrębnej akceptacji. C oczekuje zatwierdzenia, końcowej regresji i emulatora. Produkcyjnego wdrożenia 139.1 nie wykonywano.
