# DEV-01C • C-R.4 • FAIL

PM-00 zatwierdził C-R.3 i ADR-001 oraz dopuścił C-R.4. Pięć niezaliczonych przypadków P0 wyklucza odbiór końcowy. Zachować blokadę wysyłki. Bez zgody na merge, deploy, pilotaż i DEV-02.

## Rewizja i zakres

Baza c27ddf76264d39b44ff0b13ce2a03a5d98b332b5, 55 pozycji SHA256SUMS.CR3B i odtworzony ZIP 3 517 338 B zgodne. Kod d59e852f3e8684fa16f844b0193f8e87d080859f zawiera wszystkie poprawki public. Późniejszy checkpoint dodaje testy, skrypt kontroli, dowody, dokumentację i manifesty, bez zmian aplikacji i generatora. Identyfikator checkpointu jest dołączany przy pakowaniu w CHECKPOINT.txt.

[Wszystkie 11 ścieżek](CR1.md) mają odpowiedniki. Oryginalne B i 138.0 dały powłokę, zasoby PWA, adapter, ocenę i bazowe formularze. C-R.1 odtwarza historię, C-R.2 magazyn i migrację, C-R.3 edytory, integrację, build i testy, C-R.3A konflikty i cofanie wymian, C-R.3B kopię z oddzielnym potwierdzeniem. To rekonstrukcja. C-R.4 weryfikuje powyższe lokalnie. Pochodzenie zmian względem tej listy pokazuje [wykaz](CHANGES.CR4.txt). Brak nowego katalogu, aktywacji W2 w chmurze i prac na serwerach.

## Poprawki i ponowne próby

- P02. W public/reminder-plan.js ustawienie dni mogło poprzedzać widoczne ostrzeżenie. Ograniczono je do okna dziennego i miesięcznego. tests/cr4.test.mjs sprawdza 5/12 przy oknie 10, wyciszenie i widoczną granicę. To filtr W1. Ocena interwałów pozostała bez zmian.
- P12 i częściowo P07. public/service-notice-worker.js porównywał tylko epokę. Odrzuca starsze lub brakujące rewizje po wersjonowanym wejściu i zawiesza nieznany schemat. tests/worker4.py sprawdza dwie karty, bilet, restart, deduplikację i wycofanie. W1 bez numeru rewizji po obu stronach wciąż nie daje gwarancji kolejności. Stary worker nie ma bramki wersji. Nie ma uzgodnienia wersji z historycznym klientem.
- Z04. public/service-core/migration-local.mjs przepuszczał dodatkowe pola approved i trusted, choć nie przyznawały autoryzacji. Teraz odrzuca je razem z verified. Nietypowa kopia z takimi polami wymaga przeglądu. Próby importu, ADR i migracji ponowiono.
- Z09. public/index.html pokazywał jedynie klasę orientacyjną. Podano pochodzenie 138.0 dla oznaczenia Producent bez dowodu, w siedmiu językach. views4, catalog4, browser_i18n sprawdzają widoki, klasy i układ. Testowe dowody w catalog4 dostarcza odizolowana trasa. Katalog wydania pozostaje pusty.
- Pomiar eksportu w tests/cr_integration.py korzysta z końcowych bajtów ADR. tests/b.test.mjs odwołuje testy B do kandydata i syntetycznego garażu. Testy H11 rozszerzają sprawdzenie jawnych zakresów i powtórzeń.

## Wynik

Pierwsze osiem kolumn zachowano względem wejścia. 33 wcześniejsze przypadki ponowiono, uzyskano też 28 nowych PASS. Zestaw ADR jest osobny. tests/verify4.py weryfikuje kolumny względem Git z opcją --git, a poza Git używa skrótu z RELEASE.json. Wyniki Node i status wykonania skryptu nie zastępują kryteriów. Skrypty pomiarowe rejestrują też rozbieżności, dlatego ich poprawne zakończenie nie oznacza PASS macierzy.

|Grupa|PASS|FAIL|BLOCKED|
|---|---:|---:|---:|
|P0|56|5|18|
|P1|5|0|3|
|Daty|7|0|0|
|Eksport|3|0|0|
|Historia|10|0|0|
|Interwał własny|3|0|0|
|Jednostki|4|0|0|
|Migracja|4|0|0|
|Pochodzenie|9|0|0|
|Powiadomienia|5|5|2|
|Regresja UI|1|0|1|
|Regresja danych|0|0|1|
|Statusy|10|0|0|
|Synchronizacja|0|0|16|
|Wycofanie|1|0|1|
|Wymiany|2|0|0|
|Zakresy|2|0|0|
|KA1|13|2|0|
|KA2|25|2|0|
|KA3|12|0|1|
|KA4|17|1|4|
|KA5|15|0|9|
|KA6|9|0|15|
|KA7|4|4|3|
|KA8|4|0|2|
|KA9|1|2|6|

