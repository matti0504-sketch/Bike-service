# DEV-03A–E • przekazanie do nadzoru technicznego

**WIP.** Rekomenduję niezależny odbiór lokalnej integracji i procedury konsolidacji. Pełny katalog i dowody producentów pozostają otwarte. Bez autoryzacji produkcyjnej.

## Checkpointy

Na feature/dev-03-component-database wykorzystano istniejący ref z 360b4e4dbb2e795f9f6815b11670d0c3908a427e. Odrębny worktree w stanie detached HEAD, zapisy HEAD do istniejącego refa, bez jego ponownego tworzenia. Brak workflow i aktywnego pre-push w repozytorium. Po każdym zapisie sprawdzono fetch i ls-remote.

- A bb50e9bc961fb9bafc4b42f72d52a3904d5a67c5 • wyciągi ze źródeł, wstępna inwentaryzacja.
- B/C a3e60a22f5c1a24dfabfd1fcaa2694dac1f0f80a • skorygowano wstępną kwalifikację Quality A. Dostępne są trzy JSON w Git, brak kompletnego Master. Kompilator, mapa ID, kontrola pochodzenia i konflikty.
- D 7b09e3740b454e17ff868bdbbfc648ecd288ee59 • kod testowany, integracja i testy.
- E • dokumentacja, manifesty i dowody. SHA w CHECKPOINT.txt pakietu po zapisie. Wykaz plików w CHANGES.DEV03.txt.

## Dane i ograniczenia

17 wystąpień słownika w migawkach Git, cztery unikalne treści z 113, 190, 208 i 218 pozycjami. Odjęto 511 identycznych powtórzeń pozycji. 34 marki, 218 pozycji rodzin, 3 warianty z jawnym kodem, 4 aliasy. Nie potwierdzono odrębności wszystkich generacji. Nakładka Quality A zawiera 755 historycznych ID kontroli. Lista spraw zachowuje 11 reguł, 3 kandydatów zestawów i 7 parametrów. Wszystkie 21 spraw pozostają zablokowane. W tym rozbieżności zakresów ZEB, Reverb, Vivid Coil, łańcucha Eagle oraz urządzeń Bafang. Nie przypisano arbitralnie wariantu ani wartości spoza źródeł.

Łącznie 23 wpisy reguł, w tym 12 lokalnych szacunków z wybranych szablonów B i 11 zablokowanych reguł Quality A. 12 unikalnych URL z listy spraw, zero technicznie zweryfikowanych i zero zatwierdzonych reguł. Próby odczytu zakończyły się odmową proxy CONNECT 403. Wymagane dokumenty i decyzje opiekuna danych. Brak pełnego Master, 139.2, R48/R49 i innych materiałów z [listy 11 pozycji](DEV-03-brakujace-materialy.md). Właściciel danych powinien dostarczyć oryginały z manifestami. Zawartość DEV-01B rev4 nie została ponownie sprawdzona. Brak podstaw do uruchomienia badawczego v1.5.

[Metryki i metoda](DEV-03-raport-jakosci-katalogu.md) · [Źródła](DEV-03-rejestr-zrodel.json) · [Konflikty](DEV-03-rejestr-konfliktow.json) · [Mapa](DEV-03-mapa-identyfikatorow.json) · [Dokumenty i reguły badawcze](catalogue/research.json).

## DEV-02C i integracja

[Kontrakt, kategorie, wersjonowanie i blokady](DEV-03-kontrakt-integracji.md). Identyfikatory są lokalne. Kod DU przy wybranym modelu jest zapisywany w obu projekcjach. Dostępny filtr i pole własne. Brak rodzin tire i battery. Brak pełnych danych generacji, rynku oraz dokumentacji warsztatowej. Przed kolejnym importem PM-00 powinien zatwierdzić mapę, zasady trwałości identyfikatorów i obsługę wieloznaczności.

D1, D2 i autoApply=false zachowane. Szacunki godzinowe wiążą zgodne propozycje B z wydaniem. Wycofanie szacunku usuwa powiązanie. Ilość godzin może nadal pochodzić z niezależnej dotychczasowej heurystyki. Zapis planV1 wymaga zgody, kontroli wersji i niezmienionego stanu. Brak zmian evaluate, reconcilePlansV1, historii i mechanizmów chmury. Bez konwersji nieprzedstawialnych planów do W1. Materiałów badawczych nie publikowano w public. Nie przetestowano realnego procesu wycofania formalnie zatwierdzonego dokumentu, ponieważ takich wpisów nie ma. Testy statusów dowodu są syntetyczne.

## Wyniki i odtworzenie

[Macierz DEV-03](DEV-03-macierz-testow.csv) zawiera 41 PASS, 0 FAIL, 1 BLOCKED (źródła), 2 NOT RUN (formalna decyzja i produkcja). Pozycje zbiorcze i szczegółowe częściowo pokrywają się. Procedury w README.md i tests/dev03.sh. Dowody w evidence/dev03. Wstępny błąd revisionConflict poprawiono przed D, opis w TEST_REPORT.md.

- Node 24.22.3, 84/84, w tym D2 i pięć nowych testów. D1-R01–23 zaliczone lokalnie. Prawdziwy Chromium 156 na Linuxie, dane syntetyczne, IndexedDB i localStorage. Dwa wydania, drugie kontrolnie bez reguł, dwie karty, odrzucony stary zapis, powrót i replay. Zachowane kotwice, koszty, wymiany, historia, zgodność Garażu, Harmonogramu i lokalnej migawki.
- ADR-001 T01–22 lokalnie, T20–21 obejmują transfer i konflikt M05–08. Logowanie i stan chmury symulowane. M08 z rzeczywistym klientem lokalnym 138.0. ADR-002 P07-R RB01–20 zaliczone z Service Workerem, restartem i dwoma powrotami. RB1 wyłącznie w obsługiwanym profilu gościa. Historyczne P07 nadal FAIL z zatwierdzonym odstępstwem. Nie powtarzano całej macierzy 87 (65 PASS, 1 FAIL, 21 BLOCKED). Brak roszczeń o działanie fizycznego Androida, produkcyjnego PUSH, Firebase lub gwarancję jednokrotnego alertu.
- 1000 wywołań search dla kategorii motor i zapytania EP8 na 218 pozycjach dało 2000 trafień w 17,4 ms. Jeden przebieg bez renderowania pod równoległym obciążeniem. Formularz po 320 i 430 px w siedmiu językach. Bez ekstrapolacji na telefony.
- [Buildy i sumy](RELEASE_MANIFEST.md). Skan wzorców kluczy, tokenów, adresów kont i konfiguracji nie wykazał dopasowań w kodzie aplikacji, danych katalogu, nowych logach i buildach. Skan nie dowodzi braku wszystkich postaci danych osobowych. Użyto syntetycznych garaży. Nie zmieniano usług, głównego index.html ani materiałów recovery. Bez DEV-04, merge, pilotażu i wdrożenia.
