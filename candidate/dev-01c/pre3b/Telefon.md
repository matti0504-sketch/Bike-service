# Jedna instrukcja dla właściciela • wszystkie próby NOT RUN

Dziś obowiązuje STOP. Zestaw do przyszłego okna po osobnej autoryzacji. Nie przesyłaj bazy, endpointów urządzeń, kluczy ani treści poświadczeń. Do ustalenia izolacji przekaż wyłącznie wynik porównania identyfikatorów i skrótów. Bez zmian w panelach potwierdź przypisanie obu domen, projekt i alias Vercel, wdrożony artefakt, wersje SDK i kontrolera, źródło publicznej konfiguracji PUSH, faktyczny Origin i odbiorcę /schedule. Porównaj lokalnie skróty SHA-256 zdekodowanego 65-bajtowego publicznego klucza z konfiguracji, dotychczasowego zatwierdzonego publicznego VAPID i subscription.options.applicationServerKey. Bez odczytu klucza prywatnego. Brak publicznego wzorca lub nierówność oznacza STOP. Potwierdź, że wyłącznie wyznaczone syntetyczne profile i urządzenie korzystają z planisty. Nie kopiuj danych innych urządzeń.

Po spełnieniu bramek z procedury wykonuj każdą próbę A ze wszystkimi przypisanymi poniżej rozszerzeniami 01–20. To obowiązkowe podpróby, a nie równoważność samych tytułów. Użyj Android Chrome i syntetycznych danych. Zapisz oznaczenie próby, wersję systemu, Chrome, tryb PWA, build, kontroler, godzinę UTC i Europe/Warsaw, stan zasilania oraz sieci. Dla każdej próby osobno odnotuj plan i ACK, odczyt state, claim Cron, odpowiedź dostawcy, faktyczne wyświetlenie w systemie, ID zdarzenia i wynik kliknięcia. Dowód urządzenia to zanonimizowane zdjęcie lub nagranie z godziną. HTTP 201 nie oznacza wyświetlenia. Dla oczekiwanego braku alertu zanotuj początek i koniec obserwacji, co najmniej dwa okna Cron i rozliczenie poprzednich prób oraz TTL. Niedostępny przypadek oznacz BLOCKED, nieudany FAIL. P08 nie gwarantuje pojedynczego alertu.

STOP oznacza przerwanie przez właściciela, odcięcie przez operatora i rozliczenie operacji w locie. „Anuluj” wymaga wersjonowanego null, ACK oraz zgodnego state. Sprzątaj tylko dane próbne, pozostaw subskrypcję i dotychczasową konfigurację. Nie używaj prawdziwej kopii D1 jako danych testowych.

|A|Warunek|Czynność|Oczekiwanie|Dowód|STOP|Sprzątanie|
|---|---|---|---|---|---|---|
|A01|Istniejąca zgoda i subskrypcja|Otwórz ponownie, porównaj lokalnie powiązanie|Ten sam odbiorca bez parowania|Wynik porównania i ekran zgody|Zmiana klucza lub odbiorcy|Zostaw uprawnienia|
|A02|Przyszły termin|Zamknij kartę bez wymuszenia zatrzymania Chrome|Alert właściwego zakresu po terminie|Czas Cron i alertu|Błędny zakres lub brak w ustalonym oknie|Anuluj|
|A03|Ekran wyłączony|Zablokuj telefon, poczekaj na termin, odblokuj|Udokumentowane doręczenie lub opóźnienie|Czas i ustawienia baterii|Brak rozliczenia|Anuluj, przywróć ustawienia|
|A04|Północ i rzeczywiste przejście DST|Zaplanuj dzień przed zmianą, porównaj dzień zwykły|Północ lokalna po 23/24/25 h|UTC i data cywilna|Przesunięcie daty|Anuluj, brak terminu DST zostaw BLOCKED|
|A05|h/km|Dodaj jazdę przekraczającą próg|Brak prognozy przed pomiarem, potem właściwa faza|Stan przed i po|Przedwczesny alert|Anuluj, usuń testową jazdę|
|A06|ANY i ALL|Przekrocz progi kolejno|ANY po pierwszym, ALL po ostatnim|Migawka i faza po każdym kroku|Rozbieżność|Anuluj, przywróć plan|
|A07|Dwa rowery|Zmień aktywny przed terminem drugiego|Właściwy rower i cykl|Etykieta i termin|Obce dane|Anuluj|
|A08|Zaplanowane A|Zmień na B, anuluj, ponów A|Nowsze null zachowane|ACK, state i odmowa A|Powrót A|Zweryfikuj brak terminu|
|A09|Brak sieci|Zmień termin dwukrotnie i przywróć sieć|Jedynie aktualna intencja|Numery operacji|Stara intencja|Anuluj|
|A10|Oczekująca operacja|Uruchom ponownie Android i Chrome|Trwała rezerwacja, brak cofnięcia|Numer przed i po|Utrata licznika|Wstrzymaj lub anuluj|
|A11|Dwa profile|Przełącz przed odbiorem, spróbuj starego linku|Brak wycieku i planowania z hold|Zanonimizowany ekran|Obcy alert|Wróć do profilu testowego|
|A12|Powiadomienie z linkiem|Kliknij przy zamkniętej aplikacji|Prawidłowy rower i zakres|Ekran docelowy|Obcy lub nieaktualny link|Zamknij, anuluj|
|A13|W1|Zatwierdź przejęcie, ponów W1|Nowa epoka, zapis W1 odrzucony|ACK, stan i 409|Skuteczny downgrade|Anuluj|
|A14|Przed RB1|Przerwij ACK, ponów identycznie, dopiero po kontroli otwórz RB1|STOP bez ACK, potem tylko lokalne W1|Stan, wersja kontrolera, zgodność kopii|Planowanie w RB1|Zamknij starsze karty|
|A15|Powrót po zmianie W1|Zweryfikuj M08, profil, generację, hold i projekcję|Przy hold odmowa. Po niezależnej zgodzie na transport rotacja od rewizji 1|Stany i zgodność historii|Utrata historii lub stary ACK|Anuluj, zachowaj kopie|
|A16|Zgoda odmówiona lub STOP|Włącz odcięcie i sprawdź kolejne okna Cron|Brak nowych prób i nieuprawnionych alertów|Liczniki, stan przeglądarki i próby w locie|Nowa próba lub niepewność|Pozostaw STOP do odbioru|

