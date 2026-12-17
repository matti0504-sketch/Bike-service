# DEV-04E.3–E.5 • plan do odrębnej autoryzacji

Żadna z poniższych czynności na usługach ani urządzeniach nie została wykonana. Każdy etap wymaga odrębnego wskazania przez PM-00 zasobów, okna, wykonawcy, limitu wydatków, urządzeń i kryteriów STOP. Właściciel odpowiada za uprawnienia, prywatne kopie i urządzenia. Nadzór sprawdza dowody i zatwierdza przejścia.

## DEV-04E.1 • stan wejścia i braki

Według odczytu właściciela aktywny Worker bikeservice-push-test ma wersję 2207febe-1d80-44d7-8c37-98d0cbdd324a. Eksport dev04er2/active.mjs ma 6399 B i SHA-256 4a3cf656d1ffd44d602ddc82b89a6655ed7ff8a4ec309c09004a6536e6806587. Przy kolejnej zgodzie na odczyt właściciel powinien sprawdzić szczegóły wersji f87a3ae7-8a29-4bc4-ba96-7f0daafa507c w historii wersji lub przez udokumentowany odczyt wersji tylko w ramach posiadanych uprawnień. Zachować prywatnie źródło i sumę, jeśli interfejs je zwraca. Bez rollbacku, nadawania dostępu i ujawniania sekretów. Brak kodu nadal odnotować jako ograniczenie.

NOTICE_DB wskazuje bikeservice-test-reminders. Cron co pięć minut, data zgodności 2026-03-01, flaga fetch_redirect_error. Hosting bikeservice-test kieruje do /schedule Workera. Drugi projekt bikeservice-a9794 ma nieskonfigurowany domyślny Hosting. Ten fakt nie rozstrzyga izolacji. Potwierdzić dokładny Origin, SDK, projekt Auth, Firestore, hosting, routing, wiązania, historię migracji i rozdzielenie baz, subskrypcji i sekretów. Test lokalny bez rozpoznanej flagi nie gwarantuje zgodności. Do zamknięcia potrzebny zgodny runtime lub rozstrzygnięcie dostawcy oraz ponowna próba zachowania przekierowań.

## E.3 • przygotowanie izolacji, kopii, migracja i przywracanie

