# DEV-01B — uzupełnienie po raporcie przekazania Codexa (15.12.2026)

**Status:** właściciel przekazał raport oryginalnej sesji Codex. Zidentyfikowano i pobrano w środowisku roboczym trzy dodatkowe oryginalne ZIP-y 136.1, 137.0, 138.0, zweryfikowano pliki i przygotowano odłączone kopie źródeł. Transfer dużych blobów został przerwany, ponowny start środowiska zwrócił 409 environment_offline. Próba utworzenia drzewa ze znanymi SHA blobów zwróciła 422 (brak blobu odłączonego HTML 136.1). **Nie potwierdzono dodania nowych źródeł w repozytorium**; oryginalne archiwa są nadal w prywatnej Library właściciela. Utrwalamy raport i dokładny plan odzyskania, nie fikcyjną implementację. Nie zmieniano root index.html, produkcji, Firebase ani Cloudflare.

## Raport przekazania — historia i wyniki źródłowe

| Wersja | Stan historyczny według raportu użytkownika | Historyczny ref |
|---|---|---|
| 132–133 | Centralne i18n, 7 języków, 793 wpisy; 133.0 wgrana przez użytkownika i uruchomiona na Androidzie | feature/central-i18n → c19ad86, dawny main 6756895 |
| 134.0–134.1 | PLN/EUR/USD/GBP/CZK/CHF, niezależne jednostki i formaty regionalne, waluta zachowana w koszcie, skróty h/min/d/km/mi/km/h/mph/bar/psi | feature/bikeservice-134-international → 1f7680e |
| 134.2 | Audyt licencji, checklisty i oficjalne linki, informacja o niezależności i pierwszeństwie dokumentacji | brak odrębnego SHA |
| 135–135.1 | Google/Firebase Auth, sesja, profil, gość, wylogowanie; aktualizacja potwierdzona na Androidzie | feature/bikeservice-135-accounts → d15f7d0; feature/bikeservice-1351-firebase → 7bea485 |
| 136–136.1 | W1, dobrowolna synchronizacja, izolacja kont, kopie, offline, konflikty, usunięcia, odzyskiwanie, przerwane logowanie | feature/bikeservice-136-sync → 54d2b8b; reguły 99db08f; feature/bikeservice-1361-sync-security → 1076115 |
| 137.0 | PWA Push, wyprzedzenie, deduplikacja, docelowy rower/element, Worker i D1 | feature/bikeservice-137-background-reminders → 835ab67 |
| 138.0 | Hybrid Premium, logo/PWA, statusy, zdjęcia, historia i koszty | feature/bikeservice-138-visual-ux, b08ad06 → 417b3d9; odzyskany raport paczki dodatkowo wskazuje 372cf04 jako bazę ostatnich poprawek |
| 139.0 | Audyt, Service Intelligence, techniczna specyfikacja, macierz 87 testów, 9 kryteriów akceptacji | 417b3d9 |
| 139.1 A–C | A: h/km/d/m, ANY/ALL, strefy, brak danych; B: Garaż/Harmonogram, pochodzenie i zakres poradników; C: W2, historia odczytów, identyfikatory egzemplarzy, migracja/kopie/odzyskiwanie. A/B zatwierdzone, C oczekuje akceptacji | feature/bikeservice-139.1-service-core → A 4f3ae77, B a2d92c8, C 9f356da |

C: ostatni potwierdzony lokalny czysty stan przed awarią `9f356da411f276f807fd8e4efdac568d6161ccba`. Przed awarią zweryfikowano ZIP z 31 plikami, SHA-256, sześcioma zrzutami, raport HTML i macierz XLSX. ZIP to zbudowana paczka lokalnej aplikacji, nie historia Git. Brak potwierdzenia dostępności po awarii.

## Weryfikacja aktualnego GitHub i poszukiwania

