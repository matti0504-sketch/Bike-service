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

Procedura odtworzenia w raporcie. Wydanie wyłącznie offline, adapter testowy bez transportu usługowego. [Raport](DEV-04E-R-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04E.1–E.2 • WIP

Procedury lokalne i bramki PM-00 [Raport](DEV-04E-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04 • WIP

[Instrukcja, zakres i dowody](DEV-04-raport.md). Do prób tylko lokalny build offline i syntetyczne profile. Nie rejestruj subskrypcji. Wpisy poniżej są historyczne.

# DEV-03R2 WIP • BikeService 139.1 C-R

[Raport](DEV-03R2-raport.md) · [Katalog](DEV-03R-jakosc.md) · [Kontrakt](DEV-03-kontrakt-integracji.md) · [Wydanie](RELEASE_MANIFEST.md) · [Rollback](rollback/README.md)

W rozpakowanym pakiecie uruchom z katalogu głównego poniższe polecenia. Wymagane są Python 3, Node 24, Chromium i Python Playwright. Użyj świeżego profilu bez rzeczywistych danych. Weryfikacja manifestów przed uruchomieniem.

```bash
sha256sum -c --quiet SHA256SUMS
cd candidate/dev-01c
sha256sum -c --quiet SHA256SUMS.DEV03R2
D=$(mktemp -d)
python3 build_local_139_1.py "$D/app.zip"
cmp "$D/app.zip" ../../build/BikeService-DEV-03R2-WIP.zip
python3 -m zipfile -e "$D/app.zip" "$D/app"
python3 -m zipfile -e ../../build/BikeService-138-RB1.zip "$D/rb"
export CR_BUILD="$D/app" RB_BUILD="$D/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip"
OUT="$D/results" bash tests/dev03r2.sh
python3 evidence/dev03r2/pwa.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$D/app"
```

Otwórz http://127.0.0.1:8765 w osobnym profilu. W edycji wyposażenia wybierz producenta, filtruj modele po nazwie lub kodzie i zapisz. Ewentualna akceptacja planu po ponownym otwarciu jest osobną decyzją. Procedura wycofania w rollback/README.md ma własne wymagania dotyczące kontrolera i kopii. Dla DEV-03R stosuj doprecyzowanie z DEV-03R-jakosc.md. Do akceptacji potrzebny jest lokalny serwer plików osiągalny podczas pracy bez internetu. W2 wymaga trybu offline i wyłączonej synchronizacji. Otwórz aplikację na 127.0.0.1, localhost lub [::1]. Na świeżym profilu bez kontrolera aplikacja odczyta znacznik bezpośrednio. Pod aktywnym kontrolerem konieczna jest wersja obsługująca catalogue-network-v1. Build zachowuje CSP blokujące rejestrację workera z samej strony aplikacji. Test aktywnego kontrolera używa osobnej strony startowej localhost i rzeczywistej rejestracji. Nie wyłączaj CSP ani nie usuwaj danych profilu.

Jeśli wersji nie potwierdzono, pozostaw plan bez zmian. Przywróć lokalny serwer, zakończ zmianę kontrolera, odśwież kartę, otwórz ponownie formularz i sprawdź nową propozycję. Przy konflikcie W1/W2 obowiązuje dotychczasowe M08. Bez zmian w procedurze kontrolowanego powrotu RB1.

Poniżej historyczne instrukcje.

# DEV-02B-R • lokalny kandydat do odbioru

[Raport, uruchomienie i procedury](DEV-02-raport-koncowy.md) · [Macierz D1-R](DEV-02-D1-R.csv) · [15 wymagań](DEV-02-macierz-15.csv) · [DEV-02C](DEV-02C.md). Bieżący manifest SHA256SUMS.DEV02BR. Opisy i wyniki poniżej są archiwalne.

# DEV-02 • BLOCKED

[Aktualny raport techniczny](DEV-02-raport-techniczny.md) · [Manifest DEV-02](SHA256SUMS.DEV02). Uruchom w katalogu kandydata `sha256sum -c SHA256SUMS.DEV02`. W archiwum rozpakuj `../../build/BikeService-DEV-02.zip` do CR_BUILD i użyj poleceń z raportu. Poniższe instrukcje i sumy CR4B odnoszą się do historycznego checkpointu.

# BikeService 139.1 C-R • C-R.4B

[Raport](CR4.md) · [ADR-002 i projekt odstępstwa](ADR-002.md) · [Instrukcja RB1](rollback/README.md) · [Manifest](SHA256SUMS.CR4B) · [Zmiany](CHANGES.CR4B.txt)

Wyłącznie lokalne dane syntetyczne. Reprodukcja na Linuxie z Node 24, Pythonem 3.12, Playwright i Chromium w /usr/bin/chromium (można ustawić CHROMIUM_PATH). W rozpakowanym pakiecie uruchom poniższe polecenia od jego korzenia.

```sh
sha256sum -c --quiet SHA256SUMS
cd candidate/dev-01c
sha256sum -c --quiet SHA256SUMS.CR4B
python3 tests/verify4.py
work=$(mktemp -d)
export CR_BUILD="$work/app" RB_BUILD="$work/rb" PYTHONDONTWRITEBYTECODE=1
python3 -m zipfile -e ../../build/BikeService-139.1-CR.zip "$CR_BUILD"
python3 -m zipfile -e ../../build/BikeService-138-RB1.zip "$RB_BUILD"
(cd "$RB_BUILD" && sha256sum -c --quiet SHA256SUMS)
python3 offline.py
python3 rollback/test.py
```

Z oknem użyj `python3 offline.py --interactive`. W checkout Git użyj `python3 build_local_139_1.py "$work/app.zip"` i `python3 rollback/build.py "$work/rb.zip"`, a następnie rozpakuj te pliki. Na świeżej kopii `sh check.sh ADR-002` odtwarza próbę przejścia, `sh check.sh CR4B` uruchamia pozostałe zestawy i nadpisuje logi oraz PNG. Komendy uruchamiaj w tej kolejności, bo check.sh sprawdza manifest przed uruchomieniem. Patrz też [ADR-001](ADR-001.md).

## Archiwum C-R.4A i wcześniejszych etapów

# BikeService 139.1 C-R • C-R.4A • FAIL

[Raport](CR4.md) · [Aktualna macierz](matrix.csv) · [Manifest](SHA256SUMS.CR4A) · [Pliki](CHANGES.CR4A.txt)

Linux, Node 24, Python 3.12 z Playwright, Chromium pod /usr/bin/chromium lub CHROMIUM_PATH. Rozpakuj ZIP, zachowując strukturę. Używaj wyłącznie danych syntetycznych.

```sh
cd candidate/dev-01c
sha256sum -c SHA256SUMS.CR4A
python3 tests/verify4.py
work=$(mktemp -d)
export CR_BUILD="$work/public"
python3 -m zipfile -e ../../build/BikeService-139.1-CR.zip "$CR_BUILD"
python3 offline.py
```

W checkout Git wygeneruj ZIP poleceniem `python3 build_local_139_1.py "$work/app.zip"` i rozpakuj do CR_BUILD zamiast używać gotowego ZIP. Tryb z oknem wymaga ekranu i `python3 offline.py --interactive`. Regresję uruchamiaj na świeżej kopii, gdyż nadpisuje logi i PNG. `sh check.sh CR4A` uruchamia lokalne próby po sprawdzeniu manifestu. Pojedyncze polecenia z matrix.csv wymagają CR_BUILD. Kod wyjścia testów pomiarowych nie zastępuje weryfikacji P07.

Kandydat zachowuje tryb offline. W2 używa harmonogramu lokalnego, bez zdalnej wysyłki. Testy workera otwierają wyłącznie izolowany adres 127.0.0.1. Status C-R.4 w starszych dokumentach dotyczy poprzedniej rewizji.

## Archiwum C-R.4 i wcześniejszych etapów

# BikeService 139.1 C-R • C-R.4 • FAIL

[Raport](CR4.md) · [Macierz](matrix.csv) · [Manifest](SHA256SUMS.CR4) · [Pliki](CHANGES.CR4.txt)

W rozpakowanym pakiecie zachowaj układ katalogów. Linux z Python 3.12,
Playwright, Chromium pod /usr/bin/chromium oraz Node 24. W razie potrzeby
ustaw CHROMIUM_PATH. Pracuj na kopii roboczej. Testy nadpisują logi i PNG.

```sh
cd candidate/dev-01c
sha256sum -c SHA256SUMS.CR4
python3 tests/verify4.py
work=$(mktemp -d)
export CR_BUILD="$work/public"
python3 -m zipfile -e ../../build/BikeService-139.1-CR.zip "$CR_BUILD"
python3 offline.py
# Opcjonalnie na komputerze z ekranem
python3 offline.py --interactive
```

W checkout Git zamiast rozpakowania gotowego ZIP utwórz go przez
`python3 build_local_139_1.py "$work/app.zip"` i rozpakuj do CR_BUILD.
Pełna lokalna procedura na świeżej kopii to `sh check.sh CR4`.
Pojedyncze polecenia z matrix.csv wymagają eksportu CR_BUILD jak powyżej.
Dostęp do sieci produkcyjnej jest wykluczony. Worker4 używa wyłącznie loopback.

## Dokumentacja wcześniejszych etapów

# BikeService 139.1 C-R • C-R.3B

[ADR-001](ADR-001.md) · [Testy](TEST_REPORT.md) · [Zmiany](CHANGELOG.md) ·
[Otwarte sprawy](TODO.md) · [Manifest](SHA256SUMS.CR3B).

W katalogu candidate/dev-01c wykonaj `sh check.sh ADR-001` dla testów
odbiorowych. Potrzebne Python z Playwright, Chromium i Node. Do uruchomienia
z oknem użyj `python3 offline.py --interactive` w środowisku z ekranem.
To tymczasowy profil z danymi syntetycznymi. Nie używaj prawdziwych danych.

W ustawieniach Service Core aktywuj W2 po potwierdzeniu strefy. Wyeksportuj
pełną kopię. Skopiuj lub zapisz potwierdzenie poza miejscem przechowywania
kopii. Na świeżym profilu wybierz odzyskiwanie W2 z potwierdzeniem,
wklej je, wskaż niezmieniony plik i sprawdź podsumowanie przed zgodą.
Import lokalny z rejestru oraz import 138.0 są w ustawieniach zaawansowanych.
Po przerwaniu odśwież stronę i wybierz wznowienie lub wycofanie.
Kopie nie są szyfrowane. Bez źródła zaufania pełna kopia jest bezużyteczna.
Po imporcie wysyłka do chmury jest zablokowana.

## Poprzednie checkpointy

# DEV-01C • lokalny kandydat 139.1 C-R

Aktualne [uruchomienie i wyniki C-R.3A](CR3.md), [11 ścieżek](CR1.md)
i [integralność](SHA256SUMS.CR3A). Do weryfikacji C-R.3A użyj `sh check.sh CR3A`.
Manifesty bez sufiksu oraz CR1, CR2 i CR3 odnoszą się do poprzednich checkpointów.
Nie kopiuj ponownie B do istniejącego kandydata.

## Archiwalne ustalenia C-R.0 do C-R.2


[Magazyn W2 i migracja C-R.2](CR2.md) korzystają z lokalnego IndexedDB.
Warstwę uruchamiają wyłącznie testy. Brak podłączenia do strony i usług.
SHA256SUMS.CR2 zawiera aktualny skrót check.sh i pięć nowych plików kodu oraz testów.
Zachowano manifest C-R.1. Jego wpis check.sh dotyczy poprzedniej rewizji.

[Historia i projekcje C-R.1](CR1.md) są osobnym modułem bez połączenia z UI.
Manifest SHA256SUMS.CR1 obejmuje nowy moduł, testy i zmianę check.sh.
Poniżej zachowano opis bazy C-R.0. Kopiowanie B dotyczy jedynie odtworzenia bazy.

Gałąź `feature/dev-01c-reconstruction`, rodzic `88209f70fe2075e09d3e255c5612ac458d8705ac`.
Decyzja i braki w [PROJECT_STATUS.md](../../PROJECT_STATUS.md). Źródła poniżej względem
`recovery/dev-01b/`. Oryginały pozostają w tym katalogu.

## Pochodzenie i uruchomienie

Każdy wpis `public/X` w [SHA256SUMS](SHA256SUMS) pochodzi z `stage-b/public/X`.
Manifest jest podzbiorem `stage-b/SHA256SUMS`. Wszystkie 18 kopii identyczne bajtowo.
Odtworzenie w świeżym katalogu kandydata z katalogu głównego repozytorium
przez `cp -R recovery/dev-01b/stage-b/public candidate/dev-01c/` przy **nieistniejącym** celu public.
Brak kompilacji, instalacji npm i zmian w aplikacji. B zawiera lokalne moduły ES.
Projekt techniczny, raporty A i B oraz przekazanie Codexa w `evidence/` rozdzielają
silnik A, integrację lokalną B i niedostępne C. W C-R.0 nie odtwarzano funkcji C.

Z katalogu głównego uruchom `sh candidate/dev-01c/check.sh`.
Sesja z oknem na komputerze z wyświetlaczem przez `python3 candidate/dev-01c/offline.py --interactive`.
Używaj tylko tego programu do lokalnej sesji. Playwright obsługuje żądania z dysku bez
nasłuchu na porcie, z osobnym profilem, offline, blokadą SW i zewnętrznych żądań,
CSP i syntetycznym garażem B. Zewnętrzne fonty niedostępne. Nie testuje usług, PUSH ani SW.
Chromium można wskazać przez CHROMIUM_PATH.

Środowisko Node 24.22.3, npm 11.19.1, Python 3.12.14, Playwright 1.62.0,
Chromium 156.0.8078.79, OpenJDK 21.0.13. Brak Firebase CLI i JAR emulatora
Firestore w środowisku. Emulator nieuruchomiony.

- check.sh porównuje drzewa, weryfikuje sumy i tymczasowo kieruje importy
  z tests/stage-b.test.mjs na kandydata. Wynik bazowy 18/18 plików i 15/15 testów Node.
- offline.py wykorzystuje scenariusz tests/stage-b-browser.py. Po blokadzie startu
  Chromium przez sandbox oraz zastąpieniu eval selektorem zgodnym z CSP uzyskano
  ready, wczytanie garażu i kliknięcie Serwis w 390 i 320 px, zero błędów strony.
  Sprawdzono tryb bez okna. Nie oceniano wyglądu.
- Dodane następnie `node --test --test-isolation=none candidate/dev-01c/fixtures.test.mjs`
  dało 2/2. Kopie stage-b/przykladowy-garaz.json z pustą listą serwisów oraz
  dwoma rowerami o wspólnych ID serwisów. Sprawdzono liczbę planów i brak mutacji.
  Polecenie włączono do check.sh. Wyniki dotyczą oddzielnie uruchomionych części.

## Mapa różnic i ryzyk

SHA-256 plików index.html zamrożonych w Git

| Źródło | SHA-256 |
|---|---|
| main | d8650f7dcca94df70a1723780341285b4bfeda217628e8ea450d9d3c92a89240 |
| historical/138.0/public | 2478a6da8e34e36463b91b18e52d76bbe26d9c6a72bbede2eb2c23743b228711 |
| stage-b/public | a2773cae653400faf2bb5c3982bdf7073e298e360bf4cf2810059d78497bac7e |

Porównanie statyczne deklaracji i plików. Proponowane testy w ostatniej kolumnie pozostają otwarte.

| Obszar | Obserwacja i decyzja | Test przed integracją |
|---|---|---|
| Powłoka i serwis | 138.0 ma Hybrid Premium. B zmienia HTML i dodaje sześć modułów Service Core, pozostałe 11 plików bez różnic. Zachować wspólną ocenę B i układ 138.0. | Cztery statusy, Garaż i Harmonogram, porównanie wizualne |
| Dane | W trzech wersjach bikeservice_public_v1. 138/B dodają obsługę dziennika i rozdzielenia profili. Zachować import, historię, waluty i klucze W1 dla zgodności. | Import i eksport starszego garażu, gość i dwa UID na atrapach |
| i18n | Wpisy wierszowe z pl w catalog odpowiednio 796, 853, 888. Zachowane klucze main, zmieniony accountLocalData, B dodaje 35 względem 138. Utrzymać siedem języków i sprawdzić opis konta przed pilotem. | Przełączenie języków i walut, kompletność etykiet |
| Katalog | Deklaracja componentCatalog identyczna. Zachować dane, bez nakładania Quality A ani RC. | Wybór komponentów i import, dalsza integracja wymaga PM-00 |
| Auth i sync | main zawiera konfigurację klienta, 138/B mają obsługę Firestore i scalania. Nie przenosić konfiguracji main, chronić istniejące mechanizmy separacji. | Konflikt wersji i izolacja kont w emulatorze |
| PWA | main zawiera buildPngIconDataUrl, 138/B mają pliki ikon, manifest i obsługę SW. Zachować oba źródła do oceny równoważności. | Ikony i instalacja offline, rozbieżności funkcjonalne do PM-00 |

## Blokada przed zmianami usług i pilotażem • zgłoszenie dla nadzoru

Brak autoryzowanego eksportu, podłączonych narzędzi dostawców i dostępu API
do aktywnych projektów. Nie wykonano kopii serwerowej. Wymagany odczyt przez
uprawnionego operatora lub zminimalizowany eksport do prywatnego szyfrowanego magazynu.

| Zakres tylko do odczytu | Brakujące potwierdzenie |
|---|---|
| Firebase Hosting Viewer | Wydanie, wersja, lista i hashe plików, wersja SW i poprzednie wydanie |
| Firebase Auth, odczyt konfiguracji projektu | Dozwolone domeny i metody bez list użytkowników |
| Firestore i Firebase Rules, metadane oraz odczyt wydań i zestawów reguł | Baza, indeksy, obowiązujące reguły i poprzednia wersja |
| Cloudflare Workers Scripts Read, Routes Read | Wersja i kod, konfiguracja bez wartości poufnych, trasy, Cron i nazwy bindingów usług |
| D1 Read ograniczone przez operatora do schematu | Powiązanie bazy, DDL i wersje migracji bez rekordów |
| Web Push, dostęp operatora do metadanych | Wersja SW, zgodność publicznego VAPID i endpointu w prywatnym rejestrze, wyłącznie zbiorczy stan subskrypcji |

Historyczne reguły 136.1, Worker i przykładowy wrangler 137.0 oraz test PUSH z 16.12
nie potwierdzają stanu aktywnego. Do sprawdzenia fetch_redirect_error, diagnostyka
Workera i usunięcie powiadomienia tymczasowego. Nie eksportować kluczy ani subskrypcji.
Przed pilotem operator powinien zapisać czas, uprawnienia, wersje i zweryfikować
możliwość powrotu do wcześniejszych wydań Hosting, reguł, Auth, Workera i Cron
oraz zgodność schematu D1. Rollback serwerowy niezweryfikowany.
Lokalny powrót przez nowy worktree z bazowego SHA bez resetowania prac.