1. Właściciel weryfikuje minimalny dostęp odczytowy do wersji, zasobów, planów i liczników. Oddzielny wykonawca okna potrzebuje uprawnień do zatrzymania routingu, zapisów, zmian Workera i wyzwalaczy, odczytu, eksportu, migracji i odtworzenia wyłącznie dedykowanej D1. Zmiana klienta wymaga osobnego dostępu do testowego Hostingu. Brak dostępu oznacza STOP. Nie rozszerzać samodzielnie uprawnień. Potwierdzić koszty zapytań i czasu CPU Workera, wierszy D1 odczytanych i zapisanych, indeksów, miejsca, transferu, kopii, logów, Hostingu i testowych urządzeń. Około 288 wywołań Cron na dobę przy interwale pięciu minut. Odczyty zależą od planu zapytań i liczby zapisów. Zweryfikować cennik, aktualne limity i bufor przed oknem, przerwać po przekroczeniu budżetu. Nie zakładać darmowego działania.
2. Przećwiczyć niezależne od klienta odcięcie wszystkich zapisów, Cron i transportu wyjściowego. Zabezpieczyć konfigurację, harmonogram, wersje, dostęp do odtworzenia sekretów bez drukowania wartości. Zatrzymać dopływ, uzyskać dowód zakończenia aktywnych wywołań i rozliczyć lease 15 min, próby i odpowiedzi dostawcy. Sam upływ 15 min nie dowodzi braku sygnałów w drodze. TTL wynosi 3600 s. Brak pewności oznacza dalsze odcięcie. P08 nadal dopuszcza powtórny alert.
3. Przy wstrzymanych zapisach zapisać granicę UTC. Wykonać prywatny szyfrowany eksport z kontrolą sum i ograniczonym dostępem, odtworzyć do odizolowanej kopii bez Cron, sprawdzić integralność, sqlite_master, UNIQUE, indeksy i zgodność wszystkich rekordów bez publikowania ich danych. Uzyskać świeży bookmark Time Travel. Bookmark nie zastępuje niezależnej kopii. Brak dowodu izolacji, skutecznej blokady, kopii lub bezpiecznego odtworzenia oznacza STOP.
4. Najpierw próba na kopii. Zweryfikować device według dev04er2/input-schema.sql, dwa indeksy użytkownika i dwa automatyczne, brak dodatkowych triggerów. Nie wykonywać wejściowego CREATE na istniejącej bazie. Jedna transakcja D1 batch według dev04er2/migrate.mjs i migration.sql. W kolejności epoch INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 0, op_hash TEXT, lease TEXT, expired INTEGER NOT NULL DEFAULT 0. Kolumny tekstowe początkowo NULL. Bez zmian _cf_KV. Powtórzenie przy zgodnym stanie docelowym niczego nie zapisuje. Niepełny schemat oznacza STOP. Porównać liczbę, id, token_hash, endpoint, due, next_try, touched i wszystkie indeksy ze stanem sprzed zmiany. Sprawdzić ponowienie, R09 i odtworzenie chronionych rekordów.
5. Dopiero po odrębnej zgodzie na właściwe okno powtórzyć pod blokadą. Przełączyć wszystkie trasy i Cron na zgodny serwer przed pierwszym przejęciem. Wykluczyć stary kod i niejednorodne kierowanie ruchu. Zachować VAPID, subskrypcje, wiązania, Firebase i częstotliwość Cron. Wykonać próbę bez dostawy i bez ruchu użytkowników. Przerwać przy dowolnej rozbieżności, utraconym ACK, błędzie pojemności, niepewnej dzierżawie lub zapisie starszej wersji.
6. Przywracanie przed przejęciem dopuszcza zweryfikowany eksport oryginału tylko z odpowiadającym mu stanem sprzed zmian i rozliczeniem późniejszych operacji. Po przejęciu wyłącznie serwer z równoważną ochroną lub utrzymanie STOP. Żadnego automatycznego downgrade. Time Travel może utracić rewizje, rotacje i anulowania. Odtworzyć w izolacji, uzgodnić późniejsze potwierdzenia z niezależnym stanem, zweryfikować granice i dzierżawy. Sam device nie stanowi dziennika operacji. Brak wiarygodnej granicy oznacza STOP dla danego urządzenia. Wznowienie dopiero po niezależnej kontroli. Szczegóły w dev04er2/RESTORE-R2.md.

## E.4 • kontrolowane próby klienta

Po potwierdzeniu zgodności serwera ocenić osobno integrację transportu z rzeczywistym kontrolerem i zaufanym odczytem projekcji. Ten pakiet nie uruchamia takiego transportu. Najpierw izolowany klient W1, następnie jedno jawne przejęcie, potwierdzenie wersji i CAS, regresja starych zapisów, później dopiero autoryzowany test dostawy na wyznaczonym urządzeniu. Zachować blokadę odzyskiwania. Nie kopiować do laboratorium rzeczywistych danych innych użytkowników. Sprawdzić procedurę odcięcia przed testem. Poniższe przypadki są NOT RUN.

### Android Chrome • instrukcja dla właściciela

Użyć jednego zatwierdzonego urządzenia i syntetycznego garażu. Zapisać wersje Androida, Chrome, aplikacji i kontrolera, tryb PWA, strefę Europe/Warsaw, baterię, sieć, UTC i czas lokalny. Dla każdej próby oddzielić przyjęcie harmonogramu, claim, status dostawcy, wyświetlenie i kliknięcie. Anonimizować zrzuty, podawać tylko testowe oznaczenie, epokę, rewizję i wynik porównania. Nigdy endpoint, treść tokenu, identyfikatory kont ani prywatne rekordy. STOP oznacza odcięcie według E.3 i sprawdzenie sygnałów w locie. Sprzątanie tylko po potwierdzonym bezpiecznym stanie, bez usuwania subskrypcji. „Anuluj” oznacza wersjonowane null, sprawdzony ACK i state.

