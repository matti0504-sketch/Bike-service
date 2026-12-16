# C-R.3 • zamknięty przez PM-00 wraz z ADR-001

[Regresja końcowa C-R.4](CR4.md) ma osobną bramkę FAIL. Wyniki wcześniejszych etapów poniżej dotyczą ich własnych rewizji.

# C-R.3B • ADR-001 • PASS lokalnie, do odbioru

Decyzja PM-00 usuwa ograniczenie architektoniczne C-R.3A.
[Zasady odzyskiwania](ADR-001.md) i [wyniki T01–T22](TEST_REPORT.md).
Pełna kopia i osobne potwierdzenie działają na świeżym profilu gościa.
Zachowano rejestr lokalny i import W1. Sprawdzono blokadę pośredniej
wysyłki do chmury na atrapie. Nie uruchomiono usług.
Nadzór techniczny decyduje o zamknięciu C-R.3.

Zmiany obejmują public/index.html, public/service-core/{ETAP-C.md,
editor-text.mjs,editor.mjs,portable.mjs,storage-local.mjs}, check.sh,
tests/{adr001.py,local_service_core.py}, ADR-001.md, PROJECT_STATUS.md,
CHANGELOG.md, TODO.md, TEST_REPORT.md, README.md, CR3.md, matrix.csv
i SHA256SUMS.CR3B. Poniżej pozostają historyczne wyniki poprzednich bramek.

# DEV-01C • C-R.3A • WIP/BLOCKED

