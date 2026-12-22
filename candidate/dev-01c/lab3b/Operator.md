# LAB • stanowisko i granice skryptów

Preflight zdalny BLOCKED. Bez skonfigurowanego konta, SDK Cloudflare, zdalnego adaptera lub sekretów. Skrypty zarządzania generują wyłącznie żądania do przeglądu offline. Nie mają ścieżki wysłania, nawet po poprawnym preflight. Tworzenie i usuwanie w tej wersji wykonuje się tylko w lokalnym emulatorze przez utworzenie i dispose osobnej instancji. Nie podłączaj prawdziwej bazy. Nie uruchamiaj kodu testowego jako publicznego Workera.

## Powtarzalna próba lokalna

W candidate/dev-01c/lab3b na Linux x86_64, Node 24.22.3, npm 11.19.1, Python 3. Zastosowano istniejące środowisko FINAL-PREP i jego lockfile. Na nowym stanowisku zainstaluj je w pustym katalogu. Potrzebny loopback.

```bash
export FP_LAB="$(mktemp -d)"
cp ../fp/package*.json "$FP_LAB/"
npm ci --prefix "$FP_LAB" --ignore-scripts --no-audit --no-fund
python3 -B gate.py
python3 -B negative.py
node local.mjs
node local.mjs --synthetic
python3 -B report.py
```

Ostatnie polecenie sprawdza dowody dołączone do pakietu i generuje ich wykaz SHA-256 na stdout. Porównaj z results.txt. Nowe logi kieruj poza repozytorium. Czas, identyfikatory oraz metryki mogą się różnić. Worker powstaje w pamięci, używa tylko LAB_DB i jednorazowych danych testowych. Pierwszy zapis inicjuje znacznik po kontroli pustego lokalnego katalogu tabel. W tej próbie wyłącznie proces operatora konstruuje wiązanie. Rzeczywisty identyfikator Cloudflare nie jest dostępny. L07 przeprowadzono przed poprawną migracją na tym samym wejściu. Po każdej zmianie kontrolowane wycofanie w lokalnej bazie, bez przenoszenia procedury na infrastrukturę. L09 eksportuje wyłącznie tabelę syntetyczną device, indeksy i schemat przed próbą L10. Nie jest to pełny eksport zarządzanej D1. Przerwij proces przy błędzie, nie ponawiaj automatycznie.

## Przegląd operacji bez połączenia

- Metadane wejściowe według negative.py (before). Używaj jedynie lokalnych, zanonimizowanych metadanych w prywatnym katalogu 0700. Pola subscriptions, secretNames, firebase i vercel opisują zakres konfiguracji albo jego skrót. Nigdy nie wprowadzaj wartości sekretów ani rzeczywistych rekordów. Zmiana licznika bieżących danych nie jest zmianą konfiguracji. Brak źródła uniemożliwia porównanie.
- python3 -B gate.py inventory BEFORE.json wypisuje tylko skróty. python3 -B gate.py compare BEFORE.json AFTER.json wykazuje zmienione sekcje. Dane wejściowe wymagają niezależnego potwierdzenia. Porównanie deklaracji nie uwierzytelnia pochodzenia.
- python3 -B lifecycle.py ACTION OBSERVED.json CONSENT.json PRIVATE generuje kolejno create-db, create-worker, run, remove-worker, remove-db, revoke (ostatnia tylko dla jednego tymczasowego uprawnienia). Wzór struktury i negatywy w negative.py. Nie używać fikcyjnych danych jako dowodu dostępu. Każdy krok wymaga nowej obserwacji do 300 sekund, pliku zgody zawierającego tablicę z nazwą kroku i pełnymi identyfikatorami wg approve, zgodnego łańcucha oraz braku PRIVATE/STOP. Brak nadpisywania pokwitowań. Utworzenie pliku STOP zatrzymuje nowe kroki kompilatora, nie odcina działającej usługi. Do usuwania wymagane też zgodne export.json i exportSHA. Pokwitowanie potwierdza przygotowanie żądania, nie wykonanie.
- Nazwa dev-04-lab-UUIDv4. Osobno potwierdzić konto, nieobecność nazwy i UUID próby przed utworzeniem. Po otrzymaniu ID nowej D1 wymagany ponowny odczyt zasobu, zgodność pełnego UUID z pokwitowaniem utworzenia i wykluczenie wszystkich wcześniejszych baz. Znacznik run + UUID wymaga uprzednio zatwierdzonej bezpiecznej inicjalizacji na pustym zasobie. Jeżeli nie ma sposobu zapewnienia obu kontroli przy pierwszym zapisie, STOP. Dla każdej następnej mutacji również zweryfikować znacznik, wersję, rzeczywisty binding, brak tras, wersji podglądowych, innych wejść, sekretów i Cron. Nie usuwać po nazwie. Brak atomowego przypisania celu i ryzyko zmiany zasobu od odczytu oznaczają STOP.
- Warunek prywatnego wywołania niepotwierdzony. Rozważany prywatny Service Binding RPC wymaga zaufanego wywołującego. Nie wolno użyć istniejącego Workera ani utworzyć drugiego. Sam workers_dev=false nie wyłącza adresów podglądu. Lokalny dispatchFetch z syntetycznym D1 nie potwierdza zdalnej ścieżki. Zabronione publiczne wywołanie migracji nawet z nagłówkiem, zastąpienie batch przez REST/CLI oraz tworzenie zasobów w celu sprawdzenia dostępności.
- Minimalny zakres do sprawdzenia to odczyt planu, wykorzystania i metadanych D1, wersji, tras i triggerów. Tylko jeśli izolacja i koszt potwierdzone, osobno D1 Edit oraz Workers Scripts Edit ograniczone do LAB i usuwania własnych zasobów. Bez dodatkowych uprawnień do stref, kluczy, danych istniejących usług lub edycji planu. Jeśli uprawnienia obejmują całość konta zamiast izolowanego LAB, STOP.
- Przed krokiem zarezerwować najgorszy koszt łącznie z błędami, indeksami, eksportem i sprzątaniem. Użyć poprawek na opóźnienie metryk oraz równoległy ruch konta. Brak twardego ograniczenia lub niepewność 0 USD oznaczają STOP. Maksima w gate.py. 23 h to konserwatywne zamknięcie automatycznych kroków, nie mechanizm TTL. Zaplanować wcześniej operatora sprzątania z alarmami po 20 i 22 h i zakończyć przed 23 h. Nie rozpoczynać bez gwarancji usunięcia do 24 h. Nie uruchamiać Cron.
- Awaria, nieoczekiwany ruch, obcy identyfikator, drift, brak ACK lub możliwości rozliczenia wywołań → zatrzymać kolejne kroki, zachować ślady i przekazać nadzorowi. Bez automatycznego retry. Po odcięciu rozliczyć operacje w toku i wynik opóźnionych zapisów. Zabezpieczyć eksport i dowody przed usunięciem. Zweryfikować pełne identyfikatory, znacznik i wersję jeszcze raz, zamknąć Workera, potwierdzić brak, zamknąć D1, potwierdzić brak, unieważnić wyłącznie przydzielone tymczasowo uprawnienie. Porównać metadane przed i po, sprawdzić ostateczny billing oraz czas. Przy rozbieżności lub utracie kontroli eskalować do operatora awaryjnego, bez samodzielnego usuwania niepewnego celu.
