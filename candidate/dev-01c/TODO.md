## DEV-04E.3B-LAB • WIP

Odczyty lab3b/Wlasciciel.md, potwierdzenie kosztów, izolacji, prywatnego wywołania i sprzątania przed LAB. Decyzja PM-00 o RH.

## DEV-04E.3B-FINAL-PREP

REMOTE STOP. Właściciel uzupełnia fp/Wlasciciel.md. Nadzór odtwarza fp/Operator.md. PM-00 decyduje osobno o syntetycznej D1. Ryzyka i warunki w fp/STOP-GO.csv.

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

# DEV-04 • WIP

Do decyzji PM-00 pozostają odczyty DEV-04B, izolowane środowisko usług oraz fizyczne próby dostawy i wygaszenia ekranu. Zachować ograniczenie P08. Wpisy poniżej są historyczne.

# DEV-03R2 • WIP

[Raport DEV-03R2](DEV-03R2-raport.md). Nadzór powinien potwierdzić kryterium QA-03-05. Nadal otwarte 11 braków i 21 spraw Quality A. Wcześniejsze wpisy poniżej.

# DEV-03 • otwarte

Właściciel danych dostarcza materiały z DEV-03-brakujace-materialy.md, słowniki tire/battery, słownik generacji, dokumenty i próby pozytywne oraz ujemne. Kontrola jakości rozstrzyga osobno 21 spraw i wadliwe odsyłacze FOX. PM-00 zatwierdza mapę i politykę wydania. Bez aktywacji badań. Poniżej archiwum.

# Po C-R.4B

- Niezależnie sprawdzić buildy, RB01–20 i ograniczenia lokalnego profilu gościa.
- PM-00 decyduje o [odstępstwie P07](ADR-002.md). Oryginalny 138.0 pozostaje niewspierany jako bezpośredni rollback.
- 21 warunków do sprawdzenia po uzyskaniu odpowiednich środowisk, szczegóły w matrix.csv. DEV-02 pozostaje otwarte i nie rozpoczęto go w tym pakiecie.
- Zachować ograniczenie P08 i blokadę przesyłania odzyskanych danych. Nie uruchamiać produkcji.

## Archiwum C-R.4A i wcześniejszych etapów

# C-R.4A • do decyzji PM-00

- Nie zamykać P07. Zatwierdzić sposób weryfikacji formatu po stronie odbiorcy przy wycofaniu, zgodnie z [propozycją](CR4.md).
- Zachować blokady M09, P09, P10, R02, R03 oraz S01–S16 do uzyskania środowisk określonych w matrix.csv.
- Utrzymać blokadę wysyłki po odzyskaniu, autoApply=false i odrębność DEV-02.

## Archiwum C-R.4 i wcześniejszych etapów

# C-R.4 • otwarte

- Nadzór techniczny ocenia P01, P03, P05, P07 i P11 oraz zakres wymaganej zmiany protokołu. Nie włączać W2 w chmurze.
- Uzupełnić 21 prób po udostępnieniu izolowanego środowiska wskazanego w [raporcie](CR4.md).
- DEV-02 pozostaje otwarte. C-R.3 i ADR-001 odebrane przez PM-00.

## Archiwum

# Pozostałe decyzje i kontrole

- Nadzór techniczny ocenia lokalny zakres C-R.3B i zamknięcie C-R.3.
- Rzeczywista sesja Firebase i zachowanie na zdalnym Firestore pozostają
  niezweryfikowane. Wymagają oddzielnie dopuszczonego środowiska.
- Pozostawić blokadę automatycznej wysyłki do czasu bezpiecznego uzgodnienia
  lokalnej i zdalnej wersji. Nie włączać W2 w produkcji.
- DEV-02 pozostaje otwarte. C-R.4 wymaga odrębnej decyzji PM-00.