Nadzór zaakceptował wykonany zakres C-R.3 i zabezpieczenie zapisu przy
konflikcie. Bazą jest `d623876611e5f84ccd2d4702f531e47c789569c1`.
[Testowana rewizja](https://github.com/matti0504-sketch/Bike-service/commit/fb519a3833aa2469bc3d363a9894a951d8694fde)
obejmuje zmiany w kandydacie. C-R.4 nie rozpoczęto.

## M08 i odzyskiwanie

Po zapisie w 138.0 aplikacja wstrzymuje edycję i w ustawieniach pokazuje
zmienione rowery, liczniki, daty i wpisy. Zabezpiecza odczytany W1 oraz
ostatni zweryfikowany W2 w IndexedDB. Umożliwia pobranie obu plików.
Wznowienie dotyczy nowych jazd i wydatków dopisanych na początku historii
w formacie 138.0. Odtworzenie przez ten sam silnik musi dać identyczny
garaż W1 z zachowaniem powiązań i ustawień odległości. Wymagana jest
jawna zgoda przypisana do konkretnej pary stanów i epoki profilu.

Rozstrzygnięcie zapisuje wyłącznie W2 w jednej transakcji IndexedDB.
Zmiana W1 po podglądzie unieważnia zgodę. Po przerwaniu transakcji należy
odświeżyć widok i ponownie potwierdzić. Nie ma gwarancji atomowości między
magazynami. Nie używać jednocześnie starszego klienta. Edycja istniejącego
wpisu, usunięcie, niepełna podstawa i niezgodność projekcji zatrzymują
uzgodnienie. Zachować obie kopie i przekazać taki przypadek do wyjaśnienia.

## Montaż i niejednoznaczne odczyty

Historia pokazuje przed potwierdzeniem sprzęt wynikowy z dziennika
sprzed montażu. Wycofać można bieżącą wymianę o znanej podstawie.
Identyfikacja przebiega po profilu, rowerze, slocie i ID montażu.
Zachowane są wcześniejsze wersje, odczyty, poprzedni plan i osobny koszt
W1 z dotychczasowym ID i walutą. Oryginał pozostaje w operacji wymiany.
Przy zależnym serwisie, zmienionej rewizji planu lub niepewnym egzemplarzu
operacja zostaje odrzucona. Nie przenosimy serwisu na inny egzemplarz.
Brak wcześniejszej podstawy W1 skutkuje komunikatem i anulowaniem bez
zmian. Należy sprawdzić dane źródłowe w historii przed kolejną korektą.

## M06 i decyzja architektoniczna PM-00

Rozdział 5 projektu technicznego 139.1 wymaga sumy w manifeście,
walidacji, potwierdzenia profilu i zabezpieczenia stanu. Nie wskazuje
niezależnego mechanizmu uwierzytelnienia źródła na nowym urządzeniu.
Obowiązują osobne kontrole integralności SHA-256, zgodności właściciela,
pochodzenia z lokalnego rejestru wydań i zgody po podsumowaniu.
Odczyt weryfikuje schemat, dopuszczalne pola, identyfikatory, limity,
unikalność operacji i wynik odtworzenia modelu z rewizjami i projekcjami.
Import ponawia weryfikację i archiwizuje dotychczasowy stan.
Rejestr eksportów jest lokalnym źródłem zaufania przy założeniu
nienaruszonego magazynu przeglądarki. Nie zabezpiecza przed przejęciem urządzenia.

**Wniosek do PM-00.** Czy dopuścić niezależne potwierdzenie skrótu
konkretnej kopii, utrwalone przez właściciela w chwili eksportu w osobnym
zaufanym kanale, z ponowną weryfikacją właściciela na urządzeniu docelowym?
Decyzja powinna wskazać dopuszczalny kanał, sposób potwierdzenia tożsamości
dla UID i odrębną procedurę dla gościa. Bez tego sam skrót, pole w pliku,
plik towarzyszący z tego samego źródła i zgoda na zastąpienie danych nie
dowodzą pochodzenia. Przy utracie niezależnego potwierdzenia import pozostaje
zablokowany. Propozycja nie została aktywowana. Brak nowych usług i kluczy.

## Weryfikacja C-R.3A

Uruchomiono w Chromium offline trzy funkcje zestawu tests/recovery_3a.py
na rozpakowanym buildzie, oddzielnie w tymczasowych profilach. Polecenie
odtwarzające tylko ten zakres to `sh check.sh CR3A` w candidate/dev-01c.
Dwa buildy porównano poleceniem cmp. Wspólny SHA-256 ZIP
`3d24c5963794fcf3b19640e900e9d9834b7456ce8159891ab6bbda3d235e9e0c`.
Aktualny manifest to [SHA256SUMS.CR3A](SHA256SUMS.CR3A).

| Próba | Wynik |
|---|---|
| conflict, M08 | PASS. Po korekcie kosztu na 63 i jeździe 20 km w oryginalnym 138.0 sprawdzono dwa eksporty, anulowanie, abort zapisu head, restart, powtórzenie i następną jazdę do 1040 km. Zachowane poprzednie rewizje i kotwice. |
| Dalsze konflikty | PASS. Zmieniony odczyt zablokowany. Zmiana wydatku z 42 na 43 CHF po podglądzie wymagała kolejnej decyzji. |
| backup, M06 | PASS w profilu eksportującym. Sprawdzono anulowanie, odtworzenie, powrót do nowszej jazdy i pięć odrzuconych wariantów pliku, w tym przeliczoną sumę. |
| Świeży profil | Odrzucenie bez potwierdzenia pochodzenia przed i po migracji oraz przy obcym UID. Test zabezpieczenia PASS. Przenośne odtworzenie BLOCKED. |
| mount | PASS. Dwie kolejne wymiany opony, anulowanie i potwierdzenie, powrót do pierwszego montażu po restarcie, jedna pozycja 17 PLN, rewizje 1 i 2, Tubeless bez zmian. Zablokowano cofnięcie przy późniejszym serwisie i usunięcie serwisu bez podstawy W1. |
| Nowy interfejs | Panel konfliktu bez poziomego przepełnienia przy 320 px, testy dialogów i komunikatów PL. Kontrola statyczna 23 kluczy po 7 niepustych wersji. Bez powtórki pełnych testów układu. |

Macierz po zmianie dwóch wyników obejmuje 33 PASS i 54 NIEWYKONANY.
Przenośność pozostaje osobną blokadą bramki. Kryteria macierzy bez zmian.
Zmieniono public/index.html, public/service-core/{ETAP-C.md,editor-text.mjs,
editor.mjs,migration-local.mjs,storage-local.mjs}, tests/local_service_core.py,
check.sh, CR3.md, README.md, matrix.csv i główny PROJECT_STATUS.md.
Dodano tests/recovery_3a.py i SHA256SUMS.CR3A. Bez modyfikacji produkcji.

---


# Archiwum C-R.3 • Integracja 139.1 C-R • WIP/BLOCKED

Bazą jest zamknięty przez nadzór C-R.2 `58bc8bd7a608852e99f5d14c1c5db5115d257b08`.
[Kod i testy](https://github.com/matti0504-sketch/Bike-service/commit/d4a976968191fcb314e979fe3a0857f4082efbd3)
powstały na feature/dev-01c-reconstruction. Nadzór powinien ocenić blokadę
zapisu M08 przed zamknięciem etapu. Nie uruchomiono C-R.4.

## Pochodzenie i zakres

[Raport 11 ścieżek](CR1.md) obejmuje wszystkie odpowiedniki, w tym nowy
[opis kontraktu](public/service-core/ETAP-C.md). [Mapa powłoki](README.md)
pozostaje punktem odniesienia. [SHA256SUMS.CR3](SHA256SUMS.CR3) obejmuje
całe public, testy, narzędzia, dokumentację kandydata, macierz i zrzuty.

- Z B pochodzą public/index.html i public/service-core/local.mjs zmienione
  w C-R.3. Zachowano logo, zdjęcia, nawigację, paski postępu, przyciski,
  słowniki, pliki PWA, logikę kont i skrypty W1 PUSH. Brak kopiowania konfiguracji main.
- W public/service-core/ zachowano history-projection.mjs z C-R.1,
  adapter legacy-138.mjs i evaluate.mjs z B. Rozszerzono migration-local.mjs
  oraz storage-local.mjs z C-R.2. Nowe editor.mjs i editor-text.mjs
  obsługują formularze i siedem języków. Są to prace rekonstrukcyjne.
- Poprawiono mapowanie projekcji godzin na W1 hours. Test jazdy pierwotnie
  wykazał 100 zamiast 101 h po dopisaniu godziny. Po poprawce dodanie, edycja
  i usunięcie przejazdu przeszły w Chromium. Przeliczenia nie zastępują odczytów W2.
- Nowe build_local_139_1.py, tests/cr_browser.py, tests/cr_integration.py,
  tests/local_history_browser.py, tests/local_service_core.py i tests/browser_i18n.py.
  Zmieniono offline.py, check.sh, CR1.md, README.md, matrix.csv oraz PROJECT_STATUS.md.
  Dodano ten raport, manifest i [pięć obrazów](screens/).

## Powtórzenie lokalne

Python 3.12, Playwright, Chromium pod /usr/bin/chromium lub CHROMIUM_PATH,
Node 24. Uruchamiać z katalogu głównego repozytorium w oddzielnym profilu testowym.

```sh
cd candidate/dev-01c
work=$(mktemp -d)
python3 build_local_139_1.py "$work/a.zip"
python3 build_local_139_1.py "$work/b.zip"
cmp "$work/a.zip" "$work/b.zip"
export CR_BUILD="$work/public"
python3 -m zipfile -e "$work/a.zip" "$CR_BUILD"
python3 offline.py --interactive
```

Wymagany ekran dla trybu interaktywnego. offline.py przechwytuje ruch do
127.0.0.1, działa offline i zamyka tymczasowy profil po Enter. W ustawieniach
wybrać Service Core, strefę i włączenie W2. W Serwisie użyć Instrukcji do
podglądu i zapisu reguły lub Wykonane do zapisu odczytów. W ustawieniach
dostępna jest pełna kopia, w zaawansowanych import JSON i eksport 138.0.
Powtarzalne testy bez okna uruchamia `sh check.sh`. W trakcie C-R.3 wykonano
oddzielnie polecenia składowe, bez ponawiania zestawów poprzednich etapów.

## Dowody lokalne

Dwa końcowe ZIP identyczne bajtowo, SHA-256
`54d56fb97f34e1c3e1b9990eeaf7c97a1adf5f768fc6997b3da6504d7a613acc`.
Zawartość uruchamianego buildu porównano bajtowo z końcowym. Jedynym dodatkiem
jest ETAP-C.md. CSP wyłącza sieć i workery, konfiguracje w ZIP są puste.
Dane syntetyczne. Testy ukończone bez zdarzeń pageerror.

| Polecenie | Wynik |
|---|---|
| `python3 tests/local_history_browser.py` | PASS H01, H07, H14, U06. Spójność najbliższego terminu garażu i harmonogramu, potwierdzenie, poprawka, usunięcie kosztu bez zmiany kotwic, usunięcie wpisu, jazdy, dwa rowery, h/km/d/month, ANY/ALL i odczyt po przeładowaniu. |
| `python3 tests/local_service_core.py` | PASS M05–M07. Rzeczywisty import w niezmienionym 138.0, pełna kopia, zdjęcie, ID, powrót do nowszej jazdy, archiwizacja przy tym samym ID, gość i dwa syntetyczne UID. Test ochrony M08 przeszedł, pełny scenariusz BLOCKED. |
| `python3 tests/cr_integration.py` | PASS. Przerwanie transakcji po zmianie W1 podczas jazdy i importu, restart strony, wznowienie oraz cofnięcie importu. Potwierdzone dwa zakresy z jednym kosztem, odrębny montaż opony i zachowany cykl Tubeless. Zmiana strefy, sześć walut, historyczne PLN, km/mi, km/h/mph i bar/PSI. 10 mi zapisano jako 16,09344 km. |
| `python3 tests/browser_i18n.py` | PASS 7 języków × 7 szerokości × 2 edytory. Sprawdzono komplet nowych kluczy, szerokość strony i modalu, granice oraz wysokość widocznych kontrolek od 44 px. Pomiar po zakończeniu animacji. Nie jest to pełne R01. |

503 wpisy w historii wyświetlono w Chromium. Start z utworzeniem kontekstu
i migracją zajął 4,91 s w jednej próbie przy równoległych testach.
W1 47 856 B, pełny eksport 543 348 B, navigator.storage.estimate dla origin
122 880 B. Ostatnia wartość jest oszacowaniem, nie pomiarem samej bazy.
Pełne odtworzenie dziennika i kolejne archiwa zwiększają koszt zapisu.
Nie wyprowadzamy z tej próby gwarancji dla telefonu.

[Macierz](matrix.csv) zawiera 32 PASS, 1 BLOCKED i 54 NIEWYKONANY.
Zachowano wszystkie 25 wcześniejszych wyników i ich rewizje.
[Widok garażu](screens/garage.png), [serwis](screens/schedule.png),
[historia](screens/history.png), [odczyty](screens/done.png), [interwał](screens/instruction.png).

## Ograniczenia i decyzja

- M08. Po zmianie kosztu na 63 i dopisaniu 20 km w 138.0 pozostały
  oba wpisy. C-R wykrył rozbieżność i zablokował kolejną jazdę.
  Nie wznowił zapisu W2 ani nie scalił historii. Starszy klient nie honoruje
  blokad Web Locks. Nie otwierać jednocześnie klientów na jednym magazynie.
  Nie ma wspólnej transakcji localStorage i IndexedDB. Zachować obie wersje
  danych do uzgodnienia. Rekomendacja dla nadzoru to ocena blokady jako
  dopuszczalnego ograniczenia lokalnego przed odbiorem.
- Pięć odrzuconych wariantów W2 obejmuje brak migracji, błędną sumę,
  przeliczoną przez autora zmiany sumę, obcy profil i nieznany schemat.
  Rejestr wydanych skrótów jest lokalny. Po usunięciu IndexedDB lub na nowym
  urządzeniu pełny import nie jest dostępny. W1 pomija rozszerzenia.
- Ochrona zatrzymuje m.in. niejednoznaczne zmiany liczników i usunięcie
  ostatniego powiązanego serwisu bez podstawy W1. Wycofanie całej wymiany
  z UI W2 zablokowano z uwagi na brak potwierdzonego odtworzenia wyposażenia.
  Korekta opisu nie tworzy montażu. Nie zaliczono H12 ani pełnej ścieżki H09.
  Nie potwierdzono ponownego użycia wcześniejszych testowych baz C-R.2
  po zmianie mapowania hours. Rozbieżność odtworzonego modelu blokuje odczyt.
- Brak potwierdzenia Androida, instalacji PWA, emulatora Firestore, rzeczywistego
  logowania, zdalnego PUSH, zgodności Workerów i usług. DEV-02 otwarte.
  W2 tylko lokalnie, autoApply=false. Bez merge, wdrożenia i pilotażu.
