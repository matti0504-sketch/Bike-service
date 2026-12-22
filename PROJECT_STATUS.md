## DEV-04E.3B-LAB • WIP

FINAL-PREP przyjęty z ograniczeniami lokalnymi. LAB WIP, LAB-00 i PRE-06 BLOCKED. Raport candidate/dev-01c/lab3b/Raport.md.

## DEV-04E.3B-FINAL-PREP

PM-00 przyjął PRE z ograniczeniami lokalnymi. Zakończono lokalne przygotowanie FINAL-PREP do niezależnego odbioru. REMOTE STOP. Raport w candidate/dev-01c/fp/Raport.md.

# DEV-04E.3B-PRE • WIP • STOP dla usług

PM-00 przyjął DEV-04E.3A jako ACCEPTED WITH LIMITATIONS – READ-ONLY INFRASTRUCTURE VERIFICATION. R2-10-R PASS lokalnie, R2-10 BLOCKED. Zestaw dowodów bez zmian aplikacji i bez nowego buildu. Do rozliczenia flaga, izolacja, kontrola tras i Cron, atomowość ścieżki zdalnej, zgoda na pojedynczy odbiornik i odbiór niezależny.

[Raport](candidate/dev-01c/pre3b/Raport.md) · [Dowody](candidate/dev-01c/pre3b/macierz.csv) · [Ryzyka i blokady](candidate/dev-01c/pre3b/STOP-GO.csv) · [Okno](candidate/dev-01c/pre3b/Wdrozenie.md) · [Powrót](candidate/dev-01c/pre3b/Powrot.md) · [Telefon](candidate/dev-01c/pre3b/Telefon.md)

# DEV-04E-R2.1 • WIP • ADR-003

PM-00 odebrał R2 lokalnie i zatwierdził ADR-003. R2-10 pozostaje BLOCKED. R2-10-R PASS w laboratorium, do niezależnego odbioru. Trwała blokada, anulowanie z kontrolą state, RB1 tylko lokalnie i jawna rotacja. Bez aktywacji transportu. Do wyjaśnienia flaga runtime, izolacja, kopia D1, poprzedni kod i retencja. Manifest SHA256SUMS.DEV04ER21.

[Raport](candidate/dev-01c/DEV-04E-R2.1-raport.md) · [Laboratorium](candidate/dev-01c/dev04er21/README.md) · [Plan do autoryzacji](candidate/dev-01c/DEV-04E-plan-E3-E5.md)

Poniżej historia wydań.

# DEV-04E-R2 • wznowienie • WIP

[Raport](candidate/dev-01c/DEV-04E-R2-wznowienie.md) · [20 kryteriów](candidate/dev-01c/DEV-04E-R2-wznowienie-macierz.csv) · [Migracja i powrót](candidate/dev-01c/dev04er2/RESTORE-R2.md)

Eksport potwierdzony. R09 naprawiony lokalnie w dev04er2/worker.mjs przez wersjonowanie zapisów i dzierżaw. 19 PASS lokalnie, R2-10 BLOCKED do decyzji PM-00 o lokalnym RB1 po przejęciu. Do zamknięcia również retencja, kopia D1 i izolacja usług. Build offline bez aktywacji W2. Manifest SHA256SUMS.DEV04ER2FIX. Poniżej zapis historyczny.

# DEV-04E-R2 • WIP / BLOCKED

[Raport i macierz](candidate/dev-01c/DEV-04E-R2-raport.md). Brak eksportu aktywnego Workera. R09 pozostaje otwarty. Sprawdzono tylko schemat wejściowy i niezmieniony kod klienta. Manifest SHA256SUMS.DEV04ER2. Poniżej wcześniejsze wydania.

# DEV-04E-R • WIP

