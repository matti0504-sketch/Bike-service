# BikeService • DEV-04E-R2 • WIP / BLOCKED

**R09 pozostaje otwarty.** Do odbioru przekazuję wyłącznie dowody wejścia, kontrolę struktury D1, regresję niezmienionego klienta i projekty procedur. Nie powstała poprawka aktywnego Workera ani migracja zmieniająca schemat. Nie rekomenduję zamknięcia R2.

## Warunek PM-00

Punkt 2 instrukcji wyklucza implementowanie zmian zależnych od rzeczywistego kontraktu bez Cloudflare-Worker-active.txt. Do sesji trafiła instrukcja bez eksportu. Nie znaleziono pliku również w dostępnych materiałach repozytorium i archiwach projektu. Wymagany jest **oryginalny plik 6399 B** dla 2207febe-1d80-44d7-8c37-98d0cbdd324a oraz potwierdzony SHA-256 oryginalnych bajtów. W instrukcji ciąg ma 61 zamiast 64 znaków szesnastkowych. Nie uzupełniano go. Nie przesyłać sekretów, subskrypcji ani bazy. Narzędzie dev04er2/verify_export.py przyjmuje --file i --sha256. Przy niezgodności pokazuje skróty diagnostyczne UTF-8 z LF i CRLF, bez przepisywania źródła i bez automatycznej akceptacji. Wynik wejścia w gate.log.

## DEV-04E.1 • częściowo otwarty

Źródłem informacji o usługach jest odczyt nadzoru, bez nowego kontaktu ze zdalną infrastrukturą. Aktywny bikeservice-push-test według instrukcji obsługuje 100% ruchu. Poprzednia wersja f87a3ae7-8a29-4bc4-ba96-7f0daafa507c nie ma udostępnionego kodu. Binding NOTICE_DB wskazuje bikeservice-test-reminders. Cron co pięć minut, compatibility date 2026-03-01. Pełny APP_ORIGIN, wersja SDK, historia migracji, izolacja usług oraz niezależna kopia D1 wymagają potwierdzenia. Odczyty dla bikeservice-test i odrębnego bikeservice-a9794 nie dowodzą izolacji. Punkt Time Travel może wygasnąć. Nie pobierano wartości sekretów ani rzeczywistych rekordów.

**Porównanie możliwe bez eksportu.** Podany przez nadzór UPDATE oraz odzyskany recovery/dev-01b/historical/137.0/push-scheduler/worker.mjs warunkują zapis według id i token_hash bez rewizji. Odczytane DDL i schema.sql 137.0 są strukturalnie zgodne dla device. Historyczny DDL dodatkowo zawiera IF NOT EXISTS. Na podstawie fragmentu SQL nie można potwierdzić równoważności CORS, parowania, walidacji, odpowiedzi, Cron, retry, cleanup ani ścieżki dostawy. Pełny diff pozostaje zablokowany.

## Wyniki

