# DEV-01B — uzupełnienie po raporcie przekazania Codexa (15.12.2026)

**Status:** odzyskano dodatkowe historyczne źródła 136.1, 137.0 i 138.0 oraz utrwalono raport przekazania. Etap C nadal nieodzyskany; konsolidacja wykonawcza oczekuje na decyzję PM-00. Brak zmian aplikacji głównej i wdrożeń. Niniejsze uzupełnienie ma pierwszeństwo wobec wcześniejszych stwierdzeń, że nie ma żadnych plików 138.0/136.1/137.0.

## 1. Aktualny odczyt GitHub (przed dodatkowym commitem)
| Ref lub SHA | Wynik |
|---|---|
| `main` / `r49-catalog-integration` | `7acc4d8337bf16b26ddbe38406de2b5dff6bdad4` |
| `feature/central-i18n` / `c19ad86` | `c19ad864fd4a9e264cc2de44f92909efa7b1b3cc` |
| `6756895` | `67568959fe366f4cbbeda5126711ccb65d2a0025` — historyczna baza, nie dzisiejszy main |
| `recovery/dev-01b` | `6f17532d91b1b9c3af95e3d29cb5add3c40347e5` (35 plików odzyskania; root index niezmieniony) |
| `feature/bikeservice-134-international` / `1f7680e` | oba 422 |
| `feature/bikeservice-135-accounts` / `d15f7d0` | oba 422 |
| `feature/bikeservice-1351-firebase` / `7bea485` | oba 422 |
| `feature/bikeservice-136-sync` / `54d2b8b` / `99db08f` | 422 |
| `feature/bikeservice-1361-sync-security` / `1076115` | 422 |
| `feature/bikeservice-137-background-reminders` / `835ab67` | 422 |
| `feature/bikeservice-138-visual-ux` / `b08ad06` / `372cf04` / `417b3d9` | 422 |
| `feature/bikeservice-139.1-service-core` | 404 dla referencji i 422 dla odczytu commita z nazwy |
| `4f3ae77aaba03694b7b80b33585363c488bfc1bd` (A) | 422 |
| `a2d92c8506958b7a262b64d14d1add189a390c36` (B) | 422 |
| **`9f356da411f276f807fd8e4efdac568d6161ccba` (C)** | **404 bezpośrednio w Git data `/git/commits/{sha}`, 422 w `/commits/{sha}`** |

Spis zdalnych gałęzi zawierał wyłącznie `feature/central-i18n`, `main`, `r49-catalog-integration`, `recovery/dev-01b`. To nie dowód na nieistnienie obiektów w starym środowisku roboczym. PR #1 odczytany: stan `open`, `merged=false`, head `c19ad864fd4a9e264cc2de44f92909efa7b1b3cc`, base `main` wskazana w metadanych PR `67568959fe366f4cbbeda5126711ccb65d2a0025`. Nie zmieniano PR. Wartość `merge_commit_sha` PR nie dowodzi scalenia. Weryfikacja historycznych skrótów nie ujawniła pełnych SHA brakujących obiektów, nie uzupełniano ich fikcyjnie.

## 2. Próba odzyskania dokładnego C
Pełny SHA, referencję, pliki `history-projection.mjs` i `storage-local.mjs` sprawdzono w GitHub i Library (wyszukiwanie tekstowe/nazw). W Library wykonano rekurencyjny spis wszystkich archiwów ZIP z filtrem rozszerzenia: 99 wyników w dwóch stronach. Jedyna nazwana paczka 139.1 to etap B (28 plików łącznie, 27 w SHA256SUMS). Nie odnaleziono ZIP 31 plików, raportu C, macierzy C ani zrzutów C. W nowo odzyskanych 136.1/137.0/138.0 oraz wcześniejszych pięciu archiwach i Quality A nie ma wskazanych modułów C; brak oryginalnego `.git` w bieżącym workspace. Kontakt do starego środowiska nadal niedostępny. Zakończono dostępne poszukiwania bez rekonstrukcji C i bez udawania historycznego commita.

