# PRE-07–09 • procedura przyszłego okna • STOP

Polecenia poniżej są materiałem dla uprawnionego operatora po odrębnej zgodzie PM-00. Nie uruchamiano Wrangler, żadnego wdrożenia ani polecenia D1 remote. Brak przypiętej i potwierdzonej wersji Wrangler na tym stanowisku. Użyć w przyszłości kontrolowanego CLI z potwierdzoną składnią i wersją. Przy braku zgodności przerwać. Żadnego automatycznego uruchomienia całego dokumentu.

## Dostępy i koszty

Właściciel potwierdza konto Cloudflare i projekt Firebase, prywatny katalog kopii oraz odtworzenie sekretów bez publikacji. Nadzór wymaga odczytu historii wersji, tras, triggerów, bindingów, ograniczonych metryk i uprawnień Firebase, aliasu/artefaktu Vercel, reguł i dozwolonych domen. Operator okna wymaga krótkotrwałego dostępu tylko do właściwego konta i zasobów Workers Scripts Edit, sterowania wersjami, trasami i wyzwalaczami w potrzebnym zakresie, D1 Read/Edit wraz z eksportem i przywracaniem. Jeżeli uprawnienia konta są szersze, wymaga to dodatkowej akceptacji. Osobna zgoda dla Hostingu testowego i urządzenia. Bez prawa do zmiany drugiego projektu, kluczy lub reguł przy okazji okna.

Sprawdzić przed zgodą bieżące plany i ceny. 288 uruchomień Cron/dobę, do 2880 wyborów do dostawy/dobę przy pełnych partiach, nie limit wszystkich odczytów ani gwarancja dostawy. Doliczyć ruch klientów i ponowienia, CPU, logi 100%, odczyty i zapisy D1 wraz z indeksami, miejsce na bazę, eksport, odtworzenie i transfer, Hosting, odczyty Firestore oraz testowe urządzenie. 50 to limit aplikacji, rekordy chronione pozostają zajęte. Bez danych taryfowych nie potwierdzono zerowego kosztu. Ustalić budżet, właściciela alarmu i odcięcie przy przekroczeniu. Bez Actions, bez nowych opłat autoryzowanych w PRE.

## 1. Zamrożenie konfiguracji i kontrola celu

W katalogu candidate/dev-01c. Operator najpierw ustala prywatny katalog poza repozytorium i eksportuje do PRIVATE jego bezwzględną ścieżkę. CFG to prywatna, sprawdzona kopia **pełnej** konfiguracji Wrangler w formacie JSON dla istniejącego Workera, z tym samym kontem, kompatybilnością, bindingami, APP_ORIGIN, VAPID_SUBJECT, istniejącymi nazwami sekretów, trasami i obserwowalnością. Bez wartości sekretów w pliku. target.json służy wyłącznie porównaniu. Nie konstruować wdrożenia z niepełnej listy. Kontroler ręcznie przygotowuje observed.json z wymienionych faktów, bez pola go i bez danych urządzeń. Narzędzie porównawcze nie dowodzi autentyczności odczytu.

```bash
umask 077
: "${PRIVATE:?}" "${CFG:?}"
W=bikeservice-push-test
DB=bikeservice-test-reminders
wrangler --version
wrangler whoami
wrangler deployments list --name "$W" --config "$CFG"
wrangler versions view 2207febe-1d80-44d7-8c37-98d0cbdd324a --name "$W" --config "$CFG"
wrangler versions view f87a3ae7-8a29-4bc4-ba96-7f0daafa507c --name "$W" --config "$CFG"
wrangler d1 info "$DB" --config "$CFG"
python3 pre3b/guard.py "$PRIVATE/observed.json"
sha256sum --quiet -c pre3b/artifacts.sha256
```

Porównać 100% ruchu i payload źródeł z eksportem. Poprzedni kod pozyskiwać wyłącznie przez istniejący odczyt jeśli dostępny. Widok metadanych nie oznacza dostępu do źródeł. Niezgodność flagi, brak mapy wszystkich zapisujących wersji, brak izolacji lub niepewny stan kluczy oznaczają STOP.

## 2. Odcięcie, również awaryjne

