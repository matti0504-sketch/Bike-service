# DEV-04E-R2.1 • raport techniczny • WIP

**R2-10-R zaliczone w zakresie lokalnym.** Rekomendacja do niezależnego odbioru ADR-003. Historyczne R2-10 nadal BLOCKED. Testów rzeczywistej dostawy i usług nie wykonywano. Zgodność konfiguracji flagi pozostaje zablokowana.

## Wejście i zmiany

Gałąź feature/dev-04-push-notifications. HEAD, FETCH_HEAD i zdalny ref na wejściu 3865f6d48ac8169446acd109c5bf1d5d78302833, czyste drzewo, manifest wejściowy zgodny. SHA-256 ZIP wejściowego 67116dd4c1a6f3da9877a815e845296e0ef57e011a29f901741ac86f2ac77a32. Zgodność gałęzi chronionych kontrolowana względem zapisanych refów R2. Kod testowany c9495b0504bb42a34b0f05d8c049b886110e6b62. Końcowy commit uzupełnia dokumentację, manifesty i dowody. SHA w CHECKPOINT.txt.

Odebrane set, rotate, walidacja ACK, CAS w D1 i ochrona Cron pozostały. Nie zmieniono dev04er2/worker.mjs, migracji, ADR-001/002, RB1, Hybrid Premium, D1/D2 ani autoApply=false. W adapterze dodano trwały znacznik powiązania i zapis już sprawdzonego skrótu. W kolejce SW brakowało warunku przejścia i blokady wybudzeń. Nowy koordynator laboratoryjny dev04er21/transition.mjs wykorzystuje istniejący ordered. Domyślny build pozostaje offline. Nie ma możliwości instalacji transportu wiadomością strony. Przy powiązaniu R2 i braku procedury laboratoryjnej SW zatrzymuje przejście. Bez powiązania R2 pozostaje istniejący tryb ADR-002.

[ADR-003 i retencja](ADR-003.md) · [Macierz](DEV-04E-R2.1-macierz.csv) · [Lista zmian](CHANGES.DEV04ER21.txt) · [Instrukcja niezależnej próby](dev04er21/README.md) · [Plan usług i Androida](DEV-04E-plan-E3-E5.md)

## Wyniki i ograniczenia

Dowody w evidence/dev04er21. Polecenia i rozdzielenie środowisk w dev04er21/run.sh. Pięć nowych grup, łącznie z testem nadrzędnym 6/6. Pierwsza próba uruchomienia nowego sterownika zgłosiła brak duplex przy przekazaniu strumienia Request. Zmieniono przekazanie syntetycznej treści na tekst i ponowiono cały zestaw. Nie zmieniano API. Node 24.22.3 i Miniflare 4.20260730.0 z workerd 1.20260730.1 zainstalowano przez npm ci --offline z blokadą wersji. Preflight bez flagi 3/3, z fetch_redirect_error 2 PASS i 1 FAIL przy starcie runtime (ERR_RUNTIME_FAILURE), więc równoważność BLOCKED. Sprawdzenie z błędną flagą nie uruchomiło D1. Nie rozszerzać wyników na usługę.

- Oryginalny test R2 8/8. R09 w lokalnym workerd na oryginale zachowuje A (204), po poprawce B (409 dla opóźnionego A). Dodatkowo 12/12 handoff, w tym test potwierdzający historyczną usterkę.
- Utrata ACK, brak sieci, konflikt, błędna epoka, rewizja, wynik lub skrót zatrzymują działanie. Sprawdzono późniejszy zapis przed kontrolą state i replay. Symulowano restart po pięciu zapisach anulowania i czterech powrotu. Odrzucono m.in. obcy profil, niezgodną generację, brak zgody, nieaktualny termin i wyczerpanie licznika. Żądania legacy z enrollment i bez niego nie zmieniają przejętego rekordu.
- Chromium 156.0.8078.79, rzeczywiste SW, IndexedDB i niezmieniony 138.0-RB1. RB01–20 PASS, w tym dwa powroty, restart, M08, pełny model, zachowane oryginały, koszty, projekcje i kotwice. Syntetyczny odbiorca potwierdził zachowanie parametrów parowania. Dwie karty, wybudzenie przez CDP i restart przy niepotwierdzonym anulowaniu nie wznowiły planowania. P07-R PASS lokalnie. P07 historyczny FAIL z odstępstwem. P08 potwierdza możliwość drugiego wyświetlenia po awarii. P11 ANY/ALL +60/+120 s i null, catalogue-network-v1 oraz offline 320/390 px przeszły. Poza tym nie powtarzano pełnego audytu aplikacji.
- W Chromium zachowano rzeczywisty recovery hold po powrocie. Dodatnią ścieżkę jawnego rotate przetestowano oddzielnie z syntetycznym kontekstem hold=false i lokalnym workerd/D1. To dwa uzupełniające się testy. Nie połączono aktywnego klienta z usługą. Przed ewentualnym dopuszczeniem potrzebny zweryfikowany odczyt kontekstu podczas całej operacji, jedna kolejka pisarza oraz odcięcie równoległych źródeł zapisów. Brak gwarancji odwołania sygnału w drodze i wspólnej transakcji D1 z IDB.
- Po symulowanym roku, null i odpowiedziach 404/410 chronione granice pozostały. Po zapełnieniu 50 miejsc próba 51 zakończyła się 409, cała tabela bez zmian. Nie wdrażano nowych zasad usuwania danych. Do decyzji pozostają koszty zajętych miejsc, cofanie poświadczeń i minimalna retencja.

## Wydanie

Dwie niezależne kompilacje z git archive dały identyczne bajty dla obu par. Aplikacja 33 pliki, 3 602 289 B, SHA-256 1aedd0f856ca75f2595d2799251a57f468ea6ca17a1bd9d661efdbebff5418d5. RB1 17 plików, 3 354 811 B, SHA-256 d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e. Aktualne manifesty SHA256SUMS.DEV04ER21 i główny SHA256SUMS archiwum. Wcześniejsze dotyczą ich rewizji. Kontrola składni, zakresu i workflow w check.log. Skan wzorców wskazał tylko znany syntetyczny adres w tests/dev03r2.test.mjs, wiersz 8. Brak podstaw do deklaracji gotowości produkcyjnej.

DEV-04E.1 częściowo otwarte. Brak pełnego dowodu izolacji, niezależnej kopii D1, poprzedniego kodu i zgodności flagi. E.3–E.5 pozostają planem. Bez zmian infrastruktury, rzeczywistych dostaw, aktywacji W2, merge, deploy, pilotażu i DEV-05.
