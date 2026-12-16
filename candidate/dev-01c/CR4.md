# C-R.4B • ADR-002 • do odbioru

PM-00 zaakceptował naprawy C-R.4A i zatwierdził ADR-002. Baza 3d6872cf6d03bdd7dc8d554bdd2d19f2cc7e2964, manifest wejściowy 136/136. Odtworzono build wejściowy 3 529 761 B o SHA-256 9865aa62dfcfe921e2bddc2f488701139afc05e6ac4ffc91aab67547961ec749. Rewizja aplikacji, RB1 i testów wykonawczych 1a65f279ae2b9f9c697d22895e7d2dda7fe15ef6. Kolejny checkpoint zawiera raporty, logi, macierz, zrzuty, rozszerzenie kontroli dowodów i manifesty. Identyfikator w CHECKPOINT.txt zbiorczego ZIP. [Pełny wykaz zmian](CHANGES.CR4B.txt).

[ADR-002](ADR-002.md) • P07-R 20/20 lokalnie. [Instrukcja](rollback/README.md) • jedyna wspierana ścieżka w środowisku testowym prowadzi przez 138.0-RB1. Bezpośredni historyczny rollback pozostaje FAIL P07. [Raport i ograniczenia](TEST_REPORT.md) · [Dalsze decyzje](TODO.md). Nie zamykać C-R.4 ani DEV-01C bez decyzji PM-00. Brak zgody na wdrożenie, merge i pilotaż. autoApply=false.

## Deterministyczne pakiety

Dwa niezależne katalogi git archive, osobne generatory. Obie pary zgodne bajtowo, sprawdzone CRC, listy i skróty. Zestawienie plików [build.log](evidence/build.log). Uruchomienie w Chromium w ramach testów offline oraz RB. Wersja C-R to rekonstrukcja na bazie B. RB1 to pochodna 138.0. Oryginały zachowano.

|ZIP|Pliki|Bajty|SHA-256|
|---|---:|---:|---|
|139.1 C-R|29|3538090|6fe151c3c97cfc2c85b189f8b4567e6c498350aadcdc9732d97f30231454e3d4|
|138.0-RB1|17|3354811|d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e|

## Oryginalna macierz • 65 PASS, 1 FAIL, 21 BLOCKED

|Grupa|PASS|FAIL|BLOCKED|
|---|---:|---:|---:|
|P0|60|1|18|
|P1|5|0|3|
|Daty|7|0|0|
|Eksport|3|0|0|
|Historia|10|0|0|
|Interwał własny|3|0|0|
|Jednostki|4|0|0|
|Migracja|4|0|0|
|Pochodzenie|9|0|0|
|Powiadomienia|9|1|2|
|Regresja UI|1|0|1|
|Regresja danych|0|0|1|
|Statusy|10|0|0|
|Synchronizacja|0|0|16|
|Wycofanie|1|0|1|
|Wymiany|2|0|0|
|Zakresy|2|0|0|
|KA1|15|0|0|
|KA2|27|0|0|
|KA3|12|0|1|
|KA4|18|0|4|
|KA5|15|0|9|
|KA6|9|0|15|
|KA7|7|1|3|
|KA8|4|0|2|
|KA9|2|1|6|

KA nakładają się. Wszystkie 87 wierszy i uzasadnienia są w [macierzy](matrix.csv).

|ID|Status|Wynik lub brakujące kryterium|
|---|---|---|
|M09|BLOCKED|Nie potwierdzono — Potwierdzone W1 i W2 zostają, oczekujące operacje możliwe do odzyskania. Stara migawka nie wywołuje powiadomienia. Próby pomocnicze — storage_browser adr001 local_service_core Potrzebne izolowane środowisko częściowej synchronizacji W2 i dostawy po wycofaniu.|
|P07|FAIL|Kandydat przy wycofaniu przekazał tylko wyłączenie. Oryginalny 138.0 przyjął bezpośrednio podaną nieznaną migawkę przez historyczne update. |
|P09|BLOCKED|Nie potwierdzono — Faza zgodna z wyliczeniem na znanej migawce. Użytkownik trafia do właściwej pozycji. Zanotowany rzeczywisty czas dostawy i wersja urządzenia. Próby pomocnicze — worker4 Brak fizycznego Androida z testową subskrypcją HTTPS i pomiarem czasu odbioru.|
|P10|BLOCKED|Nie potwierdzono — Dostarczenie po powrocie zgodne z bieżącą fazą lub pominięciem. Brak danych obcego profilu i niepożądanych powtórzeń na tym samym urządzeniu. Próby pomocnicze — worker4 Brak dwóch instalacji Android PWA i kontrolowanej dostawy po utracie zasięgu.|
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

## Archiwum C-R.4A i wcześniejszych etapów

# DEV-01C • C-R.4A • FAIL

