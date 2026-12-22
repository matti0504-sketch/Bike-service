# Instrukcja operatora • REMOTE STOP

## Niezależne odtworzenie lokalne

Z katalogu candidate/dev-01c, na Linux x86_64, Node 24.22.3 i npm 11.19.1. Instalacja pobiera wyłącznie przypięte zależności npm. Wymagany loopback. Nie podłączać kont, kluczy ani baz zewnętrznych. Uruchomienie tworzy prywatne katalogi tymczasowe. Nie ustawiać OUT na historyczne dowody.

```bash
export FP_LAB="$(mktemp -d)"
cp fp/package*.json "$FP_LAB/"
npm ci --prefix "$FP_LAB" --ignore-scripts --no-audit --no-fund
OUT="$(mktemp -d)" bash fp/run.sh
```

Dwa odtworzenia lokalnego artefaktu muszą odpowiadać worker-lab.mjs i worker.diff. Pełne porównanie PRE wymaga checkoutu z historią i istniejących prywatnych pakietów, polecenie python3 fp/verify.py "$PRE_ZIP" "$R21_ZIP". Nie są potrzebne do testów. Poza repozytorium sprawdzić sha256sum -c SHA256SUMS z katalogu głównego rozpakowanego pakietu.

## Odcięcie i wygaszenie • warunki przyszłej zgody

W laboratorium odcięcie wykonuje UPDATE fp_gate SET enabled=0 WHERE slot=1. Sprawdź odczytem, zachowaj licznik. Nie uruchamiaj tego SQL na rzeczywistej bazie. Zarejestruj czas UTC, właściciela, wersję, ostatnią przyjętą operację i niezakończone próby bez identyfikatorów w logach współdzielonych.

Po osobnej autoryzacji infrastruktury operator zamyka wszystkie wejścia, w tym alternatywne domeny, stare wersje, klientów, retry, wydania podglądowe, wyzwalacze i ręczne trasy. Wstrzymuje Cron na wszystkich odbiorcach, odcina wysyłkę i zapisy, kieruje cały ruch na zatwierdzony pre3b/stop.mjs i sprawdza propagację oraz brak innych powiązań zapisujących. Nie ma obecnie potwierdzenia tych możliwości zdalnie.

- Dla każdego wywołania przyjętego przed granicą ustal prywatnie rezultat, wersję i czas zakończenia, również waitUntil. Uzgodnij liczby rozpoczętych i zakończonych wywołań z telemetrią wszystkich wersji, stanem D1 i wynikami transportu. Opóźniony ACK nie jest nowym zapisem. Rozlicz osobno brak ACK i każdy lease. Bez wiarygodnego stanu utrzymaj STOP.
- Wymagaj zerowej liczby nierozliczonych operacji i dwóch jednakowych prywatnych przekrojów bazy bez nowych claimów, zapisów lub prób, co najmniej przez dwa pełne okresy Cron po propagacji i ostatnim zakończeniu. Uwzględnij okno retry 15 min i TTL 3600 s dla wcześniej przyjętych dostaw. Przed kolejnymi próbami odczekaj do końca TTL i sprawdź stan urządzenia. Sam czas, HTTP 503 lub brak wpisów w logach nie są wystarczające. Nie kasuj dzierżaw ani subskrypcji. Gdy nie ma dowodu rozliczenia, nie otwieraj okna.

## Migracja • kolejność obowiązkowa po osobnych decyzjach

1. Najpierw próba na **odrębnej syntetycznej D1**, dopiero po zgodzie na jej utworzenie, limit kosztu i krótkotrwałe D1 Edit oraz izolowany wykonawca bez tras publicznych, PUSH i Cron. Osobny identyfikator, odrębna allowlista, odmowa przy ID istniejącej bazy. Użyć dokładnego input-schema.sql oraz fikcyjnego rekordu z migration.mjs. Sprawdzić M1–M3, utratę odpowiedzi i odczyt docelowego schematu. Usunięcie zasobu wyłącznie w zakresie zgody. Zachować zanonimizowane wyniki i wersje. Taka próba nie dopuszcza jeszcze migracji docelowej.
2. Przed właściwym oknem niezależny operator porównuje konto, wersje, konfigurację i ID z pre3b/target.json poleceniem python3 pre3b/guard.py "$PRIVATE/observed.json" (bez pola go). Potwierdź przez panel i wrangler d1 info rzeczywiste NOTICE_DB → bikeservice-test-reminders → 3e38f5f7-91cc-42a2-8bbf-088c34a87ca9 oraz bikeservice-push-test, 100% na 2207febe-1d80-44d7-8c37-98d0cbdd324a przed STOP. Jakakolwiek zmiana wymaga ponownego potwierdzenia. Zweryfikuj źródła, możliwość odtworzenia konfiguracji i zachowanie sekretów bez ich odczytu. Wykonaj odcięcie i wygaszenie powyżej.
3. Po odcięciu sprawdź sqlite_master, table_info, index_list, index_info, brak triggerów oraz zgodność ograniczeń i całego DDL z dev04er2/input-schema.sql. Sam migrate() nie porównuje każdego CHECK ani wszystkich modyfikatorów. Oczekiwane sześć pól i cztery indeksy wraz z automatycznymi. Przed rozpoczęciem wymagane potwierdzenie uprawnień, wersji CLI i pustego prywatnego katalogu właściciela poza Git. Poniższe czynności są przeznaczone wyłącznie dla przyszłego okna.