- main oraz r49-catalog-integration: `7acc4d8337bf16b26ddbe38406de2b5dff6bdad4`.
- feature/central-i18n: `c19ad864fd4a9e264cc2de44f92909efa7b1b3cc`; dawny SHA `67568959fe366f4cbbeda5126711ccb65d2a0025` dostępny.
- PR #1: open, merged=false, head c19ad864fd4a9e264cc2de44f92909efa7b1b3cc, base main (metadane PR: 67568959fe366f4cbbeda5126711ccb65d2a0025). Nie scalamy.
- recovery/dev-01b przed tym dokumentem: `6f17532d91b1b9c3af95e3d29cb5add3c40347e5` (35 plików, root index blob 27f537e9a37324b07df2e63444a23333c6384472).
- Spis refs/heads wykazał tylko te 4 gałęzie. Wymienione wyżej skróty/gałęzie 134–139.1 (w tym 99db08f i 372cf04) zwróciły 422. A pełny SHA `4f3ae77aaba03694b7b80b33585363c488bfc1bd`, B `a2d92c8506958b7a262b64d14d1add189a390c36`: 422. C pełny SHA: 404 na /git/commits, 422 na /commits. Gałąź C: 404 dla Git ref, 422 dla odczytu commita. Nie jest to dowód utraty obiektu w starej niedostępnej sesji.
- Rekurencyjny spis Library: 99 ZIP, jedyny nazwany 139.1 to B (28 plików z 27 wpisami manifestu). Wyszukiwanie pełnego SHA i nazw history-projection.mjs, storage-local.mjs nie przyniosło C. Nie odnaleziono 31-plikowego ZIP C, raportu C, macierzy C, zrzutów C ani oryginalnego .git. Zakończono wyszukiwanie dostępnych źródeł, nie rozpoczęto rekonstrukcji.

## Lista 11 plików C

| Ścieżka oryginalna | Stan |
|---|---|
| index.html | 138.0 i B dostępne, wersja C brak |
| build_local_139_1.py | brak |
| service-core/history-projection.mjs | brak |
| service-core/storage-local.mjs | brak |
| service-core/legacy-138.mjs | odzyskano B, wersja C brak |
| service-core/local.mjs | odzyskano B, wersja C brak |
| tests/service_history.mjs | brak |
| tests/local_history_browser.py | brak |
| tests/browser_i18n.py | brak |
| tests/local_service_core.py | brak |
| service-core/ETAP-C.md | brak |

3/11 wcześniejszych odpowiedników B, 0/11 zweryfikowanych wersji C. Wcześniejsze A/B: units-calendar.mjs, evaluate.mjs, models.mjs, evidence.mjs odzyskane; oryginalne service_core_engine.mjs, service_core_browser.py brak. Nie odtwarzamy fikcyjnego SHA.

## Dodatkowo odzyskane oryginały (prywatna Library, nie wdrażamy)

| Nazwa | Rozmiar, liczba plików, integralność |
|---|---|
| BikeService-136.1-Firebase-test.zip | 1 749 563 B, 7 plików, 3/3 SHA256SUMS, CRC OK |
| BikeService-137.0-Firebase-test.zip | 2 036 834 B, 18 plików, 17/17 SHA256SUMS, CRC OK |
| BikeService-138.0-Hybrid-Premium-final-test.zip | 2 759 537 B, 15 plików, 14/14 SHA256SUMS, CRC OK |

- 136.1 zawiera faktyczne firestore.rules, audyt synchronizacji, raport reguł i public/index.html. Raport wskazuje historyczne 7/7 emulatora dla 99db08f. Reguły pozwalają właścicielowi na users/{uid}/syncRecords/{key}, kontrolują rev, blokują delete. 137 raportuje użycie tych reguł, ale sam ZIP 137 nie zawiera firestore.rules.
- 137.0 zawiera push-scheduler/worker.mjs, schema.sql, wrangler.example.toml, generate-keys.mjs, klient PWA, dokumentację. W kodzie worker filtr next_try <= ?, dzierżawa przed wysłaniem, NULL due/next_try po 2xx. NULL next_try nie wchodzi do kolejki; nie dowodzi to przyczyny niepowodzenia. W odzyskanym przykładzie Wrangler Cron co 5 min, brak późniejszego fetch_redirect_error i diagnostyki w worker. Nie odzyskano aktualnego wrangler.toml ani D1. 4 pliki push-config.js, reminder-plan.js, service-notice-worker.js, service-notices.js identyczne bajtowo w 137.0, 138.0, B.
- 138.0: 12 plików public, 11 identycznych z B, inny jest tylko index; B dodaje sześć modułów Service Core. W porównaniu liniowym 5943 równe, 73→109 zastąpione, 3 usunięte, 194 dodane. Oryginalny HTML 2 514 455 B (blob bb754980d8ae43efa00140c4649366e1bf20f2d7), B 2 535 544 B (blob ad29889bbb0edb3af26bb7c0438d323b8c8e24b7). Paczka to realny punkt odniesienia, ale nie oryginalny obiekt Git 417b3d9.
- 136,137,138 zawierają konfigurację klienta testowego Firebase różną od main i pustej w B. Przygotowane kopie do publicznej gałęzi odłączały tylko script#bikeServiceFirebaseConfig (JSON {}); oryginalne paczki pozostają prywatne. Nie publikować konfiguracji testowej ani firebase.json. Git blob SHA oryginalny → przygotowany odłączony, **niepotwierdzony zapis**:
  - 136.1: 6a07a436b363bb589dee1a131eee8000b4c22e83 → 63c53cbc88b4a239dd7aa32dcb15327dc76c8e39
  - 137.0: 53817898a20774f6bc570a2757c595442f7a6309 → 738c32239f839c9fa4bd3423b937bc800b5b5388
  - 138.0: bb754980d8ae43efa00140c4649366e1bf20f2d7 → 38cc7a06431bb4072823343eb695138df6682c74
