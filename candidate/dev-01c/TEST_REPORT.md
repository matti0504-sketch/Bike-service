## DEV-04E.3B-LAB • WIP

Nowy lokalny harness LAB i walidacja offline PASS. Dowody lab3b/logs, lab3b/STOP-GO.csv. Brak prób zdalnych. RH NOT RUN.

## DEV-04E.3B-FINAL-PREP

Wykonawca lokalnie zaliczył PRE-02-F-R, A01–18, S01–03 i M1–3. Pierwotne PRE-02-F FAIL. Ograniczenia i nieudane próby w fp/Raport.md, fp/macierz.csv i evidence/fp. Android NOT RUN.

# DEV-04E.3B-PRE • WIP • STOP dla usług

PM-00 przyjął DEV-04E.3A jako ACCEPTED WITH LIMITATIONS – READ-ONLY INFRASTRUCTURE VERIFICATION. R2-10-R PASS lokalnie, R2-10 BLOCKED. Zestaw dowodów bez zmian aplikacji i bez nowego buildu. Do rozliczenia flaga, izolacja, kontrola tras i Cron, atomowość ścieżki zdalnej, zgoda na pojedynczy odbiornik i odbiór niezależny.

[Raport](pre3b/Raport.md) · [Dowody](pre3b/macierz.csv) · [Ryzyka i blokady](pre3b/STOP-GO.csv) · [Okno](pre3b/Wdrozenie.md) · [Powrót](pre3b/Powrot.md) · [Telefon](pre3b/Telefon.md)

# DEV-04E-R2.1 • WIP • ADR-003

PM-00 odebrał R2 lokalnie i zatwierdził ADR-003. R2-10 pozostaje BLOCKED. R2-10-R PASS w laboratorium, do niezależnego odbioru. Trwała blokada, anulowanie z kontrolą state, RB1 tylko lokalnie i jawna rotacja. Bez aktywacji transportu. Do wyjaśnienia flaga runtime, izolacja, kopia D1, poprzedni kod i retencja. Manifest SHA256SUMS.DEV04ER21.

[Raport](DEV-04E-R2.1-raport.md) · [Laboratorium](dev04er21/README.md) · [Plan do autoryzacji](DEV-04E-plan-E3-E5.md)

Poniżej historia wydań.

# DEV-04E-R2 • wznowienie • WIP

[Raport](DEV-04E-R2-wznowienie.md) · [20 kryteriów](DEV-04E-R2-wznowienie-macierz.csv) · [Migracja i powrót](dev04er2/RESTORE-R2.md)

Eksport potwierdzony. R09 naprawiony lokalnie w dev04er2/worker.mjs przez wersjonowanie zapisów i dzierżaw. 19 PASS lokalnie, R2-10 BLOCKED do decyzji PM-00 o lokalnym RB1 po przejęciu. Do zamknięcia również retencja, kopia D1 i izolacja usług. Build offline bez aktywacji W2. Manifest SHA256SUMS.DEV04ER2FIX. Poniżej zapis historyczny.

# DEV-04E-R2 • WIP / BLOCKED

[Raport i macierz](DEV-04E-R2-raport.md). Brak eksportu aktywnego Workera. R09 pozostaje otwarty. Sprawdzono tylko schemat wejściowy i niezmieniony kod klienta. Manifest SHA256SUMS.DEV04ER2. Poniżej wcześniejsze wydania.

# DEV-04E-R • WIP

