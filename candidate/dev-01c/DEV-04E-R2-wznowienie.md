# DEV-04E-R2 • przekazanie po wznowieniu • WIP

**R09 naprawiony lokalnie dla wersjonowanych zapisów.** Rekomenduję niezależny odbiór wariantu B w laboratorium. Nie rekomenduję uruchomienia transportu ani zamknięcia zgodności z RB1. Niezmieniony klient bez wersji przed przejęciem nadal podlega kolejności dotarcia żądań. Nie wykonano migracji usług ani wysyłek.

Wejście 592031423a89206060b1b7b99b081bc7bc5f8c05, czysty worktree, HEAD, FETCH_HEAD i ref GitHub zgodne. 412 wpisów bazowego SHA256SUMS.DEV04ER2 zgodnych na wejściu. [Poprzednie dowody](DEV-04E-R2-raport.md) pozostają historyczne. Rewizja Workera, adaptera i testów d6d5a962abcce23b313f4cc0b3254c6e42d49804. Końcowy identyfikator w CHECKPOINT.txt obejmuje również dokumentację, manifest, wyniki i dodatkowy skrypt dowodowy workerd.mjs. [Zmiany względem wejścia](CHANGES.DEV04ER2FIX.txt).

## DEV-04E.1 • porównanie i granice odczytu

Potwierdzono oryginalne 6399 B oraz SHA-256 4a3cf656d1ffd44d602ddc82b89a6655ed7ff8a4ec309c09004a6536e6806587 z instrukcji wznowienia. Plik dev04er2/active.mjs zawiera identyczne bajty Cloudflare-Worker-active.txt. Wersja 2207febe-1d80-44d7-8c37-98d0cbdd324a i 100% ruchu według właściciela. Nie sprawdzano ruchu zdalnego.

Porównanie z recovery/dev-01b/historical/137.0/push-scheduler/worker.mjs wykazało następujący wspólny kontrakt.

- Dokładny Origin i /schedule, poza nimi 404. OPTIONS 204, PUT, pozostałe metody 405. CORS Authorization i Content-Type, Vary Origin, no-store. Bearer 72 znaki, id 36, zbiór znaków 0–9, a–f i łącznik. 401 przy złej składni autoryzacji. JSON do 2048 B, 413 powyżej, błędy treści 400. Endpoint do 1024 znaków z listy FCM, Mozilla, Apple, ścieżka ponad jeden znak, bez danych logowania i fragmentu. Due null albo bezpieczna liczba całkowita ms od teraz minus 60 s.
- SHA-256 tokenu i id wystarczały do UPDATE bez kontroli kolejności. Brak dopasowania wymaga enrollment, przy błędzie 403. INSERT OR IGNORE z limitem 50, unikalny endpoint, powodzenie 204, konflikt 409. Brak niezależnej kontroli UID po stronie urządzeniowego API.
- Co wywołanie usuwanie nieaktywnych bez due po 90 dniach, do 10 terminów według next_try, rezerwacja na 15 minut po id/due/next_try. VAPID ES256 na godzinę. Pusty POST z TTL 3600, normalnym priorytetem, tematem bikeservice-service, zakazem przekierowań i timeoutem 6 s. 2xx czyści termin, 404/410 usuwa urządzenie, pozostałe wyniki pozwalają na późniejszą próbę. Powrót identycznego due i next_try mógł mylić stare i nowe operacje.
- W eksporcie występują pomocnicze nazwy bundlera, inna reprezentacja bajtu 04, odnośnik mapy i logowanie statusów oraz wyjątków. W lokalnej poprawce nie drukujemy wyjątków z transportu. Nie stwierdzono innej reguły kolejności w kodzie aktywnym.

## Naprawa i wyniki

[Kontrakt](dev04er2/CONTRACT.md) oraz [procedura migracji i odtworzenia](dev04er2/RESTORE-R2.md). Plik worker.mjs bazuje na eksporcie. Warunkowy zapis w jednym wierszu sprawdza urządzenie, autoryzację, epokę oraz rewizję lub znacznik poprzednika. Odczyt po zerowej liczbie zmian służy wyłącznie rozpoznaniu powtórki albo odmowy. Cron dodatkowo sprawdza tożsamość próby. Nie ma gwarancji odwołania już nadanego sygnału ani jednokrotnego alertu P08.

| Próba | Odpowiedź B | Opóźnione A | Ostatni termin |
|---|---:|---:|---|
| Oryginał, SQLite i workerd D1 | 204 | 204 | A, potwierdzona wada |
| Wariant B po przejęciu, Miniflare D1 i workerd | 200 | 409 | B |

[Dowód obu wersji](evidence/dev04er2fix/workerd.log), [testy kolejności i odtworzenia](evidence/dev04er2fix/ordered.log), [macierz 20 kryteriów](DEV-04E-R2-wznowienie-macierz.csv). Test opóźnia przekazanie żądania po lokalnym timeout, następnie sprawdza trwały stan bazy. W after.log pozostaje oczekiwany kontrprzykład dla 137.0. Nie zalicza on naprawy. W Cron podpis i wysyłka są atrapami. Próby D1 są lokalne, bez flagi fetch_redirect_error, której emulator nie rozpoznaje według wcześniejszego d1-flag.log.

