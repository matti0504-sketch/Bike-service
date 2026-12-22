# BikeService • DEV-04E.3B-FINAL-PREP • odbiór lokalny do decyzji nadzoru

**REMOTE STOP**. Wyniki wykonawcy, bez niezależnego odbioru nowego pakietu. Rewizja badana abc043511dff14285b2633c8361120be6e9866b8 na feature/dev-04-push-notifications. Końcowy zapis dokumentacji i odczyty Git w CHECKPOINT.txt pakietu. Pliki względem candidate/dev-01c, wykaz względem repozytorium w fp/Zmiany.txt. Środowisko, polecenia i dowody w fp/Operator.md, fp/macierz.csv oraz evidence/fp.

| Zakres | Wynik i granica dowodu |
|---|---|
| FP-01 | PASS. fp/verify.py, git.log. PRE 75701d40b233f3792d0cf574288e9f695235bbdd ma bezpośrednich przodków 57c810c i c9495b0. Z 74 wpisów ZIP 72 pliki zgodne bajtowo z Git, dwa to checkpoint i manifest. CRC oraz skróty PRE, R2.1 i RB1 zgodne. Porównanie refów z PRE bez zmian chronionych gałęzi. |
| FP-02 | PRE-02-F-R PASS lokalnie. Odrębny lockfile. Linux x86_64, Node 24.22.3, npm 11.19.1, Miniflare 5.20261210.1 i dostarczany workerd 1.20261210.1. Zachowano 2026-03-01 i fetch_redirect_error. Przechwycony ruch, syntetyczny podpis, rzeczywiste fetch i logika sendDue R09. Odpowiedzi 200/201/204 zamknęły termin. 301/302/303/307/308 zakończyły się TypeError, zero kontaktów, nagłówków i danych u celu. Timeout 6 s i 503 zachowały termin z dzierżawą podobnie jak przekierowania. 404/410 oznaczyły wygaśnięcie z zachowaniem rekordu. Każdorazowo sprawdzono parę, epokę, rewizję i skrót. |
| FP-03 | PRE-06 BLOCKED. Właściciel potwierdził odrębne projekty i powiązanie NOTICE_DB w 3A. Git głównej strony wskazuje bikeservice-a9794 bez zatwierdzonej roli produkcyjnej. Kandydat ładuje konfigurację dynamiczną, lokalnie bez aktywnego projektu i celu. Odczyt obu publicznych stron zatrzymał się przed HTML (public.log). Nie potwierdzono efektywnej konfiguracji Vercel, VAPID, wyłączności pisarzy, kont i odbiorców. Zob. Wlasciciel.md. |
| FP-04 | ADR-004 PASS lokalnie dla jednej syntetycznej pary. Limit trzech prób z retry na zatwierdzone okno to wybór laboratoryjny wykonawcy. Domyślna odmowa. Szczegóły i granice zaufania w ADR-004.md. Dwa identyczne artefakty 9844 B, SHA-256 4d38da1d3ec30e7702e0dc787f6f50c81672f8ad9a2f341ad9787155a65cdccc. Oddzielny worker.diff. |
| FP-05 | M1–M3 PASS lokalnie. Pięć wymuszonych błędów po kolejnych ALTER cofnęło DDL i zachowało wiersz. Po utracie ACK ponowienie rozpoznało pełny cel. Odrzucono częściowy schemat, dodatkową kolumnę, brak indeksu i trigger bez dalszej zmiany. Dowód dotyczy błędu instrukcji i utraty odpowiedzi, nie awarii centrum danych. Integralność sprawdzona na odtworzonej kopii SQLite. Zdalna próba BLOCKED. |
| FP-06 | S01–S03 PASS. Próba w toku zakończyła się po STOP, opóźniony zapis przed UPDATE odrzucony, wcześniej zatwierdzony zapis zwrócił ACK po odcięciu. Trzy równoległe Cron dały jedną próbę. Powtórzenie po symulowanym wygaśnięciu lease zużyło kolejną. Istniejący stop.mjs zachowany. Warunki wygaszenia w Operator.md. |
| FP-07 | Procedury A–D gotowe do przeglądu. Przywracanie zdalne NOT RUN. Po przejęciu tylko STOP i naprawa do przodu. Nie można odzyskać nieudokumentowanych późniejszych operacji ze starej kopii. |
| FP-08 | 18/18 kryteriów A oraz dodatkowe kontrole lokalne PASS. A04–06, A11, A14b i bariery S02–03 korzystają również z bezpośredniego wywołania modułu Node nad lokalnym D1. A14/A17 korzystają z transition na syntetycznym magazynie. Hold po stronie serwera ustawiany laboratoryjnie. Nie testowano zdalnej synchronizacji stanu hold ani UID. |
| FP-09 | Dokumentacja, macierz dowodów, STOP/GO, instrukcje i przekrojowa mapa 20 scenariuszy na 16 grup. Wszystkie próby fizyczne NOT RUN. |