Nadzór przyjął raport C-R.4 i zatwierdził pakiet naprawczy. Baza 5b4a68f4f5efe262d3a9dd2da73bd4406232cf84. Odtworzono wejściowy build 3 518 775 B i potwierdzono SHA-256 3cb6a9cde50677e1f68a697670893de6c3a8ef78bee2336b3b7d03ed1c64d984. Kod aplikacji i testy podstawowe w c8d0463b6254ebcb23a2e2563c0c4dd2a18c1c13. Kolejny commit dodaje uzupełniające próby połączenia strony z workerem, kontrolę wyników, dokumenty i dowody. Public i generator identyczne z testowaną rewizją.

65 PASS, 1 FAIL P0, 21 BLOCKED, razem 87. Bez rekomendacji zamknięcia. Brak zgody na merge, deploy, pilotaż i DEV-02. Stan C-R.4 dostępny w [pierwotnej macierzy](evidence/cr4/matrix.csv), [logach](evidence/cr4/) i historii Git. [Wykaz zmian](CHANGES.CR4A.txt).

## Diagnoza i poprawki

1. **P01, P03, P05.** W index.html wyjście z checkServiceReminders przy cr.active i render(false) po zapisie pomijały migawkę W2. Obecnie odczyt pod blokadą profilu sprawdza aktualny zapis, rewizję, generację odzysku, W1 i brak niedokończonego dziennika. Edytor wiąże rezultat z bieżącą sesją. Zmiana profilu rozdziela lokalny rejestr faz i unieważnia stary bilet. Korekta przejazdu zachowuje identyfikator cyklu. Zmiana kotwicy wykonania albo egzemplarza zmienia klucz. Przy pierwszym odczycie lub odtworzeniu przyjmowana jest bieżąca faza bazowa. Nie odtwarzamy alertów historycznych.
2. **P11.** Wcześniejszy planer wybierał najwcześniejszą granicę bez uwzględnienia wyniku agregatu. notification-policy.mjs używa evaluate.mjs na potwierdzonych odczytach i kolejnych granicach dat. Przekazuje lokalnie oś zmian oceny i dostarczenia. Worker wybiera aktualną fazę i kolejną dozwoloną zmianę. Dla wcześniejszego formatu tablic czasu poprawiono obsługę ALL na granicach dat. Testy osobno sprawdzają rzeczywiste doby i skompresowaną oś testową z jedną minutą na dobę. W obu formatach lokalny zastępnik przyjął +60 s ANY, +120 s ALL i null po anulowaniu. H i km nie są ekstrapolowane. Krótsze wyprzedzenie ogranicza dostarczenie. Żądanie zastępnika zawierało tylko id, endpoint, due i enrollment.
3. **P07.** Strona sprawdza wersję konkretnego aktywnego workera i ponawia ocenę przy controllerchange. Używa osobnego komunikatu notice-local z wersją schematu, silnika, epoką, rewizją oraz sekwencją pod blokadą profilu. W slocie snapshot widocznym dla 138.0 pozostawia wyłączenie bez listy W2. Odrzucenie starszej migawki, niewłaściwego silnika i błędnego formatu potwierdzono. Po rzeczywistej wymianie skryptu na 138.0 kandydat przekazał wyłącznie zgodne wyłączenie. **FAIL** pozostaje, bo bezpośrednia próba kontrolna update z obcym schematem 999 w oryginalnym 138.0 włączyła migawkę. Wynik nie dowodzi wysłania W2 przez kandydata. Oryginału nie zmieniono.
4. **P08.** Dotychczas zapis seen następował po wyświetleniu. Dodano trwały zapis próby przed wyświetleniem i zamknięcie po sukcesie. Przy zatrzymaniu CDP przed wyświetleniem nastąpiło jedno wywołanie wyświetlenia po wznowieniu. Przy zatrzymaniu po wyświetleniu przed potwierdzeniem były dwa wywołania. Potwierdzono wspólny identyfikator zdarzenia i tag. Cztery wywołania z powtarzaną awarią dały dwie próby dla jednego ID. PASS dotyczy ograniczenia powtórzeń. Możliwy jest drugi alert lub pominięcie po wyczerpaniu prób. IndexedDB i system wyświetlania nie mają wspólnej transakcji.

## Decyzja dla PM-00

Aby zachować kryterium P07, rekomendujemy dopuścić do kontrolowanego wycofania wyłącznie odrębny zgodny pakiet powrotny z walidacją wersji po stronie odbiorcy i procedurą rozbrojenia dostawy przed zmianą wersji. Oryginalny 138.0 pozostaje nienaruszonym wzorcem. Jeżeli wymagane jest bezwarunkowe odrzucanie nieznanych komunikatów przez ten sam binarny worker 138.0, sam kandydat nie może tego wymusić. Należy uzgodnić granicę zgodności oraz powtórzyć P07. Nie wdrażano pakietu powrotnego ani procedury produkcyjnej.

## Dowody i ograniczenia