Przed dopuszczeniem testu przygotować i przećwiczyć w zgodnej izolacji wersję STOP. Szablon pre3b/stop.mjs odpowiada 503 bez dostępu do D1, scheduled nic nie wysyła. Nie jest wersją aplikacji ani gwarancją natychmiastowego odcięcia. Poniższe czynności wymagają zgody również na przejściową niedostępność. Najpierw zabezpieczyć kontrolę wszystkich tras i zapisów innych klientów, zablokować inicjowanie żądań, zatrzymać wyzwalacz w panelu Workers → bikeservice-push-test → Settings → Triggers po prywatnym utrwaleniu dokładnej definicji. Nie odtwarzać przesunięcia minut z przybliżonej częstotliwości. Nie rejestrować drugiego Cron. Wersje publikować pojedynczo, nigdy z podziałem ruchu. Przy każdym upload sprawdzić, czy CLI zachowuje wszystkie bindingi i sekrety. Brak gwarancji oznacza STOP przed uploadem.

```bash
wrangler versions upload pre3b/stop.mjs --name "$W" --config "$CFG" --no-bundle
# Po kontroli zwróconego identyfikatora oraz konfiguracji, również awaryjnie
wrangler versions deploy "${STOP_VERSION:?}@100%" --name "$W" --config "$CFG"
wrangler deployments list --name "$W" --config "$CFG"
```

Wymagać dowodu propagacji odcięcia na każdej trasie i braku nowych claim, zapisów i dostaw. Rozliczyć procesy w locie, dzierżawy 15 minut, odpowiedzi dostawcy i TTL 3600 s. Nie zakładać, że czas sam rozlicza próbę. Brak potwierdzenia oznacza utrzymanie odcięcia i STOP migracji. Jeśli poprzednią wersję może obsłużyć jakakolwiek trasa, nie wolno dopuścić przejęcia.

## 3. Świeża kopia i migracja

Właściciel wcześniej odtworzył swoją kopię. Nie powtarzać obecnie. Dopiero bezpośrednio w zatwierdzonym oknie zapisać UTC, świeży eksport prywatny i bookmark. Katalog pusty, dostęp ograniczony, kopia szyfrowana przez właściciela, bez przesyłania do Codexa. Próba odtworzenia wyłącznie na odizolowanym stanowisku właściciela. Bez prawdziwych danych w logach współdzielonych.

```bash
date -u > "$PRIVATE/cut.utc"
wrangler d1 export "$DB" --remote --config "$CFG" --output="$PRIVATE/before.sql"
sha256sum "$PRIVATE/before.sql" > "$PRIVATE/before.sha256"
sqlite3 -bail "$PRIVATE/rehearsal.sqlite" < "$PRIVATE/before.sql"
sqlite3 -bail "$PRIVATE/rehearsal.sqlite" 'PRAGMA integrity_check; PRAGMA table_info(device); PRAGMA index_list(device); SELECT COUNT(*) FROM device;'
wrangler d1 time-travel info "$DB" --config "$CFG" > "$PRIVATE/bookmark.txt"
wrangler d1 execute "$DB" --remote --config "$CFG" --command="PRAGMA table_info(device)"
wrangler d1 execute "$DB" --remote --config "$CFG" --command="PRAGMA index_list(device)"
wrangler d1 execute "$DB" --remote --config "$CFG" --command="SELECT type,name,sql FROM sqlite_master WHERE tbl_name='device'"
```

Potwierdzić aktualny Bookmark ID, jego okres ważności i brak zapisów od granicy. Porównać zawartość prywatnie, nie tylko liczbę wierszy. Sprawdzić PK id, unikalny endpoint, device_next(next_try), device_touched(touched), 6 kolumn wejściowych i brak triggerów. 11 zgodnych kolumn oznacza pominięcie DDL. Stan inny lub niepewna historia migracji oznacza STOP. Nie uruchamiać input-schema.sql na istniejącej bazie.

Jednostka migracji to pięć ADD COLUMN z dev04er2/migration.sql, dokładnie w kolejności z migrate.mjs. Lokalnie potwierdzono atomowość D1 batch. **Zdalny import pliku przez CLI jest inną ścieżką.** Poniższe polecenie wolno rozważyć tylko po dowodzie atomowego wykonania całego pliku w wybranym CLI z testem wymuszonej awarii na izolowanej bazie syntetycznej i odrębnej zgodzie na równoważność. Obecnie BLOCKED. Bez tego dowodu wymagana osobna autoryzacja kontrolowanego wykonawcy D1 batch z tym samym sprawdzeniem schematu. Nie dzielić DDL na pięć wywołań.

