# DEV-03R2 • kontrola aktualności katalogu i regresja

**WIP.** Zakres lokalny do niezależnego odbioru nadzoru. Pełny katalog i dopuszczenie produkcyjne pozostają otwarte. Gałąź feature/dev-03-component-database, wejście 03b1ccf334f76825281a03f37ab8f0e32285e3ec. Testowany kod c496e7f2fdcda7d5c7d4d5ee82930dbf29d67f34. Kolejny commit zawiera dokumentację, manifest i dowody. SHA obu commitów zapisano w CHECKPOINT.txt po wysłaniu. Wykaz różnic w CHANGES.DEV03R2.txt.

## QA-03-06

1. **Zakres lokalny.** W2 zachowuje ograniczenie edytora do 127.0.0.1, localhost lub [::1], trybu offline i wyłączonej synchronizacji. Odpowiada to zakresowi kandydata i procedurze lokalnej ADR-002. ADR-001 reguluje kopie i zaufanie. Nie rozszerzono żadnego ADR. Sama wartość navigator.onLine nie potwierdza dostępności katalogu.
2. **Świeżość.** Pod blokadą W2, po odtworzeniu i przygotowaniu zapisu, bezpośrednio przed utworzeniem trwałego wpisu pending ponownie sprawdzamy wiązanie i integralność wydania. Bez kontrolera obowiązuje bezpośredni odczyt znacznika z kontrolą Resource Timing, transferu i braku przekierowania. Zmiana kontrolera unieważnia weryfikację. Nie wprowadzono drugiego silnika ani zmian replay.
3. **Aktywny kontroler.** Aplikacja sprawdza adres skryptu, aktywację i tożsamość z registration.active. Próba wymiany, oczekujący worker, utrata kontrolera lub zmiana rejestracji przerywają zgodę. MessageChannel przekazuje jednorazowe wyzwanie catalogue-network-v1. Odbiorca sprawdza origin, stronę i zakres. Wykonuje własny GET pod stały lokalny adres, poza obsługą fetch kontrolowanej karty, bez odczytu Cache Storage, poświadczeń, referera, przekierowań i fallbacku. Wymaga odpowiedzi basic HTTP 200 dla tego adresu, bez dodatniego Age, w ścisłym formacie wersji i SHA-256. Karta porównuje politykę, wyzwanie i wydanie. Do workera nie trafiają dane planu, profilu ani garażu. Oddzielny kanał nie zajmuje kolejki powiadomień.
4. **Odmowa.** Worker ma limit 4 s na żądanie, karta 5 s na potwierdzenie. Stary odbiorca nie potwierdza protokołu. Aplikacja informuje o braku potwierdzenia, pozostawia aktywny plan i dopuszcza zwykłą edycję offline. Po przywróceniu lokalnego serwera należy otworzyć formularz ponownie, porównać propozycję i potwierdzić ją odrębnie. Nie ma samoczynnego ponowienia decyzji.

Wymagany jest zaufany serwer plików lokalnych i spójna publikacja danych oraz znacznika. Rozwiązanie nie dowodzi autentyczności pochodzenia plików ani nie wyklucza celowego wystawienia całego starszego wydania przez operatora. Punkt kontroli to rozpoczęcie zatwierdzenia w dzienniku. Trwające odzyskanie już zaakceptowanej operacji zachowuje semantykę D1. Nie ma wspólnej transakcji z serwerem.

## Środowisko, procedura, ograniczenia

Linux, Node 24.22.3, Chromium 156, dane syntetyczne. Procedura zbiorcza w README.md i tests/dev03r2.sh. [Macierz](DEV-03R2-macierz-testow.csv), dowody w evidence/dev03r2. Brakuje kryterium QA-03-05 w poleceniu i bazie Git. Nadzór powinien przekazać identyfikator testu lub warunki odbioru. Nie domniemywano zaliczenia.