### 11 plików zgłoszonych w C — stan po weryfikacji
| Ścieżka w oryginalnym repo C | Status |
|---|---|
| `index.html` | B i 138.0 odzyskane jako paczki testowe; wersja C brak |
| `build_local_139_1.py` | brak |
| `service-core/history-projection.mjs` | brak |
| `service-core/storage-local.mjs` | brak |
| `service-core/legacy-138.mjs` | wersja B zachowana; zmiana C brak |
| `service-core/local.mjs` | wersja B zachowana; zmiana C brak |
| `tests/service_history.mjs` | brak |
| `tests/local_history_browser.py` | brak |
| `tests/browser_i18n.py` | brak |
| `tests/local_service_core.py` | brak |
| `service-core/ETAP-C.md` | brak oryginału, nie zastąpiono własnym dokumentem pod tą nazwą |

**Bilans:** 3/11 ścieżek mają odzyskany wcześniejszy odpowiednik B, ale 0/11 zweryfikowanych wersji z C. Pozostałe 8 oryginalnych plików nie jest dostępnych. Dodatkowo wcześniejsze skrypty testowe A/B, build 138, pełne repo i działające środowisko pozostają nieodzyskane.

## 3. Nowe rzeczywiste materiały i porównanie
| Oryginał w Library | Liczba plików | Integralność |
|---|---:|---|
| `BikeService-136.1-Firebase-test.zip` (1 749 563 B) | 7 | 3/3 manifest + CRC całego ZIP |
| `BikeService-137.0-Firebase-test.zip` (2 036 834 B) | 18 | 17/17 manifest + CRC całego ZIP |
| `BikeService-138.0-Hybrid-Premium-final-test.zip` (2 759 537 B) | 15 | 14/14 manifest + CRC całego ZIP |

- 136.1: oryginalne `firestore.rules`, pliki audytu synchronizacji, weryfikacji reguł i wdrożenia testowego, HTML. Reguły odzyskane z rzeczywistej paczki, nie odtwarzane; źródłowy raport potwierdza historyczny test 7/7 dla 99db08f. Obiekt Git i aktualne reguły wdrożone w chmurze niezweryfikowane. Reguły dopuszczają dane właściciela (`users/{uid}/syncRecords/{key}`), wersjonują rekordy i blokują bezpośrednie kasowanie. 137.0 raport odnosi się do tych reguł, ale paczka 137.0 nie zawiera osobnego `firestore.rules` — nie twierdzimy, że porównano plik w obu archiwach.
- 137.0: rzeczywisty harmonogram Cloudflare (`push-scheduler/worker.mjs`, `schema.sql`, `wrangler.example.toml`, `generate-keys.mjs`), moduły frontendowe PWA, raporty i HTML. 4 pliki klienta (`push-config.js`, `reminder-plan.js`, `service-notice-worker.js`, `service-notices.js`) są bajtowo identyczne we wszystkich trzech snapshotach 137.0, 138.0, B. W pliku `worker.mjs` jest filtr `next_try <= ?`, ustawienie dzierżawy przed wysyłką i czyszczenie `due`/`next_try` po sukcesie 2xx. Rekordy z `next_try NULL` nie spełniają warunku wyboru; to obserwacja kodu, nie diagnoza przyczyny. `wrangler.example.toml` zawiera Cron co 5 min, nie zawiera dodanego później `fetch_redirect_error`, a odzyskany worker nie ma zgłoszonej późniejszej diagnostyki. Nie odzyskano aktualnego `wrangler.toml`, zmian użytkownika w aktywnym Workerze ani bazy D1; nie ingerowano w usługę.
- 138.0: finalna paczka Hybrid Premium, 12 plików `public/`; 11/12 identycznych z B, różni się tylko HTML, a B dodaje 6 modułów silnika (razem 18). Oryginalny 138 HTML 2 514 455 B, SHA Git blob `bb754980d8ae43efa00140c4649366e1bf20f2d7`; B 2 535 544 B, SHA `ad29889bbb0edb3af26bb7c0438d323b8c8e24b7`. Porównanie liniowe (wliczając dane wbudowane): 5943 linii identycznych, 73→109 zastąpionych, 3 usunięte, 194 dodane. Raport 138 potwierdza bazę `b08ad06` i ostatnie poprawki od `372cf04`; końcowy `417b3d9` pochodzi z raportu przekazania i projektu 139.1, nie z odzyskanego obiektu Git. Nie przypisujemy paczce oryginalnego SHA commita. 138 jest realną podstawą porównania zachowania W1 względem B, nie gotowym buildem produkcyjnym.
- Wszystkie 3 testowe HTML miały identyczną niepustą konfigurację klienta Firebase środowiska testowego, różną od main i od `{}` w B. Na publiczną gałąź zapisano odłączone kopie z **jedyną zmianą** w `script#bikeServiceFirebaseConfig` na `{}`; oryginalne ZIP-y z pełną konfiguracją pozostają prywatne. Nie zapisano aktywnego `firebase.json` na gałęzi. Inne pliki kodu i zasobów zachowano bajtowo. Jawne mapowanie SHA w `historical-html-provenance.json`.