```bash
wrangler d1 execute "$DB" --remote --config "$CFG" --file=dev04er2/migration.sql
wrangler d1 execute "$DB" --remote --config "$CFG" --command="PRAGMA quick_check"
wrangler d1 execute "$DB" --remote --config "$CFG" --command="PRAGMA table_info(device)"
wrangler d1 execute "$DB" --remote --config "$CFG" --command="PRAGMA index_list(device)"
wrangler d1 execute "$DB" --remote --config "$CFG" --command="SELECT COUNT(*) AS total, SUM(CASE WHEN epoch=0 AND revision=0 AND expired=0 AND op_hash IS NULL AND lease IS NULL THEN 1 ELSE 0 END) AS initial_state FROM device"
wrangler d1 export "$DB" --remote --config "$CFG" --output="$PRIVATE/after.sql"
```

Odtworzyć drugą kopię prywatnie. Porównać w obie strony EXCEPT dla sześciu pól id, token_hash, endpoint, due, next_try, touched. Wynik obu pusty, wszystkie indeksy identyczne i poprawne wartości początkowe. Nie ujawniać różnic w logach. Nie zmieniać _cf_KV. Błąd lub przerwanie oznacza ponowny odczyt schematu przed decyzją, bez ślepego powtarzania.

## 4. Wersja chroniona i próby

```bash
wrangler versions upload dev04er2/worker.mjs --name "$W" --config "$CFG" --no-bundle
wrangler versions view "${R09_VERSION:?}" --name "$W" --config "$CFG"
wrangler versions deploy "${R09_VERSION:?}@100%" --name "$W" --config "$CFG"
wrangler deployments list --name "$W" --config "$CFG"
```

To szablon przyszłych poleceń, nie dopuszczenie wdrożenia. Pod osobnym ograniczeniem dostępu i bez Cron sprawdzić zgodność Origin, brak odczytu obcego urządzenia, OPTIONS, prawidłowy state, wersję, zapis, null, identyczne retry, odmowę starszej rewizji, odrzucenie legacy z enrollment po przejęciu i zachowanie istniejącej subskrypcji. Zapisy urządzenia i przejęcie dopiero po odrębnej zgodzie. Wcześniej jedynie odczyt i negatywne próby na syntetycznej kopii.

Obecny klient offline nie ma zdalnego przełącznika. Wymagana osobna decyzja PM-00 o adapterze ograniczonym do jednego zatwierdzonego urządzenia, modelu izolacji i operatorze. Serwer R09 nie ma listy dozwolonych urządzeń dla Cron. Bez pewności wyłączności nie włączać Cron. Nie wpisywać publicKey ani localSchedule do buildu w celu obejścia bramki. Przyszłe przejęcie wymaga potwierdzonej tożsamości, aktualnego kontrolera, zgodności M08, braku hold, aktualnej projekcji, jawnej zgody na rotate z poprzednim op_hash, nowej epoki, rewizji 1 i zgodnego ACK oraz state. Nie aktywować W2 globalnie. Dopiero po dodatkowej zgodzie na rzeczywistą wysyłkę przywrócić dokładnie jeden pierwotny trigger i potwierdzić jego wykonanie, następnie Telefon.md. Jakakolwiek niepewność oznacza procedurę STOP i Powrot.md.

## Porównanie kopii w kroku 3

Po przyszłym autoryzowanym eksporcie after.sql, przed przejęciem i przy braku zmian W1, uruchomić wyłącznie prywatnie. Plik after.sqlite nie może istnieć przed importem. Oczekiwane dwa wyniki ok oraz cztery zera. Każdy inny wynik oznacza STOP.

```bash
SQL="$PWD/pre3b/compare.sql"
( cd "$PRIVATE" && test -f rehearsal.sqlite && test ! -e after.sqlite &&
  sqlite3 -bail after.sqlite < after.sql &&
  sqlite3 -bail -readonly rehearsal.sqlite < "$SQL" )
```