- tests/dev03r2_browser.py serwuje rzeczywisty build po HTTP na 127.0.0.1. Chromium rejestruje wcześniejszy skrypt o sprawdzonym SHA-256 3475712724fc91083fbb7b74b2dff79f36de10015635b1bb43beed053ceba8cd oraz bieżący skrypt pod tym samym URL. CDP emuluje sygnał offline karty, pozostawiając dostęp do lokalnego serwera. Nie emulowano funkcji kontrolera. Awarie wywołano lokalnie. Podczas pierwszej próby aktualizacja ze strony aplikacji nie wystartowała przy jej CSP. Test końcowy używa drugiej karty startowej tego samego originu. Zachowano worker-src 'none' w buildzie, który nie instaluje samoczynnie workera. Sprawdzono stronę objętą kontrolą już zarejestrowanego workera.
- qa06.log obejmuje poprzedni skrypt, starsze wydanie, dodatni Age mimo zgodnego identyfikatora, HTTP 503, przerwane połączenie, przekroczenie czasu i wymianę workera przy wstrzymanej odpowiedzi. Każda odmowa sprawdza cały widok magazynu W2 wraz z projekcją garażu i aktywny interwał W1. Po przywróceniu połączenia i ponownym otwarciu formularza potwierdzono próg testowy 125 h zamiast 200 h i ponowny odczyt po przeładowaniu. Są to heurystyki. marker.log obejmuje rzeczywisty brak kontrolera, próbę odpowiedzi z pamięci starego SW i dalszą edycję offline. dev03.log obejmuje drugą kartę, kontrolowaną zmianę wydania i konflikt rewizji. node.log zawiera test ograniczenia adresów.
- PWA lokalnie obejmuje kontrolę stron, instalację i wymianę Service Workera, manifest, ikony, start offline i powrót RB1. Brak próby instalacji aplikacji na fizycznym Androidzie. Dostawa PUSH przez CDP i funkcja wyświetlenia powiadomień są symulowane. Stan chmury i uwierzytelnienie w ADR-001 także są symulowane. Nie uruchomiono usług produkcyjnych.
- P07 zachowuje FAIL z zatwierdzonym odstępstwem. Worker 138.0 nadal przyjmuje nieznany schemat przy niewspieranym bezpośrednim powrocie. P07-R ocenia tylko pakiet RB1. P08 po przerwaniu między wyświetleniem a zapisem potwierdzenia nadal dopuszcza drugą próbę pod tym samym ID. Nie ma gwarancji jednokrotnego alertu. P11 obejmuje sterowane terminy ANY +60 s i ALL +120 s oraz anulowanie.

## Dane i wydanie

[Wykaz 11 braków i 21 otwartych spraw Quality A](DEV-03R-materialy.csv) pozostaje aktualny. Brak zmian danych, ponownego odzyskiwania i aktywacji badań. Zachowano autoApply=false, ustawienia własne, D1, D2 i ochronę danych odzyskanych. Nie zmieniano konfiguracji Firebase, Cloudflare ani PUSH. Bez DEV-04, merge, pilotażu i wdrożenia.

Dwa odrębne katalogi git archive z rewizji kodu. W obu python3 build_local_139_1.py oraz python3 rollback/build.py z nowymi plikami wyjściowymi. Porównanie cmp obu par i z RB1 DEV-02. Logi build.log oraz check.log. SHA256SUMS.DEV03R2 obejmuje kandydata poza własnym plikiem. Manifest w katalogu głównym ZIP obejmuje również CHECKPOINT.txt i buildy. Skan sygnatur kluczy, tokenów i prywatnych danych nie dowodzi braku wszystkich postaci danych osobowych.

| Build | Pliki | Bajty | SHA-256 |
|---|---:|---:|---|
| DEV-03R2 | 33 | 3594127 | d1f972530a3c85bf4c1c417ce8489fa3276620fd829e5eeec3438deb9868af5e |
| 138.0-RB1 | 17 | 3354811 | d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e |

## Zbiorczy wynik

**QA-03-06 PASS lokalnie** w czternastu wymaganych przypadkach i dodatkowym przypadku dodatniego Age. [15 szczegółowych kontroli](DEV-03R2-QA06.csv). QA-03-01–04 PASS. QA-03-05 NOT RUN, brak definicji. Rekomendacja niezależnego odbioru QA-03-06. Nie zamykać całego DEV-03.

Macierz DEV-03R2 zawiera 55 pozycji, 51 PASS, 1 FAIL (historyczny P07), 1 BLOCKED (źródła), 2 NOT RUN (QA-03-05 i produkcja z instalacją Android). Nie sumować pokrywających się grup i podtestów. Historycznej macierzy 87 nie zmieniano ani nie przypisywano jej wyników nowej rewizji.

| Grupa | Wynik | Dowody w evidence/dev03r2 |
|---|---|---|
| Node.js, w tym D2 i ograniczenia lokalne | 88/88, bez pominięć | node.log |
| D1-R01–23 | 23/23, zachowane W1/W2, kotwice, koszty, historia i cykle | d1_browser.log, d1_storage.log, node.log i oba ADR |
| ADR-001 | T01–22 lokalnie, T20–21 przez transfer i konflikt M05–08 | adr001.log |
| M08 | blokada, potwierdzenie, awaria, wznowienie, kolejna jazda | adr001.log, adr002.log |
| ADR-002, P07-R | RB01–20, w tym restart, dwa powroty i brak wysyłki | adr002.log |
| Formularze, katalog | 7 języków przy 320 i 430 px, zapis wariantu w obu projekcjach | dev03.log, catalog4.log, electric.log |
| Powiadomienia lokalne | zgodność ekranów, cykli i progów oraz blokada wysyłania | channels4.log, notice_bridge.log, calendar.log, worker.log |
| PWA | manifest bez błędów, trzy poprawne ikony, start offline 320/390 px bez błędów strony | pwa.log, offline.log |

Kontrola składni, zakresu i git diff --check bez błędów. Skan kodu i buildów wykazał jedno dopasowanie wzorca adresu e-mail w tests/dev03r2.test.mjs wiersz 8. To syntetyczny URL z nazwą użytkownika na domenie zarezerwowanej .invalid sprawdzający odrzucanie podszycia pod localhost. Brak wykrytych sekretów. Pliki źródłowe katalogu, historyczne materiały, konfiguracja i dokumenty ADR pozostały bez zmian.
