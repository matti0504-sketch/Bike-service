# C-R.1 • Historia i projekcje serwisowe

**PASS w zakresie modułu.** Nadzór zatwierdził zamknięcie C-R.1. Kod oraz testy z rewizji
`7662d8a741d9e2716fe2d1d41b5e1613b3a79ecb` są nową rekonstrukcją.
Punkt wejścia to zatwierdzony C-R.0 `1e49834b75fe974f308df66b08df5bed7d38e531`.

## Raport 11 ścieżek po C-R.3

Wykaz pochodzi z [raportu przekazania](../../recovery/dev-01b/evidence/Codex-raport-przekazania-2026-12-15.md).
W katalogu evidence źródłem reguł jest rozdział 4 projektu technicznego
Service Core 139.1. Raporty A/B określają silnik i integrację lokalną.
Przed pracami istniały trzy odpowiedniki B. Brakowało ośmiu ścieżek.
Żadna z jedenastu wersji historycznego C nie została odzyskana.

| Ścieżka z raportu | Stan B | Decyzja |
|---|---|---|
| index.html | istnieje | [powłoka B z edytorami C-R.3](public/index.html) |
| build_local_139_1.py | brak | [odtworzony build offline](build_local_139_1.py) |
| service-core/history-projection.mjs | brak | C-R.1, [nowy moduł](public/service-core/history-projection.mjs) |
| service-core/storage-local.mjs | brak | [C-R.2 oraz archiwa i odzysk importu C-R.3](public/service-core/storage-local.mjs) |
| service-core/legacy-138.mjs | istnieje | bez zmian, wywoływany przez [migrację C-R.2](public/service-core/migration-local.mjs) |
| service-core/local.mjs | istnieje | [B udostępnia warunki podglądu edytorowi C-R.3](public/service-core/local.mjs) |
| tests/service_history.mjs | brak | C-R.1, [nowe testy](tests/service_history.mjs) |
| tests/local_history_browser.py | brak | [C-R.3, historia i interwały](tests/local_history_browser.py) |
| tests/browser_i18n.py | brak | [C-R.3, 98 kontroli układu](tests/browser_i18n.py) |
| tests/local_service_core.py | brak | [C-R.3, eksport i import, blokada M08](tests/local_service_core.py) |
| service-core/ETAP-C.md | brak | [nowa dokumentacja kontraktu C-R.3](public/service-core/ETAP-C.md) |

Nowy moduł migracji rozdziela mapowanie danych od operacji na magazynie.
Nie jest dwunastą historyczną ścieżką. [Wyniki C-R.2](CR2.md).

## Kontrakt lokalny

- `startHistory` przyjmuje profil, rower, odczyt obejmujący już przekazane jazdy i opcjonalne źródła.
  Jednostki B to ciągi całkowite w 0,1 h i 0,000001 km. Dla każdej jednostki
  stała licznika równa się odczytowi początkowemu minus suma tych jazd.
- `recordEvent` przyjmuje pełną wersję jazdy, serwisu lub montażu i oczekiwaną
  rewizję (0 przy dodaniu). Korekty dopisują wersję. Nie podawać wyliczonych
  odczytów jako oryginałów. Nowy serwis wymaga wskazania rzeczywistych zakresów
  z confirmed=true. Plan, czynność, zakres i egzemplarz muszą pasować.
  Identyfikatory są stabilne w obrębie profilu i roweru. Wpisy bez egzemplarza
  dotyczą planu roweru. Nawet przy dwóch wykonanych zakresach koszt i waluta
  pozostają w jednym zdarzeniu. Rewizje dowodu i planu, metoda i notatki
  pozostają w migawce zdarzenia. Brak reguły automatycznego covers, autoApply=false.
- `removeEvent` dopisuje wersję usuniętą. Cofnięcie montażu wymaga potwierdzenia
  wynikowego egzemplarza lub jawnego null dla pustego slotu. Poprzednie wersje
  pozostają w revisions. Usunięcie kosztu to korekta samego pola cost.
- `projectHistory` zwraca odłączone kopie najnowszych aktywnych wpisów.
  Powtórzone identyczne rewizje liczy raz. Konflikt, luka lub obcy właściciel
  przerywa obliczenie. Kolejność wyznaczają data cywilna, zapisany porządek
  i ID. Dla legacy bez porządku, tak jak w 138.0, godziny uwzględniają
  tylko ściśle wcześniejszy czas w ID z tego samego dnia. Przy niepewnej
  kolejności kilometry są nieznane.
- Dla serwisu lub montażu stała to potwierdzony odczyt minus wcześniejsze
  jazdy w chwili zapisu. Projekcja dodaje ich aktualną sumę. Zmiana daty
  lub porządku przelicza obie stałe, korekta jednego odczytu tylko jego stałą.
  Zmiana kosztu nie przelicza podstaw. Brak danej nie staje się zerem
  ani bieżącym odczytem. Użycie i terminy liczy niezmieniony evaluate z B.
- `assessHistory` wymaga jawnego czasu oceny, planu i właściciela.
  Po wycofaniu serwisu wybiera poprzednią właściwą czynność.
  Tylko warunek oznaczony startAtMount=true może skorzystać z montażu
  przy braku wykonania. Wywołujący odpowiada za udokumentowanie tej reguły
  lub potwierdzenia. Bez podstawy ocena pozostaje niepełna.

## Dowody i ograniczenia na koniec C-R.1

Z katalogu candidate/dev-01c w Node 24.22.3 wykonano
`node --test --test-isolation=none tests/service_history.mjs`.
Końcowy wynik 27 PASS, 0 FAIL, 0 pominiętych. Kontrola składni modułu,
testów i check.sh bez błędów. SHA256SUMS.CR1 uzupełnia manifest 18 plików B.
check.sh sprawdza nowy moduł oddzielnie i obejmuje zestaw C-R.1 przy przyszłym
pełnym uruchomieniu. W tym etapie nie uruchamiano zestawu bazowego ani przeglądarki.

[Macierz](matrix.csv) ma 16 PASS (D01–D03, E01–E05, H02–H05, H08–H10, H13).
Każdy wynik wskazuje test o tym samym ID. Pozostałe 11 testów kontraktu
obejmuje m.in. konflikty, korekty, nieznane odczyty, izolację i zgodność z B.
71 scenariuszy ma nadal status NIEWYKONANY. Próbki zachowania w module
nie zaliczają formularzy, migracji, eksportu ani H11 z rzeczywistym covers.

W izolacji uruchomienie procesu potomnego H04 zwróciło EPERM lub pusty wynik.
Końcowy przebieg wykonano poza tą izolacją. H04 odtwarza stan z JSON
w trzech nowych procesach Node, bez IndexedDB. Test korekty ujawnił
różnicę po serializacji opcjonalnego pola źródeł. Puste źródła są teraz
reprezentowane przez pusty obiekt. Test celowany i pełny zestaw C-R.1 przeszły.

Stan jest przekazywany w pamięci. To nie jest importer niezaufanych kopii,
migracja W1, osobna obserwacja km od włączenia ani zapis W2. Otwarte pozostają
integracja edytorów, operacje trwałe, połączenie z rzeczywistymi profilami
i weryfikacja rzeczywistej relacji covers po otrzymaniu dowodu. Bez zmian UI,
katalogu, synchronizacji, PUSH i usług. Kolejna warstwa została opisana w CR2.md.
