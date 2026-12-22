## DEV-04E.3B-LAB • WIP

Pakiet LAB-Evidence WIP. Zmiany tylko lab3b i dokumentacja. Bez buildu. Wykaz lab3b/Zmiany.txt. CHECKPOINT.txt i SHA256SUMS.txt w ZIP.

## DEV-04E.3B-FINAL-PREP

Wyłącznie dowody, zależności laboratoryjne i pochodna fp/worker-lab.mjs (SHA-256 w evidence/fp/runtime.log), fp/worker.diff i fp/Zmiany.txt. Bez nowego buildu aplikacji. CHECKPOINT.txt i SHA256SUMS tworzone po zapisie GitHub.

# DEV-04E.3B-PRE • WIP • STOP dla usług

PM-00 przyjął DEV-04E.3A jako ACCEPTED WITH LIMITATIONS – READ-ONLY INFRASTRUCTURE VERIFICATION. R2-10-R PASS lokalnie, R2-10 BLOCKED. Zestaw dowodów bez zmian aplikacji i bez nowego buildu. Do rozliczenia flaga, izolacja, kontrola tras i Cron, atomowość ścieżki zdalnej, zgoda na pojedynczy odbiornik i odbiór niezależny.

[Raport](pre3b/Raport.md) · [Dowody](pre3b/macierz.csv) · [Ryzyka i blokady](pre3b/STOP-GO.csv) · [Okno](pre3b/Wdrozenie.md) · [Powrót](pre3b/Powrot.md) · [Telefon](pre3b/Telefon.md)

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

Kod a186d4f, rozszerzenie próby Chromium f90d321. SHA256SUMS.DEV04ER dla kandydata, CHECKPOINT.txt i SHA256SUMS w pakiecie. RB1 bez zmian. [Raport](DEV-04E-R-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04E.1–E.2 • WIP

Kod aplikacji 8958ec2 bez zmian. Badany zestaw c5d7e5e. SHA256SUMS.DEV04E i manifest ZIP. [Raport](DEV-04E-raport.md). Wcześniejsze wpisy poniżej.

# DEV-04 • WIP

Kod 8958ec286a9956855d6b971df2e4a8bbc4e50c98, test po korekcie oczekiwania 901525db936f517d29986108e2874a3294e06761. SHA256SUMS.DEV04 obejmuje śledzone pliki kandydata poza sobą. CHECKPOINT.txt i SHA256SUMS w ZIP obejmują końcową rewizję i pakiet. [Buildy](evidence/dev04/check.log). Wpisy poniżej są historyczne.

# DEV-03R2 • WIP

[Raport DEV-03R2](DEV-03R2-raport.md). BikeService-DEV-03R2-WIP.zip, SHA256SUMS.DEV03R2 w katalogu kandydata, SHA256SUMS i CHECKPOINT.txt w katalogu głównym ZIP. Parametry obu buildów w raporcie. Wcześniejsze wpisy poniżej.

# DEV-03R • WIP

[Zmiany, ograniczenia i wyniki DEV-03R](DEV-03R-raport.md). Korekty identyfikacji, rocznika i aktualności znacznika. Aktualne pliki BikeService-DEV-03R-WIP.zip oraz SHA256SUMS.DEV03R. Wcześniejsze wyniki poniżej.

# DEV-03 WIP • wydanie do niezależnego odbioru

Gałąź feature/dev-03-component-database, baza 360b4e4dbb2e795f9f6815b11670d0c3908a427e, testowany kod 7b09e3740b454e17ff868bdbbfc648ecd288ee59. CHECKPOINT.txt jest dodawany po zapisie dokumentacji. SHA256SUMS w katalogu głównym ZIP obejmuje wszystkie pliki poza sobą. SHA256SUMS.DEV03 w candidate/dev-01c obejmuje bieżący katalog kandydata poza samym manifestem. Starsze manifesty i RELEASE.json dotyczą poprzednich wydań.

| Obiekt | Pliki | Bajty | SHA-256 |
|---|---:|---:|---|
| build/BikeService-DEV-03-WIP.zip | 33 | 3586415 | 6706d6cab0d7660b7bd9da95f080998b3e3b7e93f1490f23eda902c58b842721 |
| build/BikeService-138-RB1.zip | 17 | 3354811 | d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e |

Dwa osobne katalogi z git archive testowanego commita, w każdym python3 build_local_139_1.py oraz python3 rollback/build.py z nowymi ścieżkami wyjściowymi. Porównanie cmp obu par i z RB1 DEV-02. Kod historyczny 138.0 do testów i generatora RB1, Quality A do kompilacji katalogu, fixtures/57adb3b.zip wyłącznie do odtworzenia dawnych niespójności D1. Bez wdrożenia. Podmiana na historyczny worker 138.0 niewspierana.
