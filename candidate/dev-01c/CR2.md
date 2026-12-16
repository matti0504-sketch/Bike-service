# C-R.2 • Trwały zapis lokalny i odzyskiwanie

**PASS w zakresie lokalnym, do decyzji nadzoru.** Zatwierdzony punkt wejścia
`0541768eba4482d6cae1f084d42a82e58f2a04b8`. Rewizja przetestowanej implementacji
`adef13686843787c8bafd9394ecea9eb30e6987c`. Nie uruchomiono integracji UI.

## Pochodzenie

[Raport 11 ścieżek](CR1.md) rozróżnia oryginalny etap B i rekonstrukcję.
Podstawą są sekcje 4–6 projektu technicznego 139.1, raport przekazania,
raporty A/B i instrukcja PM-00. [SHA256SUMS.CR2](SHA256SUMS.CR2) obejmuje
nowe pliki oraz bieżącą wersję check.sh. Wcześniejsze manifesty pozostają w Git.

| Plik | Rola |
|---|---|
| [storage-local.mjs](public/service-core/storage-local.mjs) | Nowy magazyn W2, blokada, dziennik, weryfikacja i odzyskiwanie |
| [migration-local.mjs](public/service-core/migration-local.mjs) | Nowe mapowanie W1 i składanie stanu przez legacy-138, history-projection oraz evaluate |
| [storage_fixture.mjs](tests/storage_fixture.mjs) | Dwa syntetyczne rowery, fotografie, ustawienia, historia i koszty PLN/EUR w strukturze 138.0 |
| [migration.test.mjs](tests/migration.test.mjs) | Kontrakt migracji i zależności historii, także na przykładowym garażu B |
| [storage_browser.py](tests/storage_browser.py) | Chromium z katalogiem profilu na dysku, obsługa lokalnych plików bez serwera i bez sieci |
| [check.sh](check.sh) | Zbiorcze uruchomienie na przyszłość, odrębne sumy dla nowych modułów |

Nie zmieniono history-projection, legacy-138, evaluate ani pozostałych modułów B.
Oryginalny W1 nadal odpowiada za garaż, odczyty, zdjęcia, koszty i preferencje.
Warstwa C-R.2 nie ma ścieżki wysyłania do sieci. autoApply pozostaje false.

## Kontrakt i granice transakcji

1. `localStore(uid,currentUid)` przyjmuje null dla gościa lub dokładny UID i funkcję
   zwracającą aktywny profil. Oddzielne bazy i blokady dla profili. Przy braku
   Web Locks lub Web Crypto zapis nie rusza. Zmiana profilu zatrzymuje dostęp.
   To izolacja aplikacyjna w obrębie jednego origin. Sesję uwierzytelnia wywołujący.
2. `preview(timeZone)` działa bez zapisu. Raportuje m.in. niepowiązane kotwice,
   brak pomiarów, lokalne ID i rozbieżności cyklu km. `migrate` wymaga ID operacji,
   prawidłowej i jawnie potwierdzonej strefy. Najpierw utrwala surowy tekst
   garażu W1, jego preferencje, lokalne opcje odległości i wyprzedzenia oraz
   informację o włączeniu synchronizacji. Oryginalny profil i jego stan synchronizacji
   pozostają w localStorage. Kopia nie służy archiwizacji subskrypcji ani poświadczeń.
   Kopia migracji i jej druga instancja mają wspólny odcisk SHA-256.
3. `materialize` wywołuje adapter B dla każdego planu. Powiązania wykonania
   wynikają z ID, bez zgadywania po nazwie. Stare wykonania bez km pozostają
   bez km. Zgodny cycle kotwiczy osobną obserwację, niezgodny zachowuje
   zapis do decyzji. Odczyty i historię przelicza moduł C-R.1. Zapisany stan
   można odtworzyć z kopii i kolejnych poleceń. Przy odczycie porównywane
   są odtworzone projekcje i cała migawka. Brakujące dane nie stają się zerami.
4. `commit` wymaga właściciela, ID operacji oraz oczekiwanej rewizji.
   Polecenia obejmują strefę, wpisy i wycofania historii, ustawienia h/d,
   dodatkowe km i plany W2. W1 zachowuje zgodne pola. Serwis bez odczytu h
   może pozostać wyłącznie w W2 wraz ze swoim kosztem. Niepewna korekta
   historycznej podstawy lub usunięcie jedynej wymaganej kotwicy W1
   blokuje zmianę do wyjaśnienia. Powtórzenie tego samego zatwierdzonego
   polecenia z tym samym ID nie dopisuje kosztu ani rewizji.
5. Rekordy schematu 2 mają klucz z rodzaju, roweru i ID, rewizję migawki,
   ID operacji oraz znacznik usunięcia. Usunięty rekord ma puste dane,
   poprzednie wersje pozostają w historii. Czas serwera jest null w trybie
   lokalnym. Obowiązuje limit 60 000 bajtów na rekord, maksymalnie cztery
   jednostki planu, walidacja odczytów, identyfikatorów i powiązań.
   Nieznany schemat głównej migawki pozostaje nienadpisany i odłożony do kontroli.
6. Web Lock serializuje współpracujące karty. Najpierw osobna transakcja IDB
   zatwierdza intencję z odciskami W1 przed/po i proponowanym W2. Zmiana
   W1 używa pojedynczego setItem. Następna transakcja IDB z durability=strict
   zatwierdza razem head, sumę kontrolną, ostatnią poprawną kopię i usunięcie
   intencji. Sukces następuje po oncomplete. W1 i IDB nie mają wspólnej
   transakcji sprzętowej. Dopóki istnieje intencja, zwykły odczyt W2 jest zablokowany.