Podczas próby Chromium asercja pierwszego przejęcia dwukrotnie nie przeszła. Dla identycznego terminu zapis W1 był już potwierdzony, więc SW pominął wysłanie. W teście kontrolnym zmieniony termin przeszedł. Adapter begin usuwa wyłącznie lokalny skrót potwierdzenia po decyzji o przejęciu. Próba z tym samym terminem przeszła po poprawce. Adapter pracuje wyłącznie w kolejce jednego SW na loopback z wcześniej sparowanym urządzeniem i jawnie przekazaną zgodą. Intencja SW i rezerwacja są oddzielnymi trwałymi zapisami. Najpierw jest intencja, potem numer z treścią, dopiero potem próba. Brak wiarygodnego stanu wymaga ponownego potwierdzenia. Chromium z syntetycznym ACK i API z D1 sprawdzano oddzielnie. Brak produkcyjnego połączenia tych warstw.

## Decyzje i ograniczenia

- R2-10 BLOCKED w zakresie pełnej współpracy. Starszy klient przed przejęciem zachowuje 204. Po przejęciu zapis bez wersji otrzymuje 409. Oddzielnie przetestowano lokalny rollback i powrót W2 oraz odmowę API i rotację. Potrzebna decyzja PM-00 o trybie wyłącznie lokalnym RB1 po potwierdzonym anulowaniu. Inaczej wymagana odrębna autoryzacja zmiany klienta. P07 pozostaje FAIL z odstępstwem. P07-R oceniono osobno.
- Chronione rekordy zajmują miejsca także po wygaśnięciu. PM-00 musi zatwierdzić retencję, limit 50 i procedurę przy utracie tokenu. Po utracie licznika nie zerować epoki. Nie ma cichego przeparowania ani reaktywacji. Dane, subskrypcje i klucze w usługach nie były dotykane.
- DEV-04E.1 częściowo otwarte. Brak kodu poprzedniej wersji f87a3ae7-8a29-4bc4-ba96-7f0daafa507c, pełnego APP_ORIGIN, potwierdzenia izolacji, wersji SDK, historii migracji i niezależnej kopii D1. Opisane przez właściciela NOTICE_DB i pięciominutowy Cron nie były zdalnie testowane. Wszystkie próby zdalne, rzeczywiste PUSH i urządzenia fizyczne BLOCKED. Bez zgody na E.3–E.5, DEV-05, merge, deploy lub pilotaż.

## Powtórzenie prób

Z katalogu candidate/dev-01c po rozpakowaniu. Node 24.22.3, Python, Chromium 156.0.8078.79, Playwright, websockets. MF wskazuje osobny katalog z zainstalowanym miniflare 4.20260730.0. Użyto lokalnej daty zgodności 2026-03-01. Wyłącznie dane syntetyczne. Zależności środowiska nie są częścią wydania.

```bash
d=$(mktemp -d)
export OUT="$d/results" CR_BUILD="$d/app" RB_BUILD="$d/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip"
python3 build_local_139_1.py "$d/app.zip"
python3 rollback/build.py "$d/rb.zip"
python3 -m zipfile -e "$d/app.zip" "$CR_BUILD"
python3 -m zipfile -e "$d/rb.zip" "$RB_BUILD"
export MF
bash dev04er2/run.sh
src="$PWD/evidence/dev04er2fix/workerd.mjs"
(cd "$MF" && node "$src")
bash dev04e/regression.sh
```

## Zestawienie regresji i integralności

19 PASS lokalnych i 1 BLOCKED wśród 20 kryteriów. Wszystkie 20 mają osobne ograniczenie dla środowiska zdalnego lub fizycznego. Szczegóły w evidence/dev04er2fix. Node 89 + 7 + 12 = 108/108, preflight 3/3, test.mjs 7 podtestów i nadrzędny test PASS. Próby D1 obejmują wymuszone błędy transakcji. Workerd wykonuje eksport i poprawkę bez ruchu wychodzącego. Chromium z rzeczywistym SW i IndexedDB potwierdził restart oraz odmowę starej karty. M05–08, ADR-001 z testami przerwania i siedmioma językami na siedmiu szerokościach, ADR-002 RB01–20 i P07-R lokalnie zaliczone. Auth i ochrona chmury były symulowane. D1, D2, kalendarz Warszawa 23/24/25 h, historia i kotwice, ustawienia własne, catalogue-network-v1 oraz offline 320/390 px przeszły w zakresie skryptów regresji. Brak zmian public/, autoApply=false, rollback/, głównego index.html i materiałów odzyskania.

Dwa odrębne katalogi git archive dały identyczne pary archiwów. Aplikacja 33 pliki, 3 601 840 B, SHA-256 4e421736b9a35692ba67a09cedf52f620ba50a5dd94f1350a8c237be1ea51d58. RB1 17 plików, 3 354 811 B, SHA-256 d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e. Poprawka laboratoryjna nie wchodzi do offline ZIP aplikacji. Bieżące sumy w SHA256SUMS.DEV04ER2FIX oraz głównym SHA256SUMS pakietu, starsze manifesty dotyczą wcześniejszych rewizji. Składnia i zakres sprawdzone. Brak śledzonych workflow i wykonywalnego pre-push. Skan wzorców kluczy, tokenów, adresów i danych dostępowych wskazał jedynie syntetyczne localhost z domeną external.invalid w tests/dev03r2.test.mjs wiersz 8. Skan nie dowodzi pełnej izolacji usług.
