# DEV-02 • raport techniczny dla nadzoru i PM-00

**BLOCKED • jedna nierozstrzygnięta rozbieżność W1/W2.** Analiza DEV-02A i warunki DEV-02C przygotowane. DEV-02B usunął błąd dopasowania dowodu. Korekta modelu bez wymiany może nadal pozostawić inny termin w W1 i W2. Zalecam przyjąć analizę oraz ograniczoną poprawkę, wstrzymać integrację katalogu i rozstrzygnąć D1 poniżej. DEV-03 nie rozpoczęto.

## Rewizje i granice dowodów

Repozytorium [matti0504-sketch/Bike-service](https://github.com/matti0504-sketch/Bike-service). Zweryfikowany lokalnie i zdalnie [checkpoint DEV-01C](https://github.com/matti0504-sketch/Bike-service/commit/f734efe51ca22f74caeb77ba6aa18c0d165f88d1) na feature/dev-01c-reconstruction. HEAD f734efe51ca22f74caeb77ba6aa18c0d165f88d1 ma rodzica 1a65f279ae2b9f9c697d22895e7d2dda7fe15ef6. Public, rollback i generator są identyczne między tymi rewizjami. W tests zmienił się wyłącznie weryfikator wyników verify4.py. SHA256SUMS.CR4B zgodny dla 171 wpisów w źródłowym worktree.

- Gałąź feature/dev-02-service-engine utworzona bezpośrednio z f734efe. [Kod i nowe próby](https://github.com/matti0504-sketch/Bike-service/commit/df32e952e04e2fe68e0cdd54a3403d670036b75a) • df32e952e04e2fe68e0cdd54a3403d670036b75a.
- Końcowy checkpoint dokumentacyjny to commit dodający ten raport. Jego pełny SHA i adres po weryfikacji zdalnej zapisano w CHECKPOINT.txt pakietu, poza drzewem Git, aby uniknąć samoodwołania. Kod aplikacji nie zmienia się w tym commicie.
- Ścieżki względem candidate/dev-01c/. **SC/** oznacza public/service-core/, **UI** oznacza public/index.html kandydata, **E/** oznacza evidence/. Wiersze bez oznaczenia DEV-02 opierają się na zapisanych dowodach DEV-01C, w tym CR1.md, CR3.md, CR4.md, ADR-001.md, ADR-002.md, SC/ETAP-C.md, matrix.csv i logach. Odniesienie projektowe w recovery/dev-01b/evidence/BikeService-139.1-Service-Core-projekt-techniczny.html. Ocena dotyczy lokalnej implementacji W2. Test danych syntetycznych nie potwierdza prawdziwości zaleceń producenta.
- Pierwotne 87 przypadków pozostawiono bez zmian. 65 PASS, 1 FAIL, 21 BLOCKED, 0 niewykonanych. P0 60/1/18, P1 5/0/3 w tej samej kolejności. P07 P0 **FAIL z zatwierdzonym odstępstwem** zgodnie z bieżącą dyspozycją PM-00. W bazowym ADR-002 widnieje wcześniejszy projekt. P07-R osobno PASS 20/20 dla lokalnej pochodnej 138.0-RB1. Bezpośredni powrót do historycznego workera pozostaje niewspierany. P08 dopuszcza drugi alert w oknie awarii.

## DEV-02A • macierz różnicowa

10 wymagań zweryfikowanych w podanym zakresie, 2 wymagają dalszej weryfikacji, 3 częściowe. Nowego FAIL D1 nie doliczono do zamrożonej macierzy DEV-01C.

|Lp.|Wymaganie i status|Implementacja|Dowód, granica i działanie|
|---|---|---|---|
|1|Wspólny silnik terminów **IMPLEMENTED AND VERIFIED**|SC/evaluate.mjs – evaluate, SC/editor.mjs – assessment, SC/local.mjs – assessmentAt, UI – localService, SC/notification-policy.mjs – noticeItem|E/node.log E05, E10 i E/channels4.log. W2 odczytuje projekcję i wywołuje wspólną ocenę. W1 zachowuje thresholds w public/reminder-plan.js i awaryjne evalService w UI. Zachować rozdzielenie zgodności W1 i kontraktu W2.|
|2|Interwały h/km/d/m **IMPLEMENTED AND VERIFIED**|SC/units-calendar.mjs – toTicks, addMonths, localDay, firstCivilInstant. SC/evaluate.mjs – evaluateCounter, evaluateCalendar|E/node.log D01–D06, E05 i E/local_history_browser.log U06. Miesiąc reprezentuje month. Sprawdzono krótki miesiąc, rok przestępny, strefy i zmianę czasu. Wymagać jawnej jednostki.|
|3|ANY/ALL **IMPLEMENTED AND VERIFIED**|SC/evaluate.mjs – resolvePlan, evaluate, aggregateProgress|E/node.log E06–E08, E/channels4.log P03. Maksimum dla ANY, minimum dla ALL. Dolna i górna granica przy brakach, bez fałszywego zielonego statusu. Zachować testy niepełnych odczytów.|
|4|Statusy i ostrzeżenia **IMPLEMENTED AND VERIFIED**|SC/models.mjs – SERVICE_STATUS, SC/units-calendar.mjs – defaultWarning, SC/evaluate.mjs – stateFromRemaining|E/node.log E01–E04, E09, P02 i E/channels4.log E06–07. Cztery stany od bieżącego do przekroczonego, zero oznacza osiągnięcie, brak podstawy może dać null. Wyprzedzenie dostawy oddzielone od oceny. Nie zastępować progów domysłami.|
|5|Mały i pełny serwis zawieszenia **IMPLEMENTED AND VERIFIED**|UI – automaticTemplates, SC/editor.mjs – open i service, SC/migration-local.mjs – validateEvent|E/node.log H10–H11, E/cr_integration.log dwa zakresy z jednym kosztem, E/catalog4.log Z05. Oddzielne czynności widelca i dampera zależą od typu. Zweryfikowano rozdzielenie zakresów, wartości producenta pozostają w pkt 9.|
|6|Niezależne resetowanie **IMPLEMENTED AND VERIFIED**|SC/history-projection.mjs – recordEvent, assessHistory, SC/migration-local.mjs – updateHistory, shell|E/node.log H08, H10–H13, E/mount.log i E/notice_bridge.log P05. Potrzebne potwierdzone zakresy, bez domyślnego covers. Wymiana opony nie wykonuje Tubeless. Utrzymać rozdzielenie cykli.|
|7|Automatyczny dobór według modelu **PARTIAL**|UI – componentCatalog, catalogFill, verifiedFork, automaticTemplates, applyOhlinsInterval, applyMoreIntervals, showIntervals, zapis ok. 5357. SC/migration-local.mjs – shell|E/dev02/dev02_model.log **FAIL D1**. Heurystyka podpowiada 125 h, W2 zachowuje 200 h. Brak zatwierdzonego automatycznego stosowania katalogu. Decyzja PM-00 przed zmianą istniejących planów.|
|8|Własne interwały **IMPLEMENTED AND VERIFIED**|SC/local.mjs – previewInterval, effectiveConditions, SC/evaluate.mjs – resolvePlan, SC/migration-local.mjs – apply, SC/legacy-138.mjs – adaptLegacyService|E/node.log U01, U03–04, U07, E/storage_browser.log U05, E/local_history_browser.log U06, E/dev02/catalog4.log Z08. Obsługa add/replace i przywracania. Zachować pierwszeństwo i kotwicę. Nie dowodzi to migracji do przyszłego katalogu.|
|9|Pochodzenie reguł i źródła **PARTIAL**|SC/evidence.mjs – APPROVED_EVIDENCE, evidenceFor, validSection, provenInterval, provenGuide. SC/local.mjs – sourceClass|E/dev02/node.log i catalog4.log, Z01–09 oraz DEV02-Z1–3. Dopasowanie i wycofanie dowodu przetestowano syntetycznie. Zbiór zatwierdzonych dowodów jest pusty. Wymaga dostarczenia zweryfikowanych dokumentów i metadanych.|
|10|Rowery analogowe i elektryczne **IMPLEMENTED – VERIFICATION REQUIRED**|UI – templates, readEquipment, showIntervals, editElectric. SC/migration-local.mjs – shell|E/dev02/dev02_electric.log, tests/storage_fixture.mjs, E/local_history_browser.log. Motor i bateria występują tylko w formularzu e-MTB. Brak pełnego dowodu cyklu zapisu, serwisu i przywrócenia obu tych podzespołów. Sprawdzić również zmianę typu przy aktywnych planach.|
|11|Korekta i wymiana podzespołów **IMPLEMENTED AND VERIFIED**|UI – resetReplacedServices, SC/migration-local.mjs – shell, priorMount, undoMount. SC/history-projection.mjs – removeEvent|E/dev02/catalog4.log H12 i E/mount.log. Korekta zachowuje egzemplarz, wymiana nadaje nowe ID. Cofnięcie wymaga potwierdzenia, późniejszy serwis pozostaje przy właściwym montażu. Zmiana wartości reguły jest osobnym problemem D1.|
|12|Historia, koszty, oryginalne odczyty **IMPLEMENTED AND VERIFIED**|SC/history-projection.mjs – startHistory, recordEvent, removeEvent, projectHistory. SC/migration-local.mjs – updateHistory, apply/removeCost, replay|E/node.log H02–06, H09, E/local_history_browser.log H01, H07, H14 i E/cr_integration.log. Korekty, wielowalutowe koszty, usunięcie kosztu i projekcja oddzielone od oryginału. Nie uzupełniać braków odczytem bieżącym.|
|13|Następna zmiana statusu **IMPLEMENTED AND VERIFIED**|SC/evaluate.mjs – evaluateCalendar, evaluate, SC/notification-policy.mjs – noticeItem, public/reminder-plan.js – next|E/node.log i E/worker4.log P11. Silnik zwraca najbliższą granicę warunku, oś czasu redukuje niezmienione wyniki agregatu. ANY +60 s, ALL +120 s, anulowanie null. Bez predykcji h/km, transport zastępczy.|
|14|Garaż, Harmonogram i powiadomienia **IMPLEMENTED – VERIFICATION REQUIRED**|UI – localService, checkServiceReminders, SC/notification-policy.mjs – noticeSnapshot, public/service-notices.js – core, public/service-notice-worker.js – localUpdate|E/channels4.log, notice_bridge.log, notice_calendar.log P01/P03/P05. Potwierdzono lokalną spójność dla sprawdzonych planów W2. Wyświetlenie symulowane. Trzy widoki mogą korzystać z jednakowo starego planu D1. Po decyzji sprawdzić zmianę modelu na wszystkich ekranach. P09–10 zablokowane.|
|15|Gotowość modelu do katalogu **PARTIAL**|SC/models.mjs – Condition, ServicePlan, ENGINE_VERSION. SC/migration-local.mjs – materialize, validateEvent. SC/storage-local.mjs – assemble, verify. SC/portable.mjs – kontrola autoApply|E/node.log Z04/Z07, E/dev02/node.log, E/adr001.log T17/T19. Model ma profil, plan, zakres, montaż, kotwicę i rewizję. Brak pełnej wersjonowanej tożsamości katalogowej. Pole evidenceRef nie upoważnia do importu dowodu. Wymagane warunki DEV-02C.|

## DEV-02B • ustalenia i decyzje

### D1 • rozbieżne plany po korekcie modelu • BLOCKED

Nowa próba w Chromium offline na źródłowym buildzie 6fe151c3c97cfc2c85b189f8b4567e6c498350aadcdc9732d97f30231454e3d4 oraz w DEV-02. Syntetyczny rower a z cfg-fork-full, bazą 90 h z 10.03.2025 i bez override. Po migracji edycja tego samego egzemplarza RockShox ZEB 2024 → FOX 36 2024 przez selektory producenta, rodziny i rocznika. Bez wymiany i bez wykonania serwisu.

|Moment|W1|Plan W2|Rewizja planu|
|---|---:|---:|---:|
|Przed edycją|200 h|2000 dziesiątych h|1|
|Po podglądzie 125 h i zapisie|125 h|2000 dziesiątych h|1|
|Po ponownym otwarciu|125 h|2000 dziesiątych h|1|

Kotwica pozostała 900 dziesiątych h. Różnica w progu wynosi 75 h. To wartości heurystyki, bez twierdzenia o faktycznych zaleceniach tych producentów. H12 bada tożsamość montażu i kotwice, nie sprawdza takiej zmiany progu. Brak dowodu utraty historii w tej próbie.

UI tworzy ponownie listę cfg-*, SC/editor.mjs delta przekazuje fields.services. SC/migration-local.mjs shell od ok. 334 tworzy nowy plan albo aktualizuje istniejący przy zmianie własnego interwału. Sama zmiana automatycznych godzin nie uruchamia tej aktualizacji. Bezwarunkowe zmienienie replay zmieniłoby wynik odtworzenia dawnych poleceń. SC/storage-local.mjs verify porównuje cały stan z assemble, więc groziłoby to projectionMismatch i zablokowaniem poprawnych wcześniej danych. Nie modyfikowano historycznej semantyki dziennika.

**Decyzja PM-00** – czy korekta modelu ma zachować dotychczasową regułę w obu formatach do osobnego zatwierdzenia propozycji, czy zapis formularza ma równocześnie zatwierdzać nowy próg? Rekomenduję pierwszą opcję przy autoApply=false. Wymaga uzgodnienia wersjonowanej operacji zmiany planu i postępowania z już rozbieżnymi zapisami. Nie przeliczać starych poleceń według nowych szablonów. Po zatwierdzeniu sprawdzić oba kierunki zmiany progu, stare kopie, restart, konflikt M08, override, wymianę i zgodność migawki, bez nowego cyklu przy samej korekcie.

### D2 • sprzeczny kod wariantu • naprawione

W teście lokalnym identyfikator Y przy nazwie Test X akceptował syntetyczny wpis wariantu X. Operator alternatywy zezwalał na użycie fragmentu nazwy mimo sprzecznego pola modelCode. SC/evidence.mjs wymaga teraz dokładnej zgodności, gdy pole istnieje. Brak pola w starszym sprzęcie zachowuje dotychczasowe dopasowanie pełnego tokenu. Pusta, błędna lub sprzeczna wartość nie daje potwierdzenia. W aplikacji nie było zatwierdzonych rekordów, więc próba wykazała podatność dopasowania na przyszłe dane, nie faktycznie wyświetlone błędne zalecenie produkcyjne. Bez modyfikacji danych użytkownika, planów, ADR-001/002, powłoki i usług.

### Dowody i powtarzalność

Linux, Node 24, Python z Playwright, Chromium 156 offline, syntetyczny profil. Z katalogu kandydata, CR_BUILD wskazuje bezwzględną ścieżkę rozpakowanego nowego buildu. Polecenia niezależne, ostatnie kończy się kodem 1.

```sh
node --test --test-isolation=none --test-name-pattern='DEV02|Z0[1-9]|legacy label' tests/{dev02,b,cr4}.test.mjs
python3 tests/catalog4.py
python3 tests/dev02_electric.py
python3 tests/dev02_model.py
```

- Nowe testy przed poprawką 1/3 PASS, Z1 i Z3 FAIL. Po zmianie 3/3 oraz cztery testy zależne, razem 7/7 PASS. E/dev02/node-before.log i node.log.
- Powtórzono tylko bezpośrednią regresję katalogowego dopasowania w Chromium z syntetycznymi wpisami. Z05, Z06, Z08, H12 PASS. E/dev02/catalog4.log.
- Nowa próba elektryczna PASS. Aktywny rower potwierdzony przed pomiarem, analog 0/0, elektryczny 1/1 dla kontrolek motor/battery. E/dev02/dev02_electric.log. Pierwszy odczyt przed otwarciem formularza zwrócił 0/0 dla obu i został odrzucony. W próbie D1 pierwsze sterowanie ukrytym polem zakończyło się timeoutem. Poprawiono procedurę na widoczne selektory. Wynik merytoryczny nadal FAIL, E/dev02/dev02_model.log.
- Nie ponawiano niezmienionego zestawu 73 testów, macierzy 87, regresji układu, ADR-001 ani ADR-002. Poprzednie wyniki 22/22 i 20/20 są historyczne. Brak środowisk S01–16 (Firestore i klient synchronizacji), M09 (częściowa synchronizacja), P09–10 (fizyczne urządzenia i PUSH), R02 (porównanie kont i synchronizacji), R03 (zainstalowana Android PWA). Nie używano usług produkcyjnych.
- Dwa niezależne katalogi z git archive df32e95 public build_local_139_1.py, generator build_local_139_1.py i cmp. Identyczny ZIP aplikacji 3 538 220 B, 29 plików. SHA-256 52c7fee3ecc506df86abee6970c281f627ff0a03403209bc0062f212e32d09d7. E/dev02/build.log. Manifest kandydata SHA256SUMS.DEV02, nadrzędny SHA256SUMS w archiwum. RELEASE.json i SHA256SUMS.CR4B opisują bazę DEV-01C.

## DEV-02C • proponowane warunki wejścia do DEV-03

Poniższe warunki wymagają uzgodnienia przed importem. Nie ustanawiają nowego schematu produkcyjnego.

1. **Tożsamość.** Wymagać trwałych ID producenta, modelu i wariantu wraz z relacjami, unikalnością i listą aliasów. Obecne componentCatalog i readEquipment operują głównie tekstem. variant.id i code w evidenceFor nie zastępują rejestru. Wymagać kodu i wszystkich cech rozstrzygających daną rodzinę, np. roku, generacji, rynku, sprężyny. Zero lub wiele trafień, konflikt lub brak obowiązkowej cechy wykluczają potwierdzenie.
2. **Kategorie i zakresy.** Zmapować odrębnie sloty fork, shock, drive, brake, tire, post, motor, battery oraz czynności dodatkowe, w tym milk. Nazwy i kategorie wizualne nie są kluczami. W templates motor i battery współdzielą etykietę grupy brakes. Oddzielić model od konkretnego mountId, a czynność od zakresu i egzemplarza. Potwierdzenie małego serwisu nie wynika z nazwy pełnego.
3. **Reguła.** Określić identyfikator i rewizję reguły, związek z wariantem, actionId, scopeId, planId, kotwicami i strefą IANA. Jeden do czterech efektywnych warunków o różnych ID i jednostkach, tryb ANY albo ALL. Używać h w dziesiątych godziny, km w milionowych km, d w dniach cywilnych i month w miesiącach kalendarzowych. Ostrzeżenie dla month w dniach. Dodatnie wartości interwału i kanoniczne ciągi cyfr zgodne z readTicks. Nie przyjmować niejednoznacznego m bez jawnego mapowania. Własne h całkowite, własne km do 100 000. Stosować istniejące validateConditions i defaultWarning.
4. **Dokumentacja i pochodzenie.** Dla potwierdzenia wymagać zatwierdzonego wpisu wydania, dokumentu, rewizji, sekcji, URL HTTPS, języka, daty kontroli i powiązania z wariantem oraz czynnością. validSection obecnie nie weryfikuje pełnego zestawu metadanych ani autorytetu domeny. Rozdzielić dowody progu, instrukcji, materiałów, momentów i części. provenGuide wymaga kompletności siedmiu języków. Nie przyjmować deklaracji z W1, kopii, etykiety Producent lub samego URL jako autoryzacji.
5. **Wersje i trwałość.** Rozdzielić wersję katalogu, schematu W2 (2), silnika (1), reguły i dokumentu. Zatwierdzić trwałe przypięcie wersji do planu i zachowanie historycznej wartości przy wycofaniu wpisu. Zdefiniować zgodność ze starszymi kopiami, kontrolę powtórnego odtworzenia, migrację i wycofanie. Obecnie validateEvent wymaga pustego evidenceRef dla zakresu. Nie rozszerzać znaczenia pola przez sam import.
6. **Pierwszeństwo i niewiadome.** Zachować override replace/add, tryb i niezależną obserwację km. Nieznane odczyty pozostają nieznane, brak dowodu daje najwyżej oszacowanie, brak warunku nie oznacza zera. Aktualizacja katalogu sama nie zmienia progu, kotwicy, historii, kosztu, instancji, cyklu ani potwierdzeń powiadomień. Wycofanie dowodu powinno obniżyć klasę źródła bez modyfikacji zapisu. Zachować autoApply=false.
7. **Bramka.** Przed dopuszczeniem integracji rozstrzygnąć D1, dostarczyć zatwierdzony słownik ID i dokumentów oraz przypadki dla sprzecznego kodu, wieloznaczności, wariantu nieznanego, wycofania dowodu, zmiany wersji z override i bez niego, M08, odtworzenia ADR-001 i kontrolowanego rollbacku ADR-002. Wymagać zgodności W1/W2 i wszystkich widoków po restarcie. Bez importu 139.2, R48/R49 lub Master 3.1 w DEV-02.

## Pliki i ograniczenia

Zmiany względem f734efe w candidate/dev-01c/ • public/service-core/evidence.mjs, check.sh (wybór manifestu), tests/dev02.test.mjs, tests/dev02_electric.py, tests/dev02_model.py, evidence/dev02/{build,catalog4,dev02_electric,dev02_model,node,node-before}.log, DEV-02-raport-techniczny.md, README.md, SHA256SUMS.DEV02. Bez zmian w głównym index.html, materiałach historycznych i gałęziach chronionych. Nie wykonano merge, deploy ani pilotażu. Raport nie stanowi zgody na integrację ani wydanie.