## 4. Zachowane problemy i bramki PM-00
- C: raport zgłasza 36/36 Node, 49 kombinacji obu edytorów, 12+12 parytetu strona/SW, import W1, pełny eksport, odzyskiwanie bez podwójnego kosztu. Wcześniejsza regresja 9/9, ostatnia 8/9 z jednym nieodczytanym wynikiem; JAR Firestore blokował emulator. Macierz 87 = 48 pass + 15 częściowych + 24 odłożone, niepełna. To wyniki historyczne, nie nowej sesji.
- W1/W2: W2 lokalnie, brak w starym W1 nowych warunków/trybu/strefy/historii i niektórych serwisów/kosztów; pełny eksport 139.1 zawiera oba. Aktualny Push według materiałów używał W1, co może powodować rozbieżności ocen. Bez C nie wolno włączać trwałych migracji ani utraty historii.
- Pierwszy test kalendarzowego PUSH zakończony niepowodzeniem przy zamknięciu pomimo Cron, `due`/`next_try` NULL; otwarcie przyniosło przypomnienie i przyszły termin, po wykonaniu serwisu termin pozostał. Następny test o północy 16.12.2026 nie ma wyniku; brak podstaw do ogłoszenia naprawy. Zabezpieczona statyczna wersja Worker 137 pozwala później porównać konfigurację i diagnostykę, ale wymaga odrębnej decyzji etapu D, dostępu do stanu testowego i nieprodukcyjnych testów. Nie wykonano naprawy.
- Etapy D/E odrębne; relacja covers, katalog dowodów, licencje i nazwa nadal otwarte. Etap C oczekuje akceptacji. Pełnej regresji po integracji nie wykonano.

## 5. Wyniki tej sesji i dalsza decyzja
34/34 wpisy trzech manifestów oryginalnych ZIP, CRC wszystkich 3 bez błędu; porównanie rzeczywistych plików i SHA. Wcześniejszy wynik DEV-01B: 19/19 nowych testów modułów, 16/16 kontroli składni, test przeglądarkowy zablokowany przed startem. Nie powtarzano 559 historycznych testów, 19 poprzednich ani żadnych historycznych prób w chmurze. Dodatkowe kontrole składni dotyczą wyłącznie nowo odzyskanych odłączonych kopii i harmonogramu; 20/20 zaliczonych (18 skryptów inline z trzech kopii i 2 pliki MJS harmonogramu), log `historical-static.log`. Brak nowej funkcjonalności.

**Rekomendacja:** main pozostaje tymczasowym punktem odniesienia; wynik odzyskania 138.0 + B pozwala znacznie lepiej porównać lokalną ewolucję bez trójstronnego merge z utraconym Git. 136.1 i 137.0 utrwalono jako oddzielne historyczne źródła dla W1/security i Push; nie mieszać ich z aktywnym wdrożeniem. Najpierw pozyskać ZIP C lub `.git` starego środowiska; jeśli użytkownik i PM-00 potwierdzą trwałą niedostępność, dopiero za zgodą rekonstrukcja wyłącznie C. Żadna wersja odzyskana nie zastępuje main i produkcji. Dokumentacja źródłowa z raportu przekazania zachowana osobno.