## Nieudane podejścia i ograniczenia

Pierwotne PRE-02-F FAIL, R2-10 BLOCKED i historyczne P07 FAIL pozostają bez zmian. P07-R odrębne. P08 dopuszcza powtórny alert. Pierwsze dwie konfiguracje Miniflare 5 odrzucone przez walidator (v4-options-failed.log, v5-options-failed.log). Laboratorium używa konwertera opcji. Pierwsza asercja pustego POST wykazała trzy niezerowe wskaźniki strumienia. Test sprawdza teraz faktyczną liczbę bajtów i oddzielnie brak Authorization. D1 odmówiło PRAGMA integrity_check (SQLITE_AUTH, pragma-failed.log). Bezpośrednia kontrola tą metodą BLOCKED, nie obchodzono ograniczeń wiązania.

Bez zmian aplikacji, public, R09, migracji, ADR-001–003 i RB1. Nie generowano buildu aplikacji. Bez ponawiania pełnych audytów. Zachowano D1/D2, autoApply=false, recovery hold, catalogue-network-v1, Hybrid Premium i subskrypcje. Nie zmieniano usług ani nie uruchamiano transportu. Dotychczasowy odbiór PM-00 dotyczy PRE i zakresów wskazanych w ADR-004.

## Źródła i gwarancje

Bezpośrednie strony zwracały 403 (network.log). Sprawdzono źródła oficjalnego [repozytorium Cloudflare](https://github.com/cloudflare/cloudflare-docs/tree/f5f01b59f1c700320c5ca39002b0fd2a40942d49/src/content) na tej rewizji.

- [Komunikat](https://developers.cloudflare.com/changelog/post/2026-11-28-fetch-redirect-error/) w changelog/workers/2026-11-28-fetch-redirect-error.mdx oraz [flagi](https://developers.cloudflare.com/workers/configuration/compatibility-flags/) w docs/workers/configuration/compatibility-flags.mdx i compatibility-flags/fetch-redirect-error.md. Wprowadzenie 28 XI 2026, domyślnie od 22 XII 2026. Przy wcześniejszej dacie wymagany opt-in. Badano faktyczne pierwsze żądanie i brak drugiego.
- [D1Database.batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) w docs/d1/worker-api/d1-database.mdx. Jedna uporządkowana transakcja, błąd instrukcji lub commit cofa całość. Zero zmienionych rekordów nie stanowi błędu SQL. Brak ręcznego BEGIN. Gwarancja nie obejmuje oddzielnych odczytów, CLI --file ani przywracania. Wymagana oddzielna próba syntetyczna i potwierdzona wyłączność.

## Decyzja

Niezależna weryfikacja lokalna możliwa. Wymagany odczyt właściciela oraz osobna decyzja PM-00 wyłącznie o ograniczonej kosztowo, izolowanej syntetycznej D1 i jednorazowym wykonawcy testu batch bez publicznych tras, dostaw i dostępu do obecnej D1. Wymaga ustalenia uprawnień, czasu życia i sprzątania. Każda ingerencja we właściwe środowisko wymaga późniejszego oddzielnego zatwierdzenia po zamknięciu STOP-GO.csv. Brak zgody na wdrożenie, aktywację W2, realny PUSH, zmiany kluczy, merge, pilotaż i DEV-05.