```bash
umask 077
DB=bikeservice-test-reminders
wrangler d1 info "$DB" --config "${CFG:?}"
date -u > "${PRIVATE:?}/cut.utc"
wrangler d1 export "$DB" --remote --config "$CFG" --output="$PRIVATE/before.sql"
sha256sum "$PRIVATE/before.sql" > "$PRIVATE/before.sha256"
sqlite3 -bail "$PRIVATE/rehearsal.sqlite" < "$PRIVATE/before.sql"
sqlite3 -bail "$PRIVATE/rehearsal.sqlite" 'PRAGMA integrity_check; PRAGMA table_info(device); PRAGMA index_list(device);'
wrangler d1 time-travel info "$DB" --config "$CFG" > "$PRIVATE/bookmark.txt"
```

4. Sprawdź prywatnie odtworzenie, zgodność każdego pola i liczby wierszy, aktualność bookmarku oraz brak ruchu od odcięcia. Bez ważnego punktu powrotu STOP. Wybrana metoda to dokładnie jedno wywołanie await migrate(env.NOTICE_DB) z dev04er2/migrate.mjs przez przyszłego jednorazowego kontrolowanego wykonawcę z pięcioma niezmienionymi instrukcjami migration.sql w **jednym batch**. Wymaga odrębnej akceptacji wykonawcy i bindingu. Nie udostępniać endpointu migracji. Nie używać CLI execute --file jako równoważnika, osobnych ALTER ani ręcznego BEGIN. Kontrole przed i po są poza transakcją, dlatego wymagana wyłączność.
5. Utrata odpowiedzi oznacza odczyt od nowa po ustaniu wykonania. Pełna baza wejściowa pozwala rozważyć ponowienie po wyjaśnieniu przyczyny. Pełny cel oznacza weryfikację bez powtórnego DDL. Stan częściowy, obcy lub niepewny oznacza STOP. Cel ma 11 kolumn, cztery indeksy, te same rekordy w sześciu polach i kolejno 0,0,NULL,NULL,0 w dodanych polach. Porównaj z prywatną kopią i zweryfikuj logiczne odtworzenie nowego eksportu. Wymagaj zgodnej wersji R09 z flagą, kontrolą ADR-004, testem odmowy obcego zapisu, potwierdzonym hold, stanem i anulowaniem w odizolowanej próbie przed jakimkolwiek przejęciem. Artefakt LAB_SINK nie jest wdrożeniowy. Brak dowodu oznacza STOP.

## Przywracanie

A. Przed migracją pozostaw odcięcie. Potwierdź niezmieniony stan wejściowy i brak W2. Przywrócenie uprzednio aktywnego eksportu wyłącznie po osobnej zgodzie, porównaniu źródła i pełnej konfiguracji, tras, bindingów, publicznego klucza i flag. Nie uznawaj samego ID poprzedniej wersji za kopię kodu.

B. Po migracji przed przejęciem sprawdź prywatny rejestr i całą bazę. Wymagaj dowodu braku przejęcia, zmian, późniejszych zapisów i dostaw. Preferuj poprawkę do przodu. Tylko przy pełnej zgodności i osobnej zgodzie rozważ przywrócenie świeżego bookmarku w oknie retencji, po zabezpieczeniu bieżącego stanu. Zweryfikuj sześć kolumn, indeksy, wartości, powiązania i subskrypcje, następnie A. Wątpliwość kieruje do C.

C. Od pierwszego przejęcia albo przy niepewności bezwzględny STOP i naprawa do przodu. Zakaz niechronionego Workera, cofnięcia bazy do starej kopii i rekonstrukcji z samego W1. Zabezpiecz aktualny stan, niezależne ACK, potwierdzone operacje i kopie. Porównuj per urządzenie całą sekwencję epok, rewizji, op_hash, anulowań null, endpoint i stan subskrypcji, expired, claim, wynik i późniejsze zapisy. Ten sam numer może skrywać zmianę przez stary kontrakt. Brak wiarygodnego źródła późniejszych operacji albo sprzeczne skróty oznaczają nadal zablokowane zapisy i dostawy. Próbę korekty wykonaj na izolowanej kopii. Wymagaj ponownego odbioru przed otwarciem.

D. Powrót aplikacji do oryginalnego 138.0-RB1 nie cofa infrastruktury. W kontrolowanym przejściu najpierw zatrzymaj planowanie i dostawy, rozlicz próby, dopuść wyłącznie zatwierdzone wersjonowane anulowanie, ACK i odczyt state zgodny z epoką, rewizją i skrótem. Pod aktywnym STOP nie istnieje wyjątek dla anulowania. Bez potwierdzenia utrzymaj blokadę. Zachowaj W2, W1, subskrypcję i trwały null, RB1 pracuje lokalnie. Powrót przez ADR-003 dopiero po właściwym kontrolerze, M08, sprawdzeniu profilu, generacji i braku hold, rotacji z poprzednim skrótem i aktualną projekcją, ACK i state. Nie aktywować zdalnie.