- Wejście d01e59caf39e1ecac9f0849464edaee472377b7e zgodne z HEAD, FETCH_HEAD i ls-remote, czysty worktree. 379 wpisów SHA256SUMS.DEV04ER, CRC i 415 pozycji manifestu wejściowego ZIP zgodne. Wejściowy ZIP ma SHA-256 9378aab9915f641ead1dc0a1b3ab09c3e01e369ff70175ccda5449da21a35fe9.
- Aplikacja a186d4ff2a41505330e3dc5d48eb4790a6b8d225 bez zmian. Rewizja nowych narzędzi 8af2b6654626bd72812d9337e9c0e8e94783d432. Regresja uruchomiona na wejściowym kodzie, potwierdzono brak zmian kodu aplikacji, RB1 i poprzednich testów. Końcowy SHA dokumentacyjny w CHECKPOINT.txt.
- [Macierz R2-01–20](DEV-04E-R2-macierz.csv) zawiera 5 lokalnych PASS i 15 BLOCKED. Wszystkie próby zdalne i fizyczne BLOCKED. [Dowody](evidence/dev04er2) i [lista plików](CHANGES.DEV04ER2.txt).
- **R09** odtworzono ponownie wyłącznie na historycznym 137.0. Po potwierdzeniu B = 2054070000000 opóźnione A zapisało 2053983600000. Nazwa after.log pochodzi z poprzedniego skryptu DEV-04E-R. Nie jest to dowód po naprawie R2. Brakuje obu prób na aktywnym źródle. Lokalny test kontrprzykładu jest zielony, gdy wykrywa wadę.
- Node 89 + 7 + 12 = 108/108, w tym powyższy kontrprzykład. Trzy dodatkowe kontrole wejściowe w preflight.mjs zaliczone bez flagi HTTP. Dwa testy SQLite uruchomione też oddzielnie nie są liczone drugi raz. Miniflare 4.20260730.0 potwierdził sześć kolumn, cztery indeksy, wycofanie nieudanego batch i przeniesienie syntetycznej kopii między osobnymi lokalnymi instancjami D1. Bez zmian _cf_KV. Nie badano docelowej migracji ani jej ponowienia.
- Pierwsze uruchomienie emulatora wymagało zgody środowiska na loopback. Próba z fetch_redirect_error zakończyła się błędem nieznanej flagi (d1-flag.log). Ograniczony test schematu bez tej flagi przeszedł (d1.log). Nie potwierdza zgodności uruchomieniowej aktywnego Workera.
- Chromium 156.0.8078.79, rzeczywiste SW i IndexedDB, transport syntetyczny. R2-13 restart i starsza karta, kalendarz Warszawa 23/24/25 h, miesiące i lata przestępne, h/km, ANY/ALL, ustawienia własne, wiele rowerów, D1/D2, M05–08, ADR-001, catalogue-network-v1 oraz 320/390 px przeszły w zakresie lokalnym. P07-R RB01–20 PASS. P07 historyczny FAIL z odstępstwem. P08 nadal możliwa powtórka. RB1 zachowano, serwerowy powrót po przejęciu wymaga decyzji PM-00.
- Dwie niezależne kompilacje z git archive zgodne bajtowo z wejściem. Aplikacja 33 pliki, 3 601 840 B, SHA-256 4e421736b9a35692ba67a09cedf52f620ba50a5dd94f1350a8c237be1ea51d58. RB1 17 plików, 3 354 811 B, SHA-256 d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e. Skan wzorców wykazał wyłącznie znany syntetyczny adres .invalid w tests/dev03r2.test.mjs. Kontrole składni, zakresu i workflow w check.log.

## Reprodukcja lokalna

Z candidate/dev-01c rozpakowanego pakietu, Node 24.22.3, Python 3.12.14, Chromium, Playwright i websockets. Emulator uruchamia się wyłącznie na 127.0.0.1 bez trwałej bazy. Zależność Miniflare powinna być zainstalowana w osobnym katalogu testowym.

```bash
d=$(mktemp -d)
python3 build_local_139_1.py "$d/app.zip"
python3 rollback/build.py "$d/rb.zip"
python3 -m zipfile -e "$d/app.zip" "$d/app"
python3 -m zipfile -e "$d/rb.zip" "$d/rb"
CR_BUILD="$d/app" RB_BUILD="$d/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip" OUT="$d/results" bash dev04e/regression.sh
node dev04er2/preflight.mjs
src="$PWD/dev04er2/preflight.mjs"
(cd "$d" && npm install --ignore-scripts --no-audit --no-fund miniflare@4.20260730.0 && node "$src" --d1)
```

Dodatkowy argument --source-flag odtwarza próbę z flagą nadzoru. [Projekt kontraktu](dev04er2/CONTRACT-DRAFT.md) i [warunki migracji oraz przywracania](dev04er2/RESTORE.md) podlegają ponownej ocenie po otrzymaniu źródła. Nie są upoważnieniem do działania na usługach. Bez aktywacji W2, migracji zdalnej, rzeczywistych wysyłek, merge, deploy, pilotażu i DEV-05.