- [Strona W2](evidence/channels4.log), [jazda i serwis](evidence/notice_bridge.log), [ALL](evidence/notice_calendar.log), [worker i wycofanie](evidence/worker4.log), [Node](evidence/node.log). W przeglądarce z preinstalowanym workerem sprawdzono prawdziwe przekazanie wiadomości z izolowanej aplikacji. API wyświetlania i odbiorcę sieciowego symulowano. Podczas testów połączenia z aktywnym znacznikiem odzyskania nie odnotowano wywołań fetch workera. W2 działa lokalnie z background=false. W buildzie z CSP worker-src none działa kanał otwartej karty. Nie potwierdzono obsługi produkcyjnej w tle.
- Po migracji i operacjach App.changed dodatkowo sprawdza zgodność numeru przeliczonej migawki z rewizją danych. Próby obejmują edycję i usunięcie jazdy, korektę serwisu, interwały, montaż, przywracanie i zmianę profilu. Szczegółowe kontrole treści i wywołań dotyczą P01, P03 i P05. Oddzielne testy W1/W2 i ADR opisuje [TEST_REPORT](TEST_REPORT.md).
- W próbach wstępnych odczyt ostatniego renderu pominął pierwszą dostawę, a oczekiwanie ostrzeżenia już przy 0 z 20 km było błędne. Sprawdzono sumę dostaw oraz właściwe okno ostatnich 10 km. Zachowano pierwotne niepowodzenia w evidence/pre. W [środowisku](evidence/environment.log) nadal brak bezpiecznego zestawu Firestore i telefonów Android.
- Build z dwóch odrębnych eksportów Git ma 26 plików, 3 529 761 B, SHA-256 9865aa62dfcfe921e2bddc2f488701139afc05e6ac4ffc91aab67547961ec749. Porównano bajty, CRC oraz listy plików i skróty w [build.log](evidence/build.log). Manifest kandydata to SHA256SUMS.CR4A. Identyfikator checkpointu jest dodawany przy pakowaniu do CHECKPOINT.txt, a skrót całego ZIP jest podawany oddzielnie.
- Historia 503 wpisów na Linux, Chromium 156, równoległe próby. Start 4,814 s, migracja 2,214 s, odczyt z walidacją 101,6 ms, eksport 269,8 ms. To pojedynczy pomiar, bez wniosków o wydajności telefonu.

- Pierwotna próba profiles wywołała tylko bsSyncHost.select, bez odświeżenia tożsamości powiadomień. Oczekiwanie na nową migawkę zakończyło się timeoutem. [Log niepowodzenia](evidence/pre/profile-identity.log). Ponowiono tę część przez bsSyncAccount z syntetycznym UID. Osobna próba potwierdziła odmowę dostarczenia przy częściowej zmianie. Obie kontrole przeszły. Po c8d0463 uzupełniono także skrypt prób instalowanego workera, polecenia testowe i walidator. Aplikacji po ustaleniu rewizji testowej nie zmieniono.

|Grupa|PASS|FAIL|BLOCKED|
|---|---:|---:|---:|
|P0|60|1|18|
|P1|5|0|3|
|Daty|7|0|0|
|Eksport|3|0|0|
|Historia|10|0|0|
|Interwał własny|3|0|0|
|Jednostki|4|0|0|
|Migracja|4|0|0|
|Pochodzenie|9|0|0|
|Powiadomienia|9|1|2|
|Regresja UI|1|0|1|
|Regresja danych|0|0|1|
|Statusy|10|0|0|
|Synchronizacja|0|0|16|
|Wycofanie|1|0|1|
|Wymiany|2|0|0|
|Zakresy|2|0|0|
|KA1|15|0|0|
|KA2|27|0|0|
|KA3|12|0|1|
|KA4|18|0|4|
|KA5|15|0|9|
|KA6|9|0|15|
|KA7|7|1|3|
|KA8|4|0|2|
|KA9|2|1|6|

KA nakładają się. Wszystkie 87 wierszy i uzasadnienia są w [macierzy](matrix.csv).

|ID|Status|Wynik lub brakujące kryterium|
|---|---|---|
|M09|BLOCKED|Nie potwierdzono — Potwierdzone W1 i W2 zostają, oczekujące operacje możliwe do odzyskania. Stara migawka nie wywołuje powiadomienia. Próby pomocnicze — storage_browser adr001 local_service_core Potrzebne izolowane środowisko częściowej synchronizacji W2 i dostawy po wycofaniu.|
|P07|FAIL|Kandydat przy wycofaniu przekazał tylko wyłączenie. Oryginalny 138.0 przyjął bezpośrednio podaną nieznaną migawkę przez historyczne update. |
|P09|BLOCKED|Nie potwierdzono — Faza zgodna z wyliczeniem na znanej migawce. Użytkownik trafia do właściwej pozycji. Zanotowany rzeczywisty czas dostawy i wersja urządzenia. Próby pomocnicze — worker4 Brak fizycznego Androida z testową subskrypcją HTTPS i pomiarem czasu odbioru.|
|P10|BLOCKED|Nie potwierdzono — Dostarczenie po powrocie zgodne z bieżącą fazą lub pominięciem. Brak danych obcego profilu i niepożądanych powtórzeń na tym samym urządzeniu. Próby pomocnicze — worker4 Brak dwóch instalacji Android PWA i kontrolowanej dostawy po utracie zasięgu.|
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