- Dodatkowe 34/34 sum manifestów, wszystkie 3 ZIP CRC OK; 20/20 składnia (18 inline w odłączonych HTML i 2 MJS harmonogramu). Żadnych powtórzonych testów historycznych na niezmienionym kodzie; 559 DEV-01 i 19/19 poprzedniego DEV-01B pozostają odrębnymi wynikami.

## Wyniki historyczne z raportu Codexa, nie nowe testy

134.2: 359 wariantów poradników × 7 języków, Pixel 7. 136.1 7/7 reguł emulator Google Cloud Shell demo-bikeservice; właściciel potwierdził Auth, chmurę, synchronizację dwukierunkową, izolację 2 kont, offline, migrację gościa, scalanie Chrome/Firefox i usuwanie jazd. 137–138: 9 zestawów browser, 3 testy planowania/nadawcy, potwierdzony Android zamknięte PWA, HTTP 201 i przekierowanie, Pixel 7, 320–430 px. B: 9/9 browser, 28/28 silnik/przypomnienia, 49 kombinacji, 888 wpisów/język. C: 36/36 Node, 49 kombinacji obu edytorów, 12+12 porównań strona/SW w dwóch Chromium, import W1 do niezmienionej 138, pełny eksport/import, odrzucenie uszkodzonej kopii, wznowienie po awarii bez podwójnego kosztu, 920 wpisów/język. Ostatnia regresja: wcześniejsze 9/9, później 8 zaliczonych z nieodczytanym browser_i18n.py, JAR Firestore niedostępny. Macierz 87: 48 zaliczonych, 15 częściowych, 24 odłożone, m.in. konflikt różnych wersji w dwóch kartach i relacja covers.

## Otwarte problemy i decyzja PM-00

- W2 lokalny, trwałe warunki, tryb, strefa i odczyty; W1 pomija rozszerzenia i lokalne serwisy bez godzin i ich koszty; pełny eksport 139.1 obejmuje W1/W2. Aktywny Web Push używał W1, możliwa rozbieżność statusu. Bez C nie uruchamiać migracji.
- Kalendarzowy PUSH 137: pierwszy test przy zamkniętej aplikacji zawiódł mimo Cron co 5 min; due i next_try NULL przed otwarciem, powiadomienie i przyszły termin po otwarciu, po wykonaniu serwisu termin pozostał. Wynik testu 16.12.2026 o północy nieznany. Właściciel dodał fetch_redirect_error w wrangler.toml, diagnostykę worker.mjs, usunął tymczasowe powiadomienie diagnostyczne ze SW; brak potwierdzenia obecności zmian w kodzie. D i E odrębna akceptacja; bez naprawy i wdrożenia.
- Licencje Inter/JetBrains Mono SIL OFL 1.1 potwierdzone w raporcie; logo, grafiki, ikony, starsze materiały i nazwa BikeService otwarte. Katalog zatwierdzonych dowodów 139.1 pusty; brak zweryfikowanego covers.
- Baza odniesienia: main 7acc4d8; 138 final i B jako bezpieczne historyczne źródła porównania, 136 i 137 dla W1/security/PUSH. Najpierw zabezpieczyć dokładny ZIP C lub oryginalne .git; jeśli niemożliwe, decyzja PM-00 o ukierunkowanej rekonstrukcji C. Nie rozpoczęto.
- **Techniczny pozostały krok DEV-01B:** gdy dostęp do workspace wróci, materializować wyłącznie trzy wymienione ZIP (nie powtarzać szukania/testów), zachować SHA256 i odłączone migawki w izolowanej ścieżce recovery/dev-01b/historical, bez root zmian. Prywatny dotychczasowy zbiorczy ZIP DEV-01B-Recovery.zip nie został zaktualizowany z powodu awarii. Ten dokument zabezpiecza ustalenia i pozwala kontynuować bez ponownego audytu.
