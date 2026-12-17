# DEV-02B-R • raport końcowy dla nadzoru technicznego

**PASS w autoryzowanym zakresie lokalnym D1.** Rekomendacja przyjęcia poprawki do kontrolowanego kandydata. Brak deklaracji gotowości produkcyjnej. DEV-03 wymaga odrębnej decyzji. Bez merge, wdrożenia i pilotażu.

## Podstawa i zakres

Repozytorium matti0504-sketch/Bike-service, gałąź feature/dev-02-service-engine. Przed zmianami czysty worktree, HEAD, FETCH_HEAD i ls-remote równe 57adb3be9ffe3de8c9255fb3ee71531e3378d994. Rodzic df32e952e04e2fe68e0cdd54a3403d670036b75a zawiera D2. Od f734efe51ca22f74caeb77ba6aa18c0d165f88d1 do bazy zmieniło się 14 plików, z aplikacji wyłącznie evidence.mjs. D2 pozostaje bez zmian. [Testowany kod](https://github.com/matti0504-sketch/Bike-service/commit/38a299725916c36c3b8269c605c349ba45623cd6) • 38a299725916c36c3b8269c605c349ba45623cd6. Kolejny commit dodaje dokumenty, wyniki i manifest. Pełny końcowy SHA po fetch znajduje się w CHECKPOINT.txt w korzeniu pakietu. [Wszystkie zmiany od 57adb3b](CHANGES.DEV02BR.txt).

PM-00 zatwierdził pierwszeństwo aktywnego planu oraz osobną zgodę. Zachowano autoApply=false. [Poprzedni raport](DEV-02-raport-techniczny.md) i pierwotny [FAIL](evidence/dev02/dev02_model.log) pozostają dowodami bazowymi. Wyniki bieżące mają osobny katalog.

## Co się zmieniło

1. W public/index.html zwykły zapis metadanych zachowuje działającą regułę cfg-* i jej podstawę. Przy korekcie tego samego typu widelca, dampera lub sztycy zachowuje też istniejące czynności, które zniknęły z podpowiedzi. Nie dotyczy to usunięcia wyposażenia. Dotychczasowy mechanizm osobno obsługuje jawne ustawienia użytkownika i rzeczywistą wymianę.
2. **Obsługa w W2** — zapisz korektę, ponownie otwórz edytor roweru, porównaj plan z propozycją i użyj „Zastosuj bez resetu cyklu”. Dopiero akceptacja osobnego dialogu zmienia próg. Anulowanie nic nie zapisuje. Przy zmianach w formularzu należy zapisać albo odrzucić szkic przed podjęciem decyzji. W1 zachowuje aktywny próg, akceptacja wersjonowana wymaga W2. Własne nadpisania mają pierwszeństwo. Podpowiedź nie zastępuje planu z override. Przywracanie własnych ustawień pozostaje osobną czynnością użytkownika.
3. public/service-core/plan-change.mjs tworzy propozycję i sprawdza jej aktualność. editor.mjs wiąże ją z sesją i stanem widoku. Operacja planV1 zapisuje wersję lokalnego szablonu B-heuristics-1, stare i nowe parametry, stan wyposażenia, identyfikatory i rewizje. Numer wersji szablonów musi zmienić się przy każdym wydaniu. Obsługa dotyczy parametrów wystawianych przez dotychczasowe szablony W1, bez nowego importera katalogu. Złożone interwały W2 pozostają w istniejącym edytorze. Dodano komunikaty w siedmiu językach.
4. W migration-local.mjs replay rozpoznaje dwa nowe polecenia. Nie zmieniono wykonania historycznych shell, oceniania ani reguł historii. Weryfikacja nowej decyzji sprawdza aktualny kontekst i wydanie, a odtworzenie korzysta z utrwalonych parametrów. Akceptacja nie dopisuje serwisu ani kosztu i nie przesuwa kotwicy. Nie zmieniono verify w storage-local.mjs. Obowiązują kontrola właściciela, rewizji, epoki i ID operacji, Web Locks i dziennik. Brak wspólnej transakcji localStorage oraz IndexedDB.
5. Odczyt po pełnej weryfikacji porównuje automatyczne reguły reprezentowalne w W1 z ich planem W2. Do czasu uzgodnienia zablokowane są zwykłe zapisy i generowanie lokalnej migawki, ocena jest nieustalona. W panelu Service Core użytkownik widzi konflikt. Dla jednoznacznego przypadku „Przywróć zgodność z potwierdzoną migracją” wymaga osobnego potwierdzenia. reconcilePlansV1 dopisuje korektę projekcji W1. Poprzedni stan można odtworzyć z zachowanego dziennika.
6. Automatyczna kwalifikacja do naprawy jest celowo wąska. Wymaga zgodnej kopii migracji, niezmienionej rewizji pierwotnego planu bez montażu i override, jednej udokumentowanej zmiany wyposażenia z zapisem parametrów oraz tej samej podstawy. Wszystkie wykryte rozbieżności muszą kwalifikować się razem. Nie wybrano wartości na podstawie samego numeru rewizji, daty ani pierwszeństwa magazynu. Gdy dowody nie rozstrzygają, pozostają oryginały, blokada i możliwość wyeksportowania W2. Nie ma ręcznego wymuszania dowolnego progu w konflikcie. Przy niezależnej zmianie W1 obowiązuje dotychczasowa procedura M08.

## Wyniki

[Macierz D1-R](DEV-02-D1-R.csv) zawiera 23/23 PASS z odwołaniem do procedury, logu i SHA. [Macierz 15 wymagań](DEV-02-macierz-15.csv) zawiera 11 IMPLEMENTED AND VERIFIED, 2 IMPLEMENTED – VERIFICATION REQUIRED oraz 2 PARTIAL. Status pkt 7 dotyczy wyłącznie lokalnego doboru propozycji. Wartości 125 i 200 h są syntetycznym użyciem heurystyk, bez potwierdzenia producenta.

|Obszar|Wynik i dowody w evidence/dev02br/|
|---|---|
|Node 24.22.3|79/79 PASS, node.log. Obejmuje D2, h/km/d/month, ANY/ALL, strefy, odmowę nieaktualnych decyzji i niezależne cykle.|
|Chromium 156, Linux, dane syntetyczne|d1_browser.log. ZEB → FOX i restart zachowały 200 h. Po zgodzie oba magazyny mają 125 h, ten sam cykl i niezmienioną historię. Odwrotna korekta utrzymała 125 h. Fizyczna wymiana zmieniła montaż i cykl. Własne 40 h pozostało.|
|Dane z 57adb3b|d1_storage.log. Stare rewizje 3 i 7 otwarto z identycznym modelem i W1. Przy pojedynczej korekcie uzgodniono 200 h po zgodzie. Wiele zmian pozostało zablokowane, próba wymuszenia odrzucona.|
|Awaria i ponowienie|d1_storage.log. Wstrzyknięty błąd finalizacji rzeczywistej IndexedDB po aktualizacji W1. Odczyt zablokowany do wznowienia. Po przeładowaniu jedno zatwierdzenie, powtórzenie nie zdublowało danych, konkurencyjny zapis na starej rewizji odrzucony.|
|Garaż, harmonogram, powiadomienia|d1_browser.log, channels4.log, notice_bridge.log, calendar.log. Osiągnięty próg na obu ekranach, migawka bieżąca → osiągnięta bez nowego cyklu. Brak prognozy liczników, sprawdzono też następny termin kalendarzowy. Rzeczywisty worker lokalny z symulacją wyświetlania. Zachowany znacznik odzyskania, brak połączeń workera w próbach.|
|ADR-001|adr001.log, T01–22 lokalnie. T20 i T21 przez procedury transfer i conflict, w tym M05–M08. T10, T16 i T18 mają elementy symulacyjne. Dodatkowo przenośna kopia z planV1 odtworzona z niezależnym potwierdzeniem w świeżym profilu.|
|ADR-002|adr002.log, P07-R PASS, RB01–20. Dwa lokalne cykle z rzeczywistym workerem i trwałym profilem. Bez zmian w pakiecie 138.0-RB1. Próba dotyczy obsługi kompatybilnego odbiorcy, nie oryginalnego 138.0.|
|Warianty i rowery|catalog4.log, electric.log. Z05, Z06, Z08, H12 oraz szablony 0/0 dla MTB i 1/1 dla e-MTB. Dowody producentów w próbach są syntetyczne.|

**Próby robocze.** Pierwsza próba uzgodnienia na profilu bez importu zakończyła się timeoutem. Pole epoch o wartości undefined naruszało walidację JSON. Teraz przy braku epoki pole jest pomijane, tak jak w zwykłym zapisie. W pierwszej symulacji awarii test dwukrotnie przerywał tę samą transakcję. Zmieniono wstrzyknięcie tak, aby test zgłaszał błąd zapisu, a transakcję przerywał magazyn. Oba przypadki zaliczone w końcowym przebiegu.

Nie powtarzano pełnej macierzy DEV-01C ani audytów. Jej wyniki historyczne to 65 PASS, 1 FAIL, 21 BLOCKED, razem 87. P07 P0 pozostaje FAIL z zatwierdzonym odstępstwem. P08 dopuszcza drugi alert po przerwaniu między wyświetleniem i zapisem potwierdzenia. Nie deklaruje się dokładnie jednego doręczenia. S01–16, M09, P09–10, R02–03 nadal wymagają odizolowanych usług, Firestore, fizycznych urządzeń lub zainstalowanej PWA. Szczegóły w matrix.csv. Nie aktywowano usług produkcyjnych.

## Ograniczenia i decyzje

- Pkt 9 i 15 pozostają częściowe. Brak autoryzowanych źródeł i wersjonowanej tożsamości katalogowej. Ryzyko przypisania reguły do błędnego wariantu. PM-00 oraz właściciel danych mają potwierdzić słowniki, dokumenty i próby dwóch wydań według [DEV-02C](DEV-02C.md).
- Pkt 10 i 14 wymagają weryfikacji. QA odpowiada za pełny cykl podzespołów elektrycznych po zmianie typu roweru i rzeczywistą dostawę powiadomień. Symulacja nie rozstrzyga zachowania urządzenia po utracie sieci.
- R16 potwierdza bezpieczne zatrzymanie. Nie obsługujemy automatycznej naprawy złożonych rozbieżności, w tym wielu dawnych zmian lub niepewnego montażu. Może pozostać niedostępna edycja profilu. Nadzór powinien zaakceptować to ograniczenie lub uzgodnić osobną procedurę ręcznego rozliczenia z udokumentowaną podstawą i testem bez utraty danych.
- Zatwierdzony rollback dotyczy lokalnej wersji RB1. Starszy czytnik W2 bez obsługi nowych operacji nie jest mechanizmem wycofania. Brak upoważnienia do zmiany ADR, Firebase, Cloudflare, PUSH lub do uruchomienia produkcji. Nie importowano żadnego katalogu.

## Budowanie i kontrola

Dwa niezależne katalogi git archive z testowanej rewizji, identyczne bajtowo buildy przez cmp. [Log](evidence/dev02br/build.log). Aplikacja 3 551 232 B, 30 plików, SHA-256 `1f310593f37b38cbf8443521f9606798d10dfc8c09463a9e3f0b5446ed341d4c`. RB1 3 354 811 B, 17 plików, SHA-256 `d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e`. W archiwum fixtures/57adb3b.zip stanowi wejście testu starego dziennika, nie build do uruchomienia zamiast aktualnej aplikacji. Bieżące sumy w SHA256SUMS.DEV02BR oraz nadrzędnym SHA256SUMS. Poprzednie manifesty i RELEASE.json odnoszą się do wskazanych starszych rewizji.

Kontrola bezpieczeństwa obejmuje zakres różnic Git, składnię, integralność, zakaz niedozwolonych ścieżek i skan wzorców m.in. tokenów, kluczy, adresów e-mail oraz konfiguracji usług. Skan heurystyczny pomija obrazy i długie bloki zakodowane. Nie stanowi gwarancji wykrycia każdej danej prywatnej.

## Odtworzenie prób z pakietu

Z katalogu głównego po rozpakowaniu, Bash, Node 24, Python 3.12 z Playwright, Chromium pod /usr/bin/chromium lub CHROMIUM_PATH. Pracować na lokalnym profilu testowym.

```bash
sha256sum -c --quiet SHA256SUMS
cd candidate/dev-01c
sha256sum -c --quiet SHA256SUMS.DEV02BR
work=$(mktemp -d)
export PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=tests
export CR_BUILD="$work/app" RB_BUILD="$work/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip"
python3 build_local_139_1.py "$work/app.zip"
cmp "$work/app.zip" ../../build/BikeService-DEV-02.zip
python3 -m zipfile -e "$work/app.zip" "$CR_BUILD"
python3 -m zipfile -e ../../build/BikeService-138-RB1.zip "$RB_BUILD"
node --test --test-isolation=none fixtures.test.mjs tests/*.test.mjs tests/service_history.mjs
python3 tests/d1_browser.py
python3 tests/d1_storage.py
python3 tests/dev02_electric.py
python3 tests/catalog4.py
python3 tests/channels4.py
python3 tests/notice_bridge.py
python3 tests/notice_bridge.py calendar
python3 tests/adr001.py recovery auth faults layout transfer conflict
python3 rollback/test.py
```
