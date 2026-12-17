# DEV-04 • WIP • lokalne powiadomienia BikeService

## Decyzja dla nadzoru

Przekazuję do niezależnego sprawdzenia lokalne poprawki. DEV-04A i DEV-04B pozostają otwarte. [Macierz](DEV-04-macierz.csv) zawiera 19 PASS w opisanym zakresie lokalnym i 04 BLOCKED. Wszystkie próby fizyczne i zdalne są BLOCKED. Nie wykonywano rzeczywistych wysyłek PUSH. Brak zgody na wdrożenie, pilotaż, merge i DEV-05.

## Punkt wejścia i różnice

Gałąź `feature/dev-04-push-notifications`, wejście `5af857affeac437dfe05cebf158a6aa6e0deaa40`. Względem b7ddd9fbe5c4db03bd5c4b290f9421fd4ce7734b doszedł wyłącznie DEV-04-supervision.md. Porównanie public, tests, rollback i build_local_139_1.py z c496e7f2fdcda7d5c7d4d5ee82930dbf29d67f34 bez różnic. Sprawdzono wejściowy SHA256SUMS.DEV03R2 oraz fizyczny ZIP DEV-03R2 (13 252 189 B, 316 plików, SHA-256 `70f5109bbb66839eea66af5eefade27e2cd751560189dd2a923117ca50db1fdb`). CRC, manifest i bajty źródeł zgodne. Wejściowy offline.py na 320/390 px bez błędów. Dowody w evidence/dev04/input.log, baseline.log, check.log.

Rewizja aplikacji `8958ec286a9956855d6b971df2e4a8bbc4e50c98`. Rewizja `901525db936f517d29986108e2874a3294e06761` zmienia wyłącznie test oczekiwania w tests/dev04_browser.py. Lista zmian w [CHANGES.DEV04.txt](CHANGES.DEV04.txt). Końcowy SHA jest w CHECKPOINT.txt wydanego archiwum.

## Ścieżki i naprawy

* W1 w public/index.html korzysta z checkServiceReminders, kolejki oraz public/service-notices.js. Worker przechowuje snapshot, obsługuje pair, push i reschedule. Dla aktywnego urządzenia remote przewiduje id, endpoint, due i enrollment. public/push-config.js ma puste ustawienia. W buildzie CSP blokuje połączenia i rejestrację workera. Niczego nie parowano.
* W2 pobiera zatwierdzoną projekcję przez editor.notices i notification-policy.mjs. reminder-plan.js wyznacza fazy i terminy. Wersjonowany notice-local ma background=false, localUpdate wyłącza slot W1. Dla W1 z blokadą odzysku aplikacja przerywa kolejkowanie. W badanych ścieżkach brak wyjścia zewnętrznego, w tym po odtworzeniu. Anulowana propozycja nie wysłała danych ani alertu. Zgoda odczytała tylko lokalny znacznik. D1, D2, autoApply=false, ADR, reguły katalogu i Hybrid Premium bez zmian.
* Reprodukcja na wejściu przez tests/dev04_browser.py baseline (before.log). Worker zwracał rower a, klient zwracał pusty cel. target korzystał z send próbującego rejestracji przy worker-src 'none'. Teraz service-notices.js sprawdza istniejący kontroler, URL, wersję, aktywność i blokadę rollback. index.html obsługuje także start z fragmentem po załadowaniu magazynu. Sprawdza właściciela, epokę oraz generację udostępnioną przez service-core/editor.mjs. Bez kontrolera brak odczytu. Test dotyczy fragmentu URL i otwarcia okna serwisu, bez fizycznego kliknięcia systemowego.
* Ten sam profil i epoka po zmianie generacji nadal otwierały stary cel. service-notice-worker.js wiąże cel z generacją, usuwa stare odnośniki i zamyka powiadomienia przy unieważnieniu. W dev04.log stary bilet odrzucony. Nie zmieniano formuł, schematu garażu, transportu ani mechanizmu wznowienia.
* tests/dev03r2_browser.py używa teraz zamrożonej kopii tests/legacy-qa06.js z 03b1ccf, z identycznym sprawdzanym SHA-256. Poprzednie wycinanie fragmentów nowego workera przestałoby reprezentować historyczną wersję.

## Powtarzanie lokalne

Linux x86_64, Chromium 156.0.8078.79, Python 3.12.14, Playwright 1.62.0, websockets 16.0, Node 24.22.3. Z katalogu candidate/dev-01c rozpakowanego pakietu, w izolowanym środowisku testowym bez dostępu do usług, uruchom:

```bash
d=$(mktemp -d)
python3 build_local_139_1.py "$d/app.zip"
python3 rollback/build.py "$d/rb.zip"
python3 -m zipfile -e "$d/app.zip" "$d/app"
python3 -m zipfile -e "$d/rb.zip" "$d/rb"
CR_BUILD="$d/app" RB_BUILD="$d/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip" OUT="$d/results" bash tests/dev04.sh
```