Naprawa lokalna W1/W2 przekazana do odbioru. E.1 pozostaje otwarty. Decyzja PM-00 o kolejności zapisów wymagana przed wyjściem poza lokalną próbę. [Raport](candidate/dev-01c/DEV-04E-R-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04E.1–E.2 • WIP

Testy lokalne powtórzone. Dostawa zdalna i wybudzenie fizyczne pozostają niepotwierdzone. [Raport](candidate/dev-01c/DEV-04E-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04 • WIP

[Raport DEV-04](candidate/dev-01c/DEV-04-raport.md). Poprawiono odnośniki lokalne. DEV-04A/B otwarte. Brak autoryzacji usług i urządzeń. Wpisy poniżej są historyczne.

# DEV-03R2 • WIP

[Raport DEV-03R2](candidate/dev-01c/DEV-03R2-raport.md). Zakres lokalny do niezależnego odbioru. Bez zgody na DEV-04 lub wdrożenie. Wcześniejsze wpisy poniżej.

# DEV-03R • WIP

[Zmiany, ograniczenia i wyniki DEV-03R](candidate/dev-01c/DEV-03R-raport.md). Korekty identyfikacji, rocznika i aktualności znacznika. Aktualne pliki BikeService-DEV-03R-WIP.zip oraz SHA256SUMS.DEV03R. Wcześniejsze wyniki poniżej.

# DEV-03 • WIP

[Stan do niezależnego odbioru](candidate/dev-01c/DEV-03-raport-koncowy.md). DEV-02 zakończony. DEV-03 autoryzowany, odbiór źródeł i zasad identyfikacji otwarty. P07 pozostaje FAIL z zatwierdzonym odstępstwem. DEV-04, merge, deploy i pilotaż bez zgody.

# DEV-01C • C-R.4B • do odbioru technicznego

PM-00 przyjął zakres napraw C-R.4A, zatwierdził ADR-002 i dopuścił C-R.4B. [Raport](candidate/dev-01c/CR4.md) • 65 PASS, 1 FAIL P0 (P07), 21 BLOCKED. Osobno P07-R PASS lokalnie. [Projekt odstępstwa](candidate/dev-01c/ADR-002.md) wymaga decyzji PM-00. C-R.4 i DEV-01C pozostają otwarte. DEV-02 odrębne. Bez zgody na merge, wdrożenie i pilotaż.

## Archiwum C-R.4A i wcześniejszych etapów

# DEV-01C • C-R.4A • FAIL

[Raport](candidate/dev-01c/CR4.md) • 65 PASS, 1 FAIL P0 (P07), 21 BLOCKED. Nadzór dopuścił C-R.4A po przyjęciu raportu C-R.4. Pozostaje decyzja PM-00 o zgodnym pakiecie wycofania. Zatrzymano do niezależnego odbioru. Bez zmian usług, merge, pilotażu i wdrożenia. DEV-02 otwarte.

## Archiwum C-R.4 i wcześniejszych etapów

# DEV-01C • C-R.4 • FAIL

PM-00 zatwierdził zamknięcie C-R.3 i ADR-001 oraz dopuścił C-R.4.
[Raport](candidate/dev-01c/CR4.md) • 61 PASS, 5 FAIL P0, 21 BLOCKED. ADR-001 lokalnie 22/22.
Zatrzymano do niezależnego odbioru. Bez zgody na merge, deploy, pilotaż i DEV-02.

## Poprzednie checkpointy

# DEV-01C • C-R.3B • PASS lokalnie, do odbioru technicznego

PM-00 zatwierdził [ADR-001](candidate/dev-01c/ADR-001.md). Baza C-R.3A
`62d633d81b05ed93a2e980c44d6057830200730c`. Kandydat umożliwia przenośne
odtworzenie W2 z niezależnym potwierdzeniem oraz odzysk lokalny.
[Raport T01–T22](candidate/dev-01c/TEST_REPORT.md) obejmuje 22 pozytywne
wyniki lokalne, w tym 4 z symulacją. Prawdziwe Firebase i Firestore
niewykonane. [Macierz pierwotna](candidate/dev-01c/matrix.csv) zachowuje
33 PASS i 54 NIEWYKONANY. Uzupełniono dowód M06. DEV-02 otwarte.
Oczekujemy na odbiór C-R.3. C-R.4 nie rozpoczęto.

## Archiwum C-R.3A

# DEV-01C • C-R.3A • WIP/BLOCKED

Nadzór zaakceptował zakres C-R.3 i blokadę zapisu po konflikcie. Zweryfikowany
punkt wejścia `d623876611e5f84ccd2d4702f531e47c789569c1`.
[Raport C-R.3A](candidate/dev-01c/CR3.md) dokumentuje wznowienie po M08,
cofanie wymiany i ochronę oryginalnych odczytów. Testowana rewizja
`fb519a3833aa2469bc3d363a9894a951d8694fde`. M08 PASS, M06 PASS lokalnie.
[Macierz](candidate/dev-01c/matrix.csv) obejmuje 33 PASS i 54 NIEWYKONANY.
Otwarta decyzja PM-00 dotyczy uwierzytelnienia pochodzenia kopii na nowym
urządzeniu. Odtworzenie przenośne pozostaje zablokowane. C-R.4 nie rozpoczęto.

## C-R.3 • poprzedni checkpoint


Nadzór techniczny zatwierdził i zamknął C-R.2 po niezależnej kontroli
`58bc8bd7a608852e99f5d14c1c5db5115d257b08`. Ten checkpoint jest bazą C-R.3.

[Raport C-R.3](candidate/dev-01c/CR3.md) i [macierz](candidate/dev-01c/matrix.csv).
Kod i testy `d4a976968191fcb314e979fe3a0857f4082efbd3`. Zintegrowano lokalny W2
z powłoką B. 32 PASS, 1 BLOCKED (M08), 54 NIEWYKONANY. Po zmianie W1 przez
138.0 aplikacja blokuje zapis. Do odbioru pozostaje ograniczenie współistnienia
wersji. DEV-02 pozostaje otwarte. C-R.4 nie rozpoczęto.

## C-R.2 • zamknięty


Nadzór techniczny zatwierdził i zamknął C-R.1 po niezależnej kontroli
`0541768eba4482d6cae1f084d42a82e58f2a04b8`. Od tej rewizji rozpoczęto C-R.2.

[Raport C-R.2](candidate/dev-01c/CR2.md) obejmuje magazyn IndexedDB, migrację
W1, dziennik i odzyskiwanie. Testowany kod `adef13686843787c8bafd9394ecea9eb30e6987c`.
11 testów Node oraz 13 grup kontroli w Chromium zakończonych powodzeniem.
W [macierzy](candidate/dev-01c/matrix.csv) 25 PASS i 62 NIEWYKONANY.
Wyniki C-R.2 obejmują D07, E10, H06, M01–M04, U05 i U07.
Nie potwierdzono M05–M09, pilotażu, UI ani trwałości poza badanym profilem.
Brak zmian chmury, PUSH, W1 w środowisku użytkowników i aplikacji B.
C-R.3 nie rozpoczęto. Odbiór C-R.2 należy do nadzoru technicznego.

## C-R.1 • zamknięty

Nadzór techniczny zatwierdził i zamknął C-R.0 po niezależnej kontroli
`1e49834b75fe974f308df66b08df5bed7d38e531`. To punkt wejścia C-R.1.
[Raport C-R.1 i 11 ścieżek](candidate/dev-01c/CR1.md) opisuje rekonstrukcję
historii oraz integrację obliczeń z silnikiem B. Testowana rewizja
`7662d8a741d9e2716fe2d1d41b5e1613b3a79ecb` przeszła 27/27 testów celowanych. Na koniec C-R.1 w macierzy 16 PASS
i 71 NIEWYKONANY. Brak podłączenia do UI, trwałych zapisów i usług.


## C-R.0 • zamknięty

Baza recovery/dev-01b `88209f70fe2075e09d3e255c5612ac458d8705ac`.
main `7acc4d8337bf16b26ddbe38406de2b5dff6bdad4`.
Nowa gałąź feature/dev-01c-reconstruction. [Pochodzenie, porównanie, testy i blokada usług](candidate/dev-01c/README.md).
[Historyczny status](recovery/dev-01b/PROJECT_STATUS.md) pozostaje zamrożony.

Instrukcja PM-00 ma 26 424 bajty, SHA-256
`05eb1f26d0e0d929ef7a2924c41a4356ee5873d649f6973fc75dc68955e3e981`.

## Rewizja 4 • zakres potwierdzenia

**Weryfikacja zewnętrzna ZIP.** Właściciel przekazał wynik kontroli
`BikeService-DEV-01B-Recovery.zip` z osobnego czatu. Rozmiar 28 288 373 bajty,
112 plików, CRC PASS, SHA-256
`6d906582efbf8aab84ea9ce6793ec9f6ca8c201a8921e1badbfbfaee46512e4b`.
Wynik odpowiada instrukcji PM-00. Codex w tej sesji nie otrzymał pełnego
archiwum i nie sprawdzał samodzielnie jego CRC, rozmiaru ani skrótu.

**Kontrola lokalna po wznowieniu z `02b4374d0b1e9fc14637b9d9a097abf883afb83e`.**
Właściciel dostarczył oddzielnie trzy pliki. Ich SHA-256 podano poniżej.

| Plik | SHA-256 |
|---|---|
| SHA256SUMS.txt | `13ccc7002aac9c2e1e1e19bd567e7fb1e4401dddd3a2b2995d332e03c4947626` |
| recovery-final-github-manifest.json | `116294a3cdca71e040494f9cccd690fb1cfa18f671f13cc8c98c1c6c671f58c8` |
| DEV-01B-raport-PM-00.md | `9d1f927332fa259fa527243e5147de6f929d46bf1bc226cc0605824b253cf942` |

- Manifest Git zgadza się z pełnym drzewem bazowym `88209f70` dla 88/88
  ścieżek, rozmiarów i identyfikatorów blobów. Przeliczono identyfikatory
  z zawartości obiektów. Drzewo ma SHA `ddcb9c70e0110b777b16ef54fb5a3e1ddfacda14`,
  a główny index.html ma identyfikator `27f537e9a37324b07df2e63444a23333c6384472`.
  Raport opisuje także wcześniejszy checkpoint `4cc6aae7`. Git potwierdza,
  że jest on przodkiem bazy. Zawartość recovery i główny index.html pozostały bez zmian.
- SHA256SUMS.txt zawiera 111 poprawnie sformatowanych wpisów o unikalnych
  ścieżkach. Jego własny skrót w tabeli służy do identyfikacji otrzymanej kopii.
  Dla 88 plików Git porównano bajty pod ścieżkami pakietu po odwzorowaniu
  `index.html` na `baza-github/index.html` i `recovery/dev-01b/` na `recovery/`.
  Sprawdzono także raport PM-00, manifest Git i dostarczoną wcześniej macierz XLSX.
  Wynik wynosi **91 zgodnych sum na 91 dostępnych plików**, bez rozbieżności.
- Dla pozostałych 20 wpisów brak lokalnych bajtów do przeliczenia.
  Obejmują osiem archiwów źródłowych, dwa wcześniejsze manifesty JSON,
  sześć materiałów z telefonu i cztery logi. Dla 11 z tych 20 skróty
  występują też w metadanych JSON w recovery/dev-01b/evidence.
  Zbieżność metadanych nie zwiększa liczby zweryfikowanych plików.

## Macierz Service Core 139.1 • weryfikacja PASS

Oryginalny plik `BikeService-139.1-Service-Core-macierz-testow.xlsx` dostarczono
osobno. Rozmiar 23 471 bajtów i SHA-256
`0f95e5602044ac514aec2082a1893b486bd8e406d54f4ee70b7c0140117b7d23`
są zgodne z [manifestem telefonu](recovery/dev-01b/evidence/phone-2026-12-15/phone-artifact-manifest.json).
Kontrola CRC arkusza bez błędów. Oryginał pozostaje poza repozytorium.

[Rejestr](candidate/dev-01c/matrix.csv) zachowuje wszystkie osiem kolumn
arkusza „Przypadki” oraz kolejność 87 wierszy. Sprawdzono zgodność po ponownym
odczycie CSV. ID są unikalne, bez luk w seriach D01–D07, E01–E10, H01–H14,
M01–M09, P01–P12, R01–R03, S01–S16, U01–U07 i Z01–Z09.
P1 mają D06, H14, P08, P10, R03, S07, U04 i Z08. Pozostałe 79 ma P0.

Liczby przypadków i priorytety w 15 obszarach zgadzają się z arkuszem „Pokrycie”.
Sprawdzono przypisania i liczebności [KA1–KA9](candidate/dev-01c/criteria.csv).
Jeden przypadek może obejmować kilka kryteriów. Podział z „Jak czytać” jest
zgodny z planem (30 integracyjnych, 23 jednostkowe, 16 w emulatorze Firestore,
15 przeglądarkowych i 3 na rzeczywistym Androidzie).

Na zakończenie C-R.0 wszystkie statusy miały wartość NIEWYKONANY. Pola wyników, dowodów, SHA, buildów reguł
i rodzaju uruchomienia były wówczas puste. Przy przyszłym wykonaniu P0 zapisać
rewizję aplikacji, build reguł, ID i rodzaj uruchomienia. Dla regresji zachować
zanonimizowany stan przed i po operacji. Nie przypisano wcześniejszych wyników B ani C.

## Źródła wyników C-R.0

Wyniki bazowe pochodzą z `dcc406a308754db3e0507fc3a2852a93e9ca2c29`,
a rejestr macierzy z `02b4374d0b1e9fc14637b9d9a097abf883afb83e`.
Nie powtarzano testów ani audytów. Zabezpieczenie aktywnej konfiguracji
pozostaje w DEV-02 przed zmianami usług lub pilotażem. Nie wdrażano zmian.