## Rozszerzenia 20 kryteriów źródłowych

**01 Otwarta aplikacja** (A 6,10,7). Na pierwszym planie dodaj jazdę, dwie korekty i serwis. Korekty nie tworzą nowego cyklu. Sprawdź zmianę terminu po serwisie i brak duplikatu.

**02 Tło** (A 2). Osobny przebieg z ukrytą kartą i inną aplikacją na wierzchu. Potwierdź tło i pojedynczy alert właściwego progu.

**03 Zamknięta karta** (A 2). Rozdziel zamknięcie karty, usunięcie Chrome z ostatnich aplikacji i pełne zamknięcie przeglądarki. Zanotuj stan procesu. Wymuszone zatrzymanie Androida to oddzielne ograniczenie.

**04 Wyłączony ekran** (A 3). Udokumentuj wygaszenie, tryb oszczędzania i odblokowanie bez otwierania aplikacji.

**05 Restart** (A 10). Odrębnie zrestartuj telefon oraz SW przed i po wyświetleniu. Śledź ID zdarzenia i P08. Drugi alert zgłoś, nie uznawaj tagu za dowód pojedynczego wyświetlenia.

**06 Offline i powrót sieci** (A 9,8). Przerwij połączenie przed ACK, przywróć po zmianie terminu i ponów. Odrzuć przestarzałą propozycję do czasu potwierdzenia świeżości.

**07 Kalendarz** (A 4,6). Sprawdź też niepełny ALL bez pomiaru, ostatni dzień miesiąca i luty przestępny. Zapisz lokalną północ i UTC.

**08 Godziny** (A 5,8). Przekrocz wyłącznie próg h po jeździe. Powtórz po świadomej zmianie planu. Bez prognozy w czasie.

**09 Kilometry** (A 5). Przekrocz wyłącznie km i porównaj Garaż, Harmonogram i uzasadnienie progu.

**10 ANY/ALL** (A 6,8). Dwa terminy kalendarzowe +60/+120 s, ANY pierwszy, ALL drugi, anulowanie do null. Sprawdź w migawce, nie oczekuj precyzji sekundowej Cron.

**11 Wiele rowerów** (A 7,12). Dwa rowery z tą samą czynnością, dwa odrębne cele.

**12 Odnośnik** (A 12). Kliknij w otwartej i ponownie uruchomionej aplikacji. Sprawdź bilet i zachowanie innych danych.

**13 Zmiana planu** (A 8,5). Odrzuć propozycję, następnie zatwierdź osobno. Sprawdź brak odczytu i alertu po anulowaniu, brak resetu kotwicy, aktualny próg po zgodzie.

**14 Profil** (A 11). Sprawdź starą epokę, konto i gościa, odmowę biletu i brak ujawnienia danych.

**15 Uprawnienia** (A 1,16). Na odrębnej zgodnej subskrypcji próbnej sprawdź odmowę, cofnięcie zgody i reload. Stan lokalny ma się wyłączyć. Nie unieważniaj zachowanej subskrypcji.

**16 Wygasła subskrypcja** (A 1,8,16). Tylko na zatwierdzonym wygasłym odbiorcy zbadaj 404 i 410 oraz zmianę terminu w locie. Stary kontrakt usuwa zgodny wpis, po przejęciu pozostaje chroniona granica. Nie kasuj aktywnego urządzenia.

**17 Ponowienie** (A 9,16). Dla kontrolowanego 503 i timeout sprawdź brak retry przed 15 min i późniejsze 201 z wyczyszczeniem terminu. Bez autoryzacji lub rzeczywistej obserwacji pozostaw BLOCKED.

**18 Aktualizacja SW** (A 8,13,15). Osobno zmień wersję SW w trakcie odczytu znacznika. Odmowa przy niepewnym kontrolerze, ponowna propozycja dopiero po network-only.

**19 Rollback RB1** (A 13,14,15). Dwa cykle z restartem i potwierdzonym kontrolerem. RB1 tylko w zakresie ADR-002 na zgodnym loopback. Na urządzeniu bez takiego środowiska pozostaw BLOCKED. Bez historycznego workera.

**20 Odzysk** (A 11,15,16). Odtwórz syntetyczną kopię ADR-001, ponów i zmień generację. Brak starego celu, brak wysyłki, zachowany hold. Nigdy nie usuwaj blokady na potrzeby próby.