Node 108/108, [macierz lokalna](DEV-04E-R-macierz.csv) R01–16. R09 ujawnia blokadę kolejności na serwerze. P07 FAIL i P08 zachowane. [Raport](DEV-04E-R-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04E.1–E.2 • WIP

Node 89/89, kontrakt 7/7, P07-R 20/20. Firestore emulator BLOCKED. [Macierz](DEV-04E-macierz.csv) [Raport](DEV-04E-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04 • WIP

[20 scenariuszy](DEV-04-macierz.csv) i [logi](evidence/dev04). 19 lokalnych PASS, 04 BLOCKED. Node 89/89, RB1 20/20. P07 FAIL i ograniczenie P08 pozostają. Wpisy poniżej są historyczne.

# DEV-03R2 • WIP

[Raport DEV-03R2](DEV-03R2-raport.md). Procedura w README.md, dowody w evidence/dev03r2 i DEV-03R2-macierz-testow.csv. Wcześniejsze wpisy poniżej.

# DEV-03R • WIP

[Zmiany, ograniczenia i wyniki DEV-03R](DEV-03R-raport.md). Korekty identyfikacji, rocznika i aktualności znacznika. Aktualne pliki BikeService-DEV-03R-WIP.zip oraz SHA256SUMS.DEV03R. Wcześniejsze wyniki poniżej.

# DEV-03 • WIP

[Macierz](DEV-03-macierz-testow.csv), dowody evidence/dev03, testowany kod 7b09e3740b454e17ff868bdbbfc648ecd288ee59. Instrukcja w README.md. W pierwszej próbie edycji FOX po ZEB kontrola zgodności przyszłego progu z dotychczasowym modelem zgłaszała revisionConflict podczas rysowania formularza. Przeniesiono ją do currentBinding pod blokadą zapisu. Ponowiono edycję i zapis w d1_browser oraz d1_storage. Wyniki starszych etapów poniżej.

# C-R.4B • wyniki końcowego przebiegu

Kod 1a65f279ae2b9f9c697d22895e7d2dda7fe15ef6. [Macierz](matrix.csv) zawiera środowiska, procedury, kryteria, obserwacje i dowody. [Weryfikacja](evidence/verify.log), [kompilacja](evidence/build.log), [bezpieczeństwo](evidence/security.log), [poprzedni przebieg](evidence/cr4a/). Dane syntetyczne na Linuxie.

- Node 73/73. Chromium z IndexedDB i localStorage, kontrola trwałości, awarii i ograniczeń w storage_browser.log. Zapis między dwoma magazynami wymaga odzyskiwania.
- ADR-001 22/22 w zakresie lokalnym. T01–19 i T22 w [adr001.log](evidence/adr001.log), T20 import 138.0 oraz T21 odzyskiwanie i M08 w [local_service_core.log](evidence/local_service_core.log). T10, T16 i T18 z symulacją logowania lub chmury.
- ADR-002 [RB01–20](ADR-002.md) w [adr002.log](evidence/adr002.log). P07-R PASS. Test P07 w [worker4.log](evidence/worker4.log) uruchamia obie wersje workera i potwierdza historyczny FAIL. Kod zakończenia skryptu potwierdza odtworzenie obserwacji.
- Garaż, harmonogram, W2, ANY/ALL i zmiana cyklu w channels4.log, notice_bridge.log i notice_calendar.log. Odbiorca czasu oraz wyświetlenia powiadomień symulowane. P08 przy czterech wywołaniach z powtarzaną awarią odnotowuje dwie próby dla jednego zdarzenia. P11 +60 s ANY, +120 s ALL i anulowanie. Brak rzeczywistej dostawy PUSH.
- Pierwsze próby ADR-002 ujawniły timeout przy przełączeniu katalogu serwera testowego oraz sześć prób GET poza loopback. Wybór katalogu przy każdym żądaniu oraz usunięcie linków do zewnętrznych fontów z obu buildów pozwoliły zaliczyć kontrolę. Nie zarejestrowano wysyłki danych użytkownika. Log przebiegu końcowego obejmuje kontrolę RB18.
- Próba 503 wpisów na współdzielonym CPU w [cr_integration.log](evidence/cr_integration.log). Czasy odnoszą się wyłącznie do tej maszyny. Zrzuty [screens](screens/) pochodzą z przebiegu Chromium.

## Archiwum C-R.4A i wcześniejszych etapów

# C-R.4A • FAIL

[Podsumowanie i kryteria](CR4.md) · [Macierz](matrix.csv) · [Logi sprzed napraw](evidence/cr4/)

Rewizja public c8d0463b6254ebcb23a2e2563c0c4dd2a18c1c13. Node 73/73. 9 PASS, 1 FAIL i 2 BLOCKED w P01–P12. Próby strony, workera i ich połączenia zapisano w evidence/channels4.log, worker4.log, notice_bridge.log i notice_calendar.log. Szczegóły P07 i P08 w raporcie.

ADR-001 powtórzono według tabeli poniżej. T01–T19 i T22 w [adr001.log](evidence/adr001.log), T20 i T21 w [local_service_core.log](evidence/local_service_core.log). 22/22 PASS lokalnie. T10, T11, T16 i T18 z symulacją. M06 i M08 PASS. Testy profili nie używają Firebase. Scenariusze wymagające Androida, instalacji, rzeczywistej dostawy i emulatora nadal zablokowane.

## Archiwum C-R.4 i wcześniejszych etapów

# C-R.4 • FAIL

[Raport i wyniki według kryteriów](CR4.md) · [Macierz](matrix.csv) · [Oględziny](evidence/visual.md)

Ponowienie ADR na d59e852f3e8684fa16f844b0193f8e87d080859f.
Wszystkie 22 wiersze z tabeli poniżej powtórzono lokalnie z wynikiem PASS.
T01–T19 i T22 w [adr001.log](evidence/adr001.log), T20 i T21 w [local_service_core.log](evidence/local_service_core.log) przez transfer i conflict.
T10, T11, T16 i T18 korzystają z symulacji. Rzeczywiste uwierzytelnienie i wysyłka niepotwierdzone.

## Kontrakt testów i wyniki wejściowe

# C-R.3B • Zestaw odbiorowy ADR-001

**22/22 PASS w badanym zakresie lokalnym, w tym 4 z symulacją kont lub chmury.**
Rzeczywiste uwierzytelnienie Firebase i synchronizacja Firestore NIEWYKONANE.
Chromium 156.0.8078.79, Python 3.12.14, Node 24.22.3, Playwright, Linux.
Tylko dane syntetyczne. Aplikacja działała w odizolowanych kontekstach offline.
Użyto faktycznych plików pobranych z Chromium, IndexedDB i localStorage.
Nowe urządzenie reprezentuje pusty kontekst przeglądarki bez rejestru źródła.

Kod aplikacji `ee4539fd52943991c7e7b84afbe43efa9f3d0eeb`.
[Zestaw testowy](tests/adr001.py) po doprecyzowaniu T22
`ce90d9d5fc7762bfad868229fcf450f3e2c144ac`.
W T22 początkowy pomiar obejmował ukryty przycisk anulowania awarii.
Poprawiono selekcję widocznych kontrolek i dodano pomiar ośmiu komunikatów.
Ponowiono T22. Kod aplikacji pozostawał taki sam.

## Macierz odbiorowa ADR-001

| ID | Wynik | Funkcja i dowód |
|---|---|---|
| T01 | PASS | source, export. Python hashlib potwierdził SHA-256 pobranych bajtów. Dwa różne UUID v4. Schowek i pobrany TXT zgodne, potwierdzenie poza JSON. |
| T02 | PASS | recovery. Pusty profil bez W1, W2 i rejestru źródła. Import zakończony odczytem po przeładowaniu. |
| T03 | PASS | recovery. Gość z niezależnym potwierdzeniem, nazwa garażu i zgoda w dialogu. |
| T04 | PASS | recovery. Import bez wklejania potwierdzenia w dotychczasowym profilu. Odtworzono wcześniejszy model. |
| T05 | PASS | recovery. Dodatkowa spacja na końcu pliku powoduje odrzucenie mimo zgodnej treści JSON. |
| T06 | PASS | recovery. Zmienione ustawienie i przeliczona wewnętrzna suma zostały odrzucone. Osobno sprawdzono odrzucenie osadzonego potwierdzenia. |
| T07 | PASS | recovery. Brak rejestru, brak lub puste potwierdzenie. Bez zapisu W2. |
| T08 | PASS | recovery. Obcy poprawnie sformatowany UUID przy prawidłowym skrócie odrzucony. |
| T09 | PASS | recovery. Nieznana wersja w potwierdzeniu i osobno w pliku z pasującym skrótem odrzucone. |
| T10 | PASS, symulacja | auth. Profil B nie odtwarza kopii A. Niezgodny identyfikator podmiotu sesji również odrzucony. |
| T11 | PASS, symulacja | auth. Gość nie odtwarza kopii konta A z atrapy SDK. |
| T12 | PASS | recovery. Anulowanie pozostawiło pusty garaż i brak aktywnego W2. |
| T13 | PASS | faults. Przerwano transakcje zamiaru i zatwierdzenia head. Wymuszono brak miejsca przy zapisie preferencji i garażu. |
| T14 | PASS | faults. Po przeładowaniu sprawdzono brak zmian po pierwszym abort, wznowienie po częściowym zapisie, cofnięcie po sukcesie oraz wycofanie wciąż przerwanego importu. |
| T15 | PASS | recovery. Dwukrotny import dał identyczne rekordy, liczbę rewizji, model i W1. |
| T16 | PASS, symulacja | auth. Zmiana A → B podczas podsumowania i powrót do A bez nieuprawnionego zapisu. |
| T17 | PASS | recovery. Zmieniono nazwę roweru w celu podczas dialogu. Stara zgoda odrzucona, nowa nazwa zachowana. |
| T18 | PASS, symulacja | auth. Po imporcie A zasymulowano nowszą bazę synchronizacji, ponowne włączenie sync i zdarzenie online. Zero wywołań atrapy transportu. Lokalny garaż bez zmian. |
| T19 | PASS | recovery. Porównanie całego modelu i rekordów z wymianą opony, kosztami, walutami, oryginałami, rewizją serwisu, zdjęciem, kotwicami i projekcjami. Osobne odrzucenie niespójnej rewizji i projekcji. |
| T20 | PASS | transfer w tests/local_service_core.py. W1 z ostrzeżeniem otwarto w niezmienionym 138.0, następnie import W1 przy zbieżnym ID i odzysk archiwum. |
| T21 | PASS | transfer, conflict. M06 lokalnie, pięć błędnych wariantów. M08 z 138.0, przerwanie, ponowne potwierdzenie, dalsza jazda do 1040 km, kontrola starych odczytów i kosztu. |
| T22 | PASS | layout. 40 kluczy edytora po siedem wersji. 49 kombinacji języka i szerokości. Panel, modal, widoczne kontrolki od 44 px i osiem komunikatów. |

W T10, T11, T16 i T18 test lokalnie podstawił sesję i transport w pamięci
przeglądarki. Aplikacja nie zawiera ścieżki logowania testowego.
T18 bada blokadę przed wywołaniem transportu. Nie pobiera danych z serwera.
Próby błędów w T13–T14 wykonano przez wstrzyknięcie wyjątków i abort w
rzeczywistym magazynie przeglądarki. Restart oznacza przeładowanie strony.
Nie badano utraty zasilania ani fizycznego Androida.

## Powtórzenie

W katalogu candidate/dev-01c uruchom `sh check.sh ADR-001`. Podczas prac
wykonano składowe tego polecenia. Po rozpakowaniu buildu do CR_BUILD
wywołano `python3 tests/adr001.py` z argumentami recovery, auth, faults,
layout, transfer oraz conflict. Weryfikacja obejmuje oddzielne konteksty.
Pliki testowe i potwierdzenia pozostają poza repozytorium.

Dwa osobne wywołania build_local_139_1.py i cmp potwierdziły identyczność
ZIP (3 517 338 B). SHA-256
`3bbf505d1a5aae90a504c950eec97366e3b915c5ae9b2fd185f71160a37db588`.
Sprawdzono składnię modułów JS, skryptów osadzonych, testów Python i check.sh.
[Manifest integralności](SHA256SUMS.CR3B) dotyczy kandydata.