7. `resume` porównuje rzeczywisty W1 ze stanem przed i po. Odpowiednio ponawia
   zapis lub tylko finalizuje W2. Trzeci stan wymaga decyzji właściciela.
   `recovery` udostępnia lokalnie kopię, intencję i nowszy W1 do porównania.
   `cancelPending` wymaga potwierdzenia skrótu i niezmienionego W1. Zachowuje
   intencję pod skrótem do odzyskania przez `abandoned`. Zmiana W1 już zapisana
   wymaga wznowienia. Nie cofa się jej automatycznie.
8. `repair` przyjmuje tylko migawkę zgodną z lokalnie zatwierdzonym odciskiem,
   aktywnym profilem, schematem, odtworzonym stanem i aktualnym W1. Kopia
   nie może sama sobie nadać zaufania przez przeliczenie własnej sumy.
   Uszkodzenie obu kopii lub utrata całej bazy wymaga odrębnego odzyskiwania.
   To mechanizm lokalny. Przenośny eksport i import należą do C-R.3.

## Dowody

Polecenia z katalogu candidate/dev-01c w Node 24.22.3 i Chromium 156.0.8078.79.
Pełnego check.sh, poprzednich zestawów bazowych ani audytów nie uruchamiano.

- `node --test --test-isolation=none tests/migration.test.mjs` — 11/11 PASS.
  E10, H06 i U07 oraz m.in. odtworzenie i cofnięcie serwisu, zmiana kolejności
  jazdy, odczyt oryginalny i projekcja, odrębność rowerów, montaż, ALL,
  nieznane km, przechowanie dawnych ID, odrzucenie błędnych i nadmiarowych danych.
- `python3 -u tests/storage_browser.py` — 13 grup kontroli PASS w rzeczywistym
  IndexedDB. Zewnętrzny sandbox blokował wcześniej start Chromium, dlatego
  użyto odrębnego procesu z tymczasowym profilem, offline i zablokowanymi SW.
  Po przerwaniu operacji przeglądarkę zamykano i ponownie uruchamiano
  z tym samym katalogiem. Nie symulowano fizycznego zaniku zasilania.
- `sha256sum -c SHA256SUMS.CR2` — sześć plików zgodnych. Kontrola składni
  JS i skryptu powłoki bez błędów. Skan zmian bez dopasowań wzorców sekretów.

| Scenariusz | Faktyczny zakres | Stan |
|---|---|---|
| M01 | Próba bez zapisu, kopia, dwie migracje, dwa rowery, zdjęcia, waluty, ustawienia i ponowny start | PASS |
| M02 | Wstrzyknięte QuotaExceededError przed kopią, intencją i finalizacją. Oddzielnie rzeczywisty limit IDB ustawiony przez Chromium oraz zapełnienie localStorage. W1 dostępny, po zwolnieniu miejsca zapis wznowiony | PASS |
| M03 | Stop po intencji, po zmianie W1 przez abort transakcji IDB i po zakończeniu. Po restarcie jeden wpis i jeden koszt 22,50 EUR | PASS |
| M04 | Dwie karty, odrzucona przestarzała rewizja, jawne ponowienie po odczycie, niezależna zmiana W1. W dodatkowym wyścigu równoczesnych zapisów zatwierdzono jeden | PASS |
| M05 | Plik W1 i otwarcie w oryginalnym 138.0 wymagają eksportu | NIEWYKONANY |
| M06 | Sprawdzono tylko naprawę lokalną, w tym brakujące pole, błędną sumę, obcy profil i podmieniony schemat. Brak pełnego cyklu wymiany pliku | NIEWYKONANY |
| M07 | Zastępowanie garażu plikiem W1 wymaga warstwy importu | NIEWYKONANY |
| M08 | Próba późniejszej zmiany W1 zabezpieczyła jazdę i koszt przed starym odtworzeniem. Nie wykonano przejścia przez interfejs 138.0 | NIEWYKONANY |
| M09 | Brak pilotażu synchronizacji i wysyłki. Lokalny test anulowania i wznowienia nie pokrywa tego scenariusza | NIEWYKONANY |

Dodatkowo w Chromium potwierdzono D07 i U05, separację gościa i dwóch UID,
odrzucenie operacji po zmianie profilu, awarię po zapisie części żądań
transakcji, przywrócenie z drugiej kopii migracji, usunięcie z pozostawieniem
rewizji oraz zachowanie nieznanego schematu. W trakcie prac walidator początkowo
odrzucał też dozwolone autoApply=false. Poprawiono to przed końcowym przebiegiem.

[Macierz](matrix.csv) zawiera 9 nowych wyników P0, łącznie 25 PASS i 62 NIEWYKONANY.
Grupy kontrolne i liczby scenariuszy nie sumują się bezpośrednio.

## Ryzyka i granica odbioru

- Starszy klient W1 nie respektuje Web Locks. Kontrole przed zapisem i po nim
  wykrywają zmiany widoczne w tych punktach. localStorage nie udostępnia
  atomowego porównania i zapisu pomiędzy niezależnymi aplikacjami. Konfliktów
  nie scala się automatycznie. Przed integracją UI potrzebny jest wybór wersji.
- Pełne migawki i odtwarzanie dziennika zwiększają koszt miejsca i czasu
  dla dużych historii. Nie badano limitów wydajności ani trwałości po wyczyszczeniu
  danych witryny. Kopie w jednym origin nie zastępują kopii poza urządzeniem.
- Zakres testów to Chromium na Linuksie i dane syntetyczne. Bez Firebase,
  aktywnego PUSH, Androida, integracji UI i pełnej regresji. C-R.3 wstrzymany.
