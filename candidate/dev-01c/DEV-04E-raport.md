# DEV-04E.1–E.2 • WIP • przekazanie do nadzoru

**Wniosek.** Na wspólnym zakresie kalendarzowym W1 i W2 wskazują tę samą północ. Przejście na W2 zatrzymuje lokalną obsługę starego sygnału, ale nie odwołuje jego terminu w historycznym schedulerze. Zgodność całej dostawy W2 pozostaje otwarta. Rekomenduję weryfikację lokalnego pakietu i utrzymanie blokady E.3–E.5. Bez decyzji PM-00 nie uruchamiać transportu.

## E.1 • źródła i granice potwierdzenia

- Repozytorium matti0504-sketch/Bike-service, feature/dev-04-push-notifications. HEAD, FETCH_HEAD i zdalne wejście 39b1dc81f76379eb0c38a7189b16e8aa157c0154, drzewo czyste. Rewizja aplikacji 8958ec286a9956855d6b971df2e4a8bbc4e50c98. Testy wejściowe zawierają późniejszą poprawkę oczekiwania 901525d. Rewizja dodatkowych prób c5d7e5e610736e1d9f4d8b7102c0e96b028cb0d0. Identyfikator dokumentacyjny w CHECKPOINT.txt. Zakres w CHANGES.DEV04E.txt.
- SHA-256 instrukcji 648303dc12f5ae3d6c47359fd46abc4a39098d7a511d6b651859feb9d51406fb. Zgodne oba wskazane bloby (check.log), SHA256SUMS.DEV04 przed zmianami, CRC, 347 wpisów manifestu i źródła wejściowego ZIP (91488cdc408f19a8650306e9e6ad43f9fd6e86e0b2e6fee3f3d13a66531b439e).
- Odczyt git ls-tree -r --name-only origin/recovery/dev-01b na 88209f70fe2075e09d3e255c5612ac458d8705ac. Poprawny prefiks to recovery/dev-01b/historical/. Znaleziono 136.1/firestore.rules, 137.0/push-scheduler/{worker.mjs,schema.sql,wrangler.example.toml} i klientów 137.0 oraz 138.0. Historyczne pliki SW, reminder-plan.js, service-notices.js i push-config.js obu wersji mają parami identyczne bajty. Nie odnaleziono osobnego ZIP Recovery ani aktywnego wrangler.toml. Wykorzystano Git i archiwum DEV-04 z RB1. Przykład Wrangler pozostaje w historycznym Git, do ZIP dołączono jego skrót bez dawnych danych konfiguracyjnych.
- [81 pozycji pochodzenia i SHA-256](evidence/dev04e/sources.csv) obejmuje również pliki wewnętrzne obu buildów. Kontrola przez dev04e/provenance.py ze ścieżkami do wejściowego ZIP i katalogu z app1.zip i rb1.zip w worktree Git.
- Relacja właściciela o powiadomieniu w Chrome przy zamkniętej aplikacji bez instalacji PWA jest historyczna. Przekazane odczyty paneli obejmują bikeservice-test (Hosting 78786a), drugi niezweryfikowany projekt bikeservice-a9794, bikeservice-push-test (skrót 2207febe), NOTICE_DB, deklarowany Cron co 5 minut i fetch_redirect_error. Przykład Wrangler ma inną nazwę workera, zgodny opis bindingu i rytmu Cron. Brak dowodu tożsamości wdrożenia. Nie czytano usług, danych klientów ani sekretów.

## Porównanie kontraktów