KA nakładają się. Szczegóły procedur, warunki początkowe, brakujące środowiska i logi są w [macierzy](matrix.csv).

|ID|Status|Wynik lub brakujące kryterium|
|---|---|---|
|M09|BLOCKED|Nie potwierdzono — Potwierdzone W1 i W2 zostają, oczekujące operacje możliwe do odzyskania. Stara migawka nie wywołuje powiadomienia. Próby pomocnicze — storage_browser adr001 local_service_core Potrzebne izolowane środowisko częściowej synchronizacji W2 i dostawy po wycofaniu.|
|P01|FAIL|Po 20 km garaż i harmonogram wskazały termin. Trzeci konsument nie otrzymał migawki W2. |
|P03|FAIL|ALL po jeździe zmieniło warn na due. Brak przekazania do wysyłki. |
|P05|FAIL|Korekta 20→10→20 km zachowuje cykl, wykonanie zmienia go. Worker deduplikuje osobno. Brak dostarczenia fazy z aktywnego W2 do workera. |
|P07|FAIL|Nowy worker wyłączył nieznany schemat. Po wycofaniu do 138.0 ten sam typ wejścia został zaakceptowany. |
|P09|BLOCKED|Nie potwierdzono — Faza zgodna z wyliczeniem na znanej migawce. Użytkownik trafia do właściwej pozycji. Zanotowany rzeczywisty czas dostawy i wersja urządzenia. Próby pomocnicze — worker4 Brak fizycznego Androida z testową subskrypcją HTTPS i pomiarem czasu odbioru.|
|P10|BLOCKED|Nie potwierdzono — Dostarczenie po powrocie zgodne z bieżącą fazą lub pominięciem. Brak danych obcego profilu i niepożądanych powtórzeń na tym samym urządzeniu. Próby pomocnicze — worker4 Brak dwóch instalacji Android PWA i kontrolowanej dostawy po utracie zasięgu.|
|P11|FAIL|Zastępnik otrzymał +60 s dla ANY. Zmiana na ALL nie zaktualizowała terminu do +120 s. Tylko id, endpoint, due, enrollment. Brak toru W2. |
|R02|BLOCKED|Nie potwierdzono — Brak regresji zachowań poza zatwierdzonymi zmianami oceny. Siedem języków zachowuje zrozumiałe klucze, statusy i jednostki. Próby pomocnicze — local_service_core adr001 catalog4 worker4 views4 Brak izolowanej usługi kont i synchronizacji 138.0 do pełnego porównania. Część lokalna wykonana.|
|R03|BLOCKED|Nie potwierdzono — Układ i nawigacja Hybrid Premium jak w wersji bazowej. Rzeczywiste ograniczenia urządzenia opisane w raporcie. Próby pomocnicze — views4 browser_i18n Potrzebna zainstalowana Android PWA z aktualizacją, klawiaturą i restartem.|
|S01|BLOCKED|Nie potwierdzono — Stary klient nie pobiera obcego typu. Nowy klient zachowuje dane obu obszarów. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S02|BLOCKED|Nie potwierdzono — Identyczny plan, start, identyfikator cyklu i wynik przy tym samym czasie na B. Tylko jeden rekord km na plan. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S03|BLOCKED|Nie potwierdzono — Zachowane obie edycje powiązanych pól. Użytkownik wybiera cały wariant. Brak łączenia wartości A z podstawą B. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S04|BLOCKED|Nie potwierdzono — Usunięcie rozpoznane bez fizycznego kasowania. Edycja B dostępna do odzyskania. Plan nie jest ponownie uruchamiany samoczynnie. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S05|BLOCKED|Nie potwierdzono — Rekord po ID operacji i rewizji odnaleziony raz. Późniejsza edycja pozostaje, brak dodatkowego kosztu lub zdarzenia. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S06|BLOCKED|Nie potwierdzono — Brak połowicznego zdalnego zapisu. Dane pozostają lokalne. Niezależne operacje W1 działają po przetworzeniu blokady. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S07|BLOCKED|Nie potwierdzono — Żaden dokument nie pominięty ani nadpisany starszym. Nie zmienione dane nie powodują zapisów. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S08|BLOCKED|Nie potwierdzono — Dopasowane rozszerzenia zachowane. Dla nowego serwisu bez km stan km nieustalony. Brak dziedziczenia starego pomiaru. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S09|BLOCKED|Nie potwierdzono — Notatka i koszt aktualne zgodnie z W1. Odczyt km i kotwica W2 pozostają. Waluta zapisana zgodnie z istniejącą wartością. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S10|BLOCKED|Nie potwierdzono — Brak wskrzeszenia roweru i zdarzenia. W2 do odzyskania tylko dla właściciela i bez aktywnego przypomnienia. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S11|BLOCKED|Nie potwierdzono — Operacje gościa i obcego UID odrzucone. Kolejka A pozostaje przypisana A. Po zalogowaniu B bez danych, progów i powiadomień A. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S12|BLOCKED|Nie potwierdzono — Reguły odrzucają nieautoryzowane pola i operacje. Katalog po stronie klienta weryfikuje prawdziwość referencji. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S13|BLOCKED|Nie potwierdzono — Prawidłowy rekord przechodzi na granicy. Nadmiar odrzucony bez utraty starej wersji i bez przeniesienia do W1. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S14|BLOCKED|Nie potwierdzono — Lokalne dane i kopia dostępne. Wznowienie idempotentne. Brak nowych zapisów po powtórzeniu bez zmian. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S15|BLOCKED|Nie potwierdzono — Żadna operacja W2 nie trafia do sieci. Własny próg i stanowisko użytkownika pozostają lokalne. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|
|S16|BLOCKED|Nie potwierdzono — Rekord nowej wersji zachowany do ponownego odczytu po aktualizacji. Brak zastosowania obcego formatu lub usunięcia W1. Próby pomocnicze — storage_browser adr001 Brak emulatora Firestore, reguł testowych i klienta sync W2. Wymagany odizolowany zestaw z tym kontraktem.|