|Warunek|Czynność właściciela|Oczekiwanie|Dowód|STOP|Sprzątanie|
|---|---|---|---|---|---|
|Istniejąca zgoda i subskrypcja|Otwórz ponownie, porównaj lokalnie powiązanie|Ten sam odbiorca bez parowania|Wynik porównania i ekran zgody|Zmiana klucza lub odbiorcy|Zostaw uprawnienia|
|Przyszły termin|Zamknij kartę bez wymuszenia zatrzymania Chrome|Alert właściwego zakresu po terminie|Czas Cron i alertu|Błędny zakres lub brak w ustalonym oknie|Anuluj|
|Ekran wyłączony|Zablokuj telefon, poczekaj na termin, odblokuj|Udokumentowane doręczenie lub opóźnienie|Czas i ustawienia baterii|Brak rozliczenia|Anuluj, przywróć ustawienia|
|Północ i rzeczywiste przejście DST|Zaplanuj dzień przed zmianą, porównaj dzień zwykły|Północ lokalna po 23/24/25 h|UTC i data cywilna|Przesunięcie daty|Anuluj, brak terminu DST zostaw BLOCKED|
|h/km|Dodaj jazdę przekraczającą próg|Brak prognozy przed pomiarem, potem właściwa faza|Stan przed i po|Przedwczesny alert|Anuluj, usuń testową jazdę|
|ANY i ALL|Przekrocz progi kolejno|ANY po pierwszym, ALL po ostatnim|Migawka i faza po każdym kroku|Rozbieżność|Anuluj, przywróć plan|
|Dwa rowery|Zmień aktywny przed terminem drugiego|Właściwy rower i cykl|Etykieta i termin|Obce dane|Anuluj|
|Zaplanowane A|Zmień na B, anuluj, ponów A|Nowsze null zachowane|ACK, state i odmowa A|Powrót A|Zweryfikuj brak terminu|
|Brak sieci|Zmień termin dwukrotnie i przywróć sieć|Jedynie aktualna intencja|Numery operacji|Stara intencja|Anuluj|
|Oczekująca operacja|Uruchom ponownie Android i Chrome|Trwała rezerwacja, brak cofnięcia|Numer przed i po|Utrata licznika|Wstrzymaj lub anuluj|
|Dwa profile|Przełącz przed odbiorem, spróbuj starego linku|Brak wycieku i planowania z hold|Zanonimizowany ekran|Obcy alert|Wróć do profilu testowego|
|Powiadomienie z linkiem|Kliknij przy zamkniętej aplikacji|Prawidłowy rower i zakres|Ekran docelowy|Obcy lub nieaktualny link|Zamknij, anuluj|
|W1|Zatwierdź przejęcie, ponów W1|Nowa epoka, zapis W1 odrzucony|ACK, stan i 409|Skuteczny downgrade|Anuluj|
|Przed RB1|Przerwij ACK, ponów identycznie, dopiero po kontroli otwórz RB1|STOP bez ACK, potem tylko lokalne W1|Stan, wersja kontrolera, zgodność kopii|Planowanie w RB1|Zamknij starsze karty|
|Powrót po zmianie W1|Zweryfikuj M08, profil, generację, hold i projekcję|Przy hold odmowa. Po niezależnej zgodzie na transport rotacja od rewizji 1|Stany i zgodność historii|Utrata historii lub stary ACK|Anuluj, zachowaj kopie|
|Zgoda odmówiona lub STOP|Włącz odcięcie i sprawdź kolejne okna Cron|Brak nowych prób i nieuprawnionych alertów|Liczniki, stan przeglądarki i próby w locie|Nowa próba lub niepewność|Pozostaw STOP do odbioru|

## E.5 • zamknięcie prób

Rozliczyć wszystkie przypadki z czasem i wersją, zebrać także odmowy i nieudane próby. Porównać konfigurację i stan z wejściem, potwierdzić zachowanie subskrypcji, brak aktywnych harmonogramów próbnych oraz brak nieuprawnionych alertów. Rozliczyć koszt i retencję prywatnych kopii. Przekazać nadzorowi raport i decyzję o dalszym utrzymaniu STOP. Brak automatycznej zgody na pilotaż lub produkcję.