|Obszar|137.0 / 138.0 i W1 w DEV-04|W2 w DEV-04|
|---|---|---|
|Origin i CORS|SW przyjmuje stronę ze swojego zakresu. Scheduler sprawdza dokładny APP_ORIGIN i /schedule. OPTIONS i PUT, Authorization i Content-Type, no-store. Obcy origin 404.|notice-local wymaga wersji odbiorcy i zgodnego kontekstu. Brak żądania do schedulera.|
|Parowanie|Aktywny profil, HTTPS, klucz publiczny, PushManager. ID UUID 36 znaków i losowy token urządzenia 72 znaki. Pierwszy zapis z enrollment, później ID i skrót tokenu. Limit 50 wpisów.|Profil, epoka, generacja, sekwencja i rewizja lokalne. Brak autoryzacji przez UID w historycznym API.|
|Dane|id, endpoint, due, enrollment. HTTPS FCM, Mozilla lub Apple. Unikalny endpoint. Bez treści, roweru i historii. Zmiana endpointu wymaga zgodności urządzenia.|Oś faz obliczona przez Service Core, background=false. Slot W1 wyłączony. Cofnięcie generacji unieważnia stary odnośnik.|
|Czas|due to całkowite ms Unix, null anuluje termin bez kasowania urządzenia. Termin sprzed ponad 60 s odrzucony. Kalendarz W1 w strefie urządzenia.|Strefa IANA planu. Równość testowano przy Europe/Warsaw na obu stronach. Nie wolno zakładać równości po zmianie strefy urządzenia. h/km bez prognozy.|
|Wysyłka|Paczkowanie do 10, dzierżawa 15 min, timeout 6 s. 2xx czyści termin. 404/410 usuwa zgodny wpis, nie subskrypcję przeglądarki. 503 lub timeout pozostawia ponowienie. Usunięcie nieaktywnych bez due po 90 dniach.|Brak automatycznej zmiany D1. Zaległy termin może jeszcze wywołać sygnał. Nie potwierdzono kosztu, czasu dostawy ani zachowania fizycznego systemu.|
|Izolacja|Historyczne urządzenie nie przechowuje UID ani generacji. Powtórzenie tego samego endpointu i due tłumione lokalnie. Brak serwerowego porządku rewizji W2.|Odrzucenie obcej epoki i rewizji, recovery hold i brak wysyłki propozycji. Brak gwarancji odwołania już zaplanowanego sygnału po stronie usług.|

**Decyzja potrzebna przed aktywacją.** Ustalić, czy i kiedy uprawniony klient ma potwierdzić anulowanie poprzedniego terminu W1 przez dotychczasowe due=null przed przekazaniem odpowiedzialności W2. Wymaga oceny wielu kart, powrotu do W1, utraty sieci i blokady odzysku. Nie wolno ominąć hold ani kasować subskrypcji. Obecny test E05 wykazał zachowanie poprzedniej wartości w SQLite i zero nowych wywołań po przejściu na W2. Nie wprowadzano niezatwierdzonej zmiany kontraktu.

## E.2 • przygotowanie lokalne

Profil dev04e/profile.example.json ma syntetyczne UID, rower i atrapę subskrypcji. Adres dostawcy służy wyłącznie walidacji składni. Testy E05 wykonują kod odbiorników w Node VM. W pamięci zastąpiono magazyn, kolejkę, PushManager i fetch. Ten ostatni wywołuje historyczny api bez gniazd sieciowych. Nie zapisuje się poświadczeń. Odrębna regresja Chromium używa prawdziwego SW i IndexedDB, a zdarzenia dostawy i wyświetlanie są kontrolowane w teście. CSP offline connect-src i worker-src pozostają none. Bootstrap testowy instaluje SW przed wejściem na stronę.

**Projekt przyszłego profilu.** Sekcja future nie jest ładowana przez aplikację. Osobny artefakt i origin dopiero po autoryzacji. Domyślne enabled=false, killSwitch=true, obie listy puste, w2Background=false. Wymagać jednocześnie zgody na konkretne wydanie, wyłączonego zatrzymania, HTTPS i dokładnych originów klienta oraz schedulera bez wildcardów, zgodnej ścieżki /schedule, zgodnego odbiorcy, uprawnień użytkownika i braku hold. Błąd, nieaktualna konfiguracja lub niepewna tożsamość mają blokować parowanie i wysyłkę. Zatrzymanie ma pierwszeństwo także po restarcie i reconnect. Tylko autoryzowany testowy transport może podlegać zatrzymaniu. Nie zmieniono CSP ani kodu aplikacji.

**D1.** E03 korzysta bezpośrednio z historycznego schema.sql. SQLite w pamięci, kopia syntetyczna, dwukrotne odtworzenie DDL w transakcji, odbudowa indeksu, kontrola sześciu pól i dwóch indeksów, awaria transakcji z wycofaniem i integrity_check. Nie znaleziono późniejszych migracji. To nie jest próba na rzeczywistej D1. CREATE IF NOT EXISTS nie naprawia dowolnego niezgodnego układu kolumn.