Skrypt podaje dokładne polecenie dla każdego logu. Testy używają syntetycznych profili, lokalnego HTTP lub przechwytywania żądań. Worker instalowany na testowej stronie startowej przed załadowaniem aplikacji. Zwykły build offline nie instaluje SW. W teście 02 użyto bezpośrednio CDP i tymczasowego profilu. Pierwsze próby z Playwright utrzymywały stan visible mimo zmiany karty. Uznano wyłącznie przebieg z potwierdzonym hidden. Nie udowodniono działania w uśpionym systemie.

## Wyniki i wyjątki

* Node 89/89, w tym DEV02-Z1–Z3, h/km, kalendarz, niepełne ALL i niezależne cykle. channels4, notice_bridge, calendar i worker4 potwierdziły zgodność terminów z garażem i harmonogramem, ANY +60 s, ALL +120 s oraz anulowanie. Przechwycono showNotification. Dostawę przy zamkniętej karcie wstrzyknięto przez CDP przy działającej przeglądarce.
* Test 15 pierwotnie nie przeszedł (permission-first.log). Rewizja DOM poprzedza asynchroniczny zapis SW. Po ograniczeniu oczekiwania na faktyczny zapis do 100 prób co 50 ms powtórzono cały dev04_browser.py, wynik PASS (dev04.log). Pozostałe skrypty regresji ukończone oddzielnie. Nie przenoszono historycznych PASS.
* d1_browser i d1_storage obejmują świadomą zgodę, odrzucenie, pierwszeństwo ustawień, konflikt i restart, kotwice, koszty, wymianę i odtworzenie. dev03r2 sprawdza catalogue-network-v1 z prawdziwym SW, stary odbiornik i znacznik, awarie, timeout, zmianę kontrolera i powrót sieci. Odmowy bez zmian W1/W2.
* ADR-001 celowane recovery, auth, transfer i conflict, w tym M05–M08. UID i blokada chmury w auth są symulowane. Nie powtarzano faults i layout, nie zmieniono magazynu ani formularzy. ADR-002 RB01–20 PASS lokalnie, P07-R PASS. Procedura kontrolowanego powrotu w rollback/README.md. Historyczny P07 FAIL z odstępstwem pozostaje. Worker 138.0 przyjął schemat 999. P08 po przerwaniu po wyświetleniu przed potwierdzeniem możliwy drugi alert z tym samym ID. Nie ma gwarancji pojedynczego doręczenia.
* Wyłącznie dla 16–17 uruchomiono sendDue z historycznego recovery/dev-01b/historical/137.0/push-scheduler/worker.mjs i schema.sql w SQLite. Podpis zastąpiony w pamięci, odpowiedzi transportu syntetyczne. 404/410 usuwają właściwy wpis, nowszy termin przetrwał. 503/timeout dają ponowienie po 15 min, 201 czyści termin. Brak wyniku dla aktywnej wersji, VAPID, Cron lub D1.

## Otwarte warunki DEV-04B

Brak autoryzacji zdalnej i fizycznej. Firebase CLI i Wrangler niedostępne w PATH. Nie uruchomiono emulatora Firebase. Historyczne firestore.rules 136.1 i przykład konfiguracji 137.0 nie potwierdzają stanu usług. Do odczytu przez uprawnionego właściciela pozostają identyfikatory i publiczna konfiguracja Web, reguły, indeksy, Auth i domeny, bieżąca i poprzednia wersja Workera, kod, bindings, flags, Cron, schemat i migracje D1, nazwy sekretów bez wartości, zanonimizowane logi, publiczny VAPID oraz procedura odzyskania klucza wyłącznie u właściciela. Bez danych klientów. Osobny projekt, baza, origin, klucze, urządzenie i test subskrypcji wymagają zgody PM-00. Bez tych warunków nie oceniać fizycznej dostawy ani wybudzenia. Blokady katalogu DEV-03 pozostają poza pakietem.

## Kontrole wydania

Z dwóch niezależnych git archive utworzono czyste katalogi źródeł, uruchomiono oba skrypty budowania i porównano pliki przez cmp. build.log i check.log dokumentują wyniki.

|Build|Pliki|Bajty|SHA-256|
|---|---:|---:|---|
|DEV-04 WIP|33|3595321|f70ffbf2c5c5b36eea5d3ad62945bf98655464e950815c8c7f7121db0565c2fe|
|138.0-RB1|17|3354811|d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e|

RB1 identyczny z wejściem. Kontrole składni, zakresu i manifestu RB1 bez błędów. Brak workflow w repozytorium i wykonywalnego pre-push. Skan wzorców tokenów, kluczy, danych konfiguracyjnych i adresów wykazał jedynie syntetyczny adres w tests/dev03r2.test.mjs wiersz 8 (domena .invalid). Nie jest to dowód nieobecności każdego możliwego sekretu. Nie pobierano danych użytkowników.
