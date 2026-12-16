# DEV-01B — odzyskana migawka, NIE DO WDROŻENIA

Ta ścieżka przechowuje kod odzyskany z oryginalnego archiwum `BikeService-139.1-Service-Core-etap-B-lokalny-test.zip`. Kod etapu B pochodzi z lokalnego pakietu gościa; raport B przypisuje mu commit `a2d92c8506958b7a262b64d14d1add189a390c36`, którego obiektu Git nie udało się odzyskać. Nie jest to commit `9f356da` ani etap C. Nie zmieniano odzyskanego `public/`. `SHA256SUMS` w pełnym ZIP-ie obejmuje też raport i zrzuty; w kopii repozytorium pozostawiono oryginalny manifest jako dowód, nie jako wykaz wszystkich plików tej ścieżki. Pełny oryginalny ZIP, raporty i poprzednie archiwa pozostają w zbiorczym pakiecie DEV-01B w Library.

## Baza i zakres
- `main` / `r49-catalog-integration`: `7acc4d8337bf16b26ddbe38406de2b5dff6bdad4`, tylko główny `index.html` w drzewie tego commita (blob `27f537e9a37324b07df2e63444a23333c6384472`). Nie zmieniać głównego `index.html`.
- `stage-b/public/`: zachowany komplet lokalnej paczki aplikacji, sześć modułów Service Core + HTML i zasoby. Gość; Firebase `{}`, konfiguracja push pusta. W1 tylko do odczytu i podglądu nowych planów; powiadomienia używają starego mechanizmu. Nie ma W2 ani trwałych migracji etapu C. `stage-b/przykladowy-garaz.json` jest syntetycznym przykładem z oryginalnego ZIP.
- `quality-a/`: odzyskany dodatek 139.2 Master 3.1 Quality A, nie jest kodem Service Core C. Blokuje 755 odziedziczonych ocen do sprawdzenia; 21 otwartych problemów. Nie integrować automatycznie.
- `tests/`: nowe testy odzyskanej migawki (nie oryginalne skrypty etapu A/B/C, których nie zawiera ZIP). `node --test tests/stage-b.test.mjs`: 15/15; `node --test quality-a/quality-gate.test.mjs`: 4/4. Sprawdzono składnię 6 inline JS + 4 pliki JS + 6 MJS, 16/16. Próba testu Chromium zablokowana (wrapper istnieje, brak pliku binarnego w środowisku); regresja zintegrowanej aplikacji niewykonana.
- `evidence/`: raporty A, B, projekt techniczny i raport poprzedniego audytu.

## Bezpieczne uruchomienie lokalne
W tym katalogu: `python3 -m http.server 8765 --bind 127.0.0.1 --directory stage-b/public`. Użyć odrębnego profilu przeglądarki. Import przykładu zastępuje stan lokalnego garażu, więc nie importować do istniejącego profilu. Nie uruchamiać względem produkcji.

## Blokada i decyzja PM-00
Brak oryginalnego repozytorium roboczego i ZIP C. GitHub zwraca 422 dla 417b3d9, 4f3ae77, a2d92c8, 9f356da i gałęzi feature/bikeservice-139.1-service-core. Library wyszukana po 139.1/etap-C i innych nazwach; znaleziono B, nie C. Projekt nie miał załączonych źródeł. W archiwach DEV-01/Quality A nie znaleziono modułów W2 etapu C. Nie nadpisywać main, nie wykonywać migracji W2 i nie odtwarzać fikcyjnego commita. PM-00 ma zdecydować o odzyskaniu starego środowiska lub przekazaniu ZIP C; dopiero w razie utraty materiałów zatwierdzić kontrolowaną rekonstrukcję. Po odzyskaniu C: porównanie W1/W2, historię oryginalnych odczytów, kopię odzyskiwania, kontrolę zakresu i18n/push/chmury, pełną regresję oraz dopiero po odrębnej zgodzie wdrożenie.

## Uzupełnienie po raporcie przekazania Codexa
Dodatkowo odzyskano paczki 136.1, 137.0 i 138.0 (w tym rzeczywiste źródła Firestore i harmonogramu Cloudflare). Zabezpieczone migawki historyczne i ich ograniczenia: `historical/README.md`. Szczegóły pełnego SHA C, 11 brakujących wersji plików C, rozbieżności, PR #1, W1/W2, otwarta diagnostyka PUSH i macierz wyników: `evidence/DEV-01B-uzupelnienie-PM-00.md`. Raport źródłowy: `evidence/Codex-raport-przekazania-2026-12-15.md`. Nie odzyskano C. Nie zmieniono root ani nie wdrożono aplikacji.

## Dodatkowe materiały z telefonu
Weryfikacja 10 załączników: 5 identycznych oryginałów, RC1 jako osobny kontener z 26/26 identycznymi plikami w R22, 4 nowe dowody dokumentacyjne. Raport z porównania i manifest integralności są w `evidence/phone-2026-12-15/`; oryginalny raport i statystyki 139.0, macierz 87 testów 139.1, zrzut B i ZIP RC1 w prywatnym pakiecie. Pełny SHA 138.0 `417b3d9ed63a8c168cacef27c84c284be61a73f7` potwierdzony dokumentacją, obiekt Git nadal niedostępny. Brak nowego kodu C oraz brak podstaw do powtórzenia testów aplikacji.

## Kolejne materiały z telefonu — rewizja 3
Pięć pełnych duplikatów wykluczono, 11/14 wpisów przedfinalnej paczki UX było już odzyskanych. Odnotowano trzy unikatowe elementy UX (raport tylko raz), prototyp Garażu, raport logo/PWA i oryginalny ZIP 20 par zrzutów przed/po. W Git zapisujemy tylko nowe raporty i manifest `evidence/phone-138-2026-12-15/`; surowe HTML z konfiguracją klienta Firebase oraz materiały wizualne pozostają w prywatnym pakiecie. Różnice względem finalnej 138.0 to CSS i prezentacja historii; kod Google/Firebase i powiadomień jest już zabezpieczony. Nie odzyskano C, nie zmieniono main ani nie wdrożono aplikacji.

## Aktualizacja 16.12.2026 — DEV-02
Użytkownik potwierdził pozytywny rzeczywisty test kalendarzowego PUSH przy zamkniętej od wieczora aplikacji w nocy 15/16.12.2026. Wynik wcześniej nieznany jest teraz **zaliczony**; raporty z 15.12 odzwierciedlają historyczny stan. Nie ponawiać naprawy, zachować działające Cloudflare/Firebase/PUSH. DEV-02 pozostaje otwarte tylko na stabilność, zabezpieczenie aktualnej konfiguracji i przyszłą integrację W2. Brak kopii aktywnej konfiguracji i brak C nadal wymagają osobnego działania, nie zaś podmiany działających usług. Aktualny rejestr: `PROJECT_STATUS.md`, dowód: `evidence/DEV-02-PUSH-test-2026-12-16.md`.