**Firestore.** Reguły 136.1 ograniczają syncRecords do właściciela i zamkniętego zestawu pól z kolejnymi rewizjami i czasem serwera. Nie mają reprezentacji pełnego W2. [Diff lokalny](evidence/dev04e/firestore.log) jawnie odmawia dostępu do przykładowego w2/state, już blokowanego regułą ogólną. Jawna odmowa nie neutralizuje innych nakładających się zezwoleń. Nie rozszerzać W1, nie redukować W2 do syncRecords. Skrypt dev04e/firestore_local.py przygotowuje dwa jednorazowe uruchomienia demo na loopback z historycznymi regułami i lokalnym diffem. Próby zapisu, odczytu, starej rewizji, obcego UID, anonima, dodatkowego pola i ścieżki W2. **BLOCKED**. Brak JAR, pobranie oficjalnego emulatora 1.19.8 zwróciło HTTP 403. Wykonano wyłącznie generowanie diffu i kontrolę braku zależności (kod 77). Bez wyniku emulatora i aktywnych reguł.

## Powtarzalność i wyniki

Linux x86_64, Node 24.22.3, Python 3.12.14, Chromium 156.0.8078.79, Playwright. Po rozpakowaniu z candidate/dev-01c w odizolowanym środowisku:

```bash
d=$(mktemp -d)
TZ=Europe/Warsaw node --test --test-isolation=none dev04e/contract.mjs
python3 build_local_139_1.py "$d/app.zip"
python3 rollback/build.py "$d/rb.zip"
python3 -m zipfile -e "$d/app.zip" "$d/app"
python3 -m zipfile -e "$d/rb.zip" "$d/rb"
CR_BUILD="$d/app" RB_BUILD="$d/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip" OUT="$d/results" bash tests/dev04.sh
# Wyłącznie z lokalnym zatwierdzonym JAR i Java 21
FIRESTORE_EMULATOR_JAR=/path/to/emulator.jar python3 dev04e/firestore_local.py
```

[Macierz 20](DEV-04E-macierz.csv) i [logi](evidence/dev04e). 19 PASS lokalnych i 04 BLOCKED. Fizyczne i zdalne BLOCKED. Zestaw Node 89/89, dodatkowe 7/7 w contract.log. E01 północ następnego dnia po 29 marca i 25 października 2026 oraz 1 stycznia (23/25/24 h). E02 h/km, E03 schemat, E04 granice parowania i CORS, E05 trzy wersje klienta, zmiana i anulowanie. Termin logiczny o północy nie gwarantuje dostawy o tej godzinie. Test 16–17 korzysta z atrapy podpisu i odpowiedzi. Przy zamkniętej karcie działał proces Chromium.

D1, D2, autoApply=false, M05–08, wybrane ADR-001 (recovery, auth, transfer, conflict), catalogue-network-v1, odnośniki, profil, restart i generacja sprawdzone w zakresie bezpośrednich zależności. Nie powtarzano niezależnych testów layout i faults. P07-R RB01–20 PASS. [Procedura RB1](rollback/README.md). Historyczny P07 FAIL z odstępstwem. P08 po przerwaniu po wyświetleniu dwie próby z jednym ID. Zachowano ograniczenie.

Dwa czyste buildy aplikacji po 3 595 321 B, SHA-256 f70ffbf2c5c5b36eea5d3ad62945bf98655464e950815c8c7f7121db0565c2fe. RB1 po 3 354 811 B, d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e. Obie pary zgodne bajtowo z wejściem. Skan wzorców sekretów i adresów wykrył wyłącznie syntetyczny adres .invalid w tests/dev03r2.test.mjs. Brak zmian public, rollback, ADR, katalogu, historycznych danych i konfiguracji usług.

## Bramka PM-00

Uprawniony operator powinien porównać aktywny i poprzedni kod oraz pełne identyfikatory Workera, bindingi, flags, Cron, publiczny push-config i Web config z Hostingu, schemat i indeksy device bez rekordów oraz reguły i indeksy Firestore. Potrzebne ustalenie docelowego projektu, izolacji, kosztów, minimalnych odczytów i sposobu odtworzenia kluczy u właściciela. Nie przekazywać sekretów. Dopiero po zatwierdzeniu zasobów, kopii, diffu i rollback rozważyć test Chrome Android z syntetycznym profilem, zamkniętą kartą, zapisem czasu i strefy, kliknięciem, anulowaniem i kontrolą duplikatów. Bez zmian zdalnych, wdrożeń, pilotażu i kolejnego etapu.
