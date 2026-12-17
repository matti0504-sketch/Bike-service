# DEV-04E-R2.1 • WIP • ADR-003

PM-00 odebrał R2 lokalnie i zatwierdził ADR-003. R2-10 pozostaje BLOCKED. R2-10-R PASS w laboratorium, do niezależnego odbioru. Trwała blokada, anulowanie z kontrolą state, RB1 tylko lokalnie i jawna rotacja. Bez aktywacji transportu. Do wyjaśnienia flaga runtime, izolacja, kopia D1, poprzedni kod i retencja. Manifest SHA256SUMS.DEV04ER21.

[Raport](DEV-04E-R2.1-raport.md) · [Laboratorium](dev04er21/README.md) · [Plan do autoryzacji](DEV-04E-plan-E3-E5.md)

Poniżej historia wydań.

# DEV-04E-R2 • wznowienie • WIP

[Raport](DEV-04E-R2-wznowienie.md) · [20 kryteriów](DEV-04E-R2-wznowienie-macierz.csv) · [Migracja i powrót](dev04er2/RESTORE-R2.md)

Eksport potwierdzony. R09 naprawiony lokalnie w dev04er2/worker.mjs przez wersjonowanie zapisów i dzierżaw. 19 PASS lokalnie, R2-10 BLOCKED do decyzji PM-00 o lokalnym RB1 po przejęciu. Do zamknięcia również retencja, kopia D1 i izolacja usług. Build offline bez aktywacji W2. Manifest SHA256SUMS.DEV04ER2FIX. Poniżej zapis historyczny.

# DEV-04 • WIP

Odczyt biletu przez aktywny kontroler po otwarciu magazynu. Kontrola generacji, epoki i profilu. Unieważnianie nieaktualnych odnośników. Bez zmiany CSP i transportu. Wpisy poniżej są historyczne.

# DEV-03R2 • WIP

[Raport DEV-03R2](DEV-03R2-raport.md). Kontroler lokalny może potwierdzić wydanie przez MessageChannel. Ostatnia kontrola następuje przed dziennikiem W2. Wcześniejsze wpisy poniżej.

# DEV-03R • WIP

[Zmiany, ograniczenia i wyniki DEV-03R](DEV-03R-raport.md). Korekty identyfikacji, rocznika i aktualności znacznika. Aktualne pliki BikeService-DEV-03R-WIP.zip oraz SHA256SUMS.DEV03R. Wcześniejsze wyniki poniżej.

# DEV-03 • WIP

Odzyskano cztery treści słownika, wyodrębniono Quality A, dodano ledger, kompilator, filtr, zapis ID po wyborze, kontrolę edycji i testy dwóch kart. Ograniczono dostępność wygasłych i wycofanych dowodów. Lista plików w CHANGES.DEV03.txt.

# C-R.4B • ADR-002

Dodano odrębną pochodną 138.0-RB1, kontrolę aktywnego odbiorcy, blokadę nieaktualnych kart, kopię gościa i powrót z obsługą M08. Generator lokalny usuwa odwołania do zewnętrznych fontów zablokowanych już przez CSP. Zachowano oryginalny kod 138.0 i historyczne FAIL. [Lista zmian](CHANGES.CR4B.txt) · [Procedura](rollback/README.md).

## Archiwum C-R.4A i wcześniejszych etapów

# C-R.4A

P01, P03, P05 i P11 zaliczone lokalnie. Dodano powiązanie W2 z istniejącym mechanizmem powiadomień, wyliczenie przyszłych zmian faz przez evaluate, negocjację wersji i trwały licznik prób z identyfikatorem zdarzenia. W P07 wycofanie przez kandydata jest zabezpieczone, niezmienny odbiorca 138.0 nadal akceptuje obcy schemat w bezpośrednim wywołaniu. [Pliki](CHANGES.CR4A.txt) · [Dowody](CR4.md).

## Archiwum C-R.4 i wcześniejszych etapów

# C-R.4

Ograniczenie wyprzedzenia, odrzucanie starszych rewizji i nieznanego schematu w workerze kandydata, odrzucanie pól zaufania i opis pochodzenia 138.0. [Wpływ, dowody i błędy](CR4.md).

# Historia zmian kandydata

## DEV-01C • C-R.3B

- Dodano przenośne W2 z UUID, osobnym potwierdzeniem i SHA-256 bajtów.
- Dodano import do pustego profilu, podsumowanie, kontrolę sesji i stanu
  docelowego, wycofanie przerwanego importu oraz blokadę wysyłania W1.
- Zachowano lokalny rejestr W2 i import 138.0. Dodano komunikaty w siedmiu
  językach i osobny zestaw T01–T22. W macierzy 87 odświeżono dowód M06.
- Wcześniejsze etapy opisano w CR1.md, CR2.md oraz CR3.md.