## Dowody i ograniczenia

[Logi](evidence/) zawierają 70/70 Node, rzeczywiste lokalne IndexedDB i localStorage, wymuszone awarie i limity, zmianę profilu, M06 i cykl M08 z niezmienionym 138.0. Brak jednej transakcji między magazynami. Wznowienie korzysta z dziennika. [ADR](TEST_REPORT.md) ma 22/22 w zakresie lokalnym. T10, T11, T16 i T18 obejmują symulację kont lub chmury. Testowano wstrzymanie wysyłki, błędne UID, powtórne wczytanie, błędne rewizje, schematy, nadmiar danych i tekst imitujący HTML. Nie wykryto wykonania wstrzykniętego tekstu. Testy ograniczają się do sprawdzonych ścieżek.

Próby workera korzystają z lokalnego HTTP, rzeczywistego Chromium, IDB i CDP oraz testowych funkcji wyświetlania i odbiorcy. P08 po przerwaniu między wyświetleniem a zapisem potwierdzenia może powtórzyć wyświetlenie z tym samym tagiem. P11 izoluje zachowanie starego planera na dwóch granicach. Produkcyjnego PUSH, rzeczywistego Firebase, emulatora ani telefonów nie używano. W2 odcina wysyłkę w checkServiceReminders. Samodzielna aktywacja kanału, nowy protokół uzgadniania wersji i zmiany w 138.0 wykraczają poza zgodę na regresję. Nadzór powinien rozstrzygnąć integrację trzeciego konsumenta, zgodność wersji i liczenie następnej zmiany agregatu przed ponowną oceną P0.

Próby w evidence/pre dokumentują również niepowodzenia. Pierwsze uruchomienie Node z izolacją i procesem potomnym H04 nie dało wyniku JSON. Powtórzenie bez izolacji w środowisku wykonawczym usunęło ten błąd. W testach przeglądarki trzeba było poczekać na nawigację, rozwinąć szczegóły i oddzielić notę ostrzegawczą od list materiałów. Próba migracji W1 z lastHours=null nie przeszła walidacji formularza 138.0. R01 bada brak podstawy w trybie odczytu W1, formularze W2 na poprawnym wejściu. Walidacji nie osłabiono. Pierwotna blokada DNS obejmowała loopback. Dopuszczono 127.0.0.1. Restart workera wymagał startWorker, a test wycofania odłączenia testowego odbiorcy. Wyniki ostateczne są w katalogu evidence poza pre.

## Wydajność i build

Linux, limit 2 CPU i 8 GiB, Chromium 156, równoległe próby, pojedyncza historia 503 wpisów. Start kontekstu do gotowości W1 5,586 s. Migracja z dialogiem 3,238 s. Odczyt z odtworzeniem i walidacją 198 ms. Eksport 357,9 ms. W1 47 856 B, eksport 543 398 B, szacunek użycia origin 122 880 B. Bez ekstrapolacji na telefon. Surowe wyniki w evidence/cr_integration.log.

Dwa czyste katalogi z git archive testowanego public i generatora, niezależne wywołania python3 build_local_139_1.py, cmp i porównanie 25 pozycji. ZIP 3 518 775 B, SHA-256 3cb6a9cde50677e1f68a697670893de6c3a8ef78bee2336b3b7d03ed1c64d984. Zobacz evidence/build.log i [instrukcję](README.md). SHA256SUMS.CR4 obejmuje kandydata z wyłączeniem samego manifestu. Starsze manifesty dotyczą wcześniejszych rewizji. Zewnętrzny ZIP zawiera własny spis wraz z CHECKPOINT.txt i gotowym buildem. Jego skrót podawany jest oddzielnie.
