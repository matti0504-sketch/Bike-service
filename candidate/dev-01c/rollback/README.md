# 138.0-RB1 • ADR-002

Lokalna pochodna 138.0, wyłącznie gość na 127.0.0.1. Używaj wydzielonego profilu Chromium i danych syntetycznych. Nie instaluj oryginalnego workera 138.0. Nie wdrażaj. Bez logowania, powiadomień i sieci zewnętrznej. Komunikat W1 niesie wyłącznie stan wyłączenia. Nie używaj dla kont Google ani przy nierozstrzygniętym konflikcie.

## Procedura

1. Zweryfikuj SHA256SUMS po rozpakowaniu RB1. W osobnym katalogu rozpakuj build C-R. Udostępniaj na przemian wyłącznie jeden z tych katalogów pod tym samym originem, np. `python3 -m http.server 8765 --bind 127.0.0.1 --directory /ścieżka/do/katalogu`. Wymagany jest katalog główny / i stały port. Nie udostępniaj całego repozytorium.
2. Przy aktywnym C-R otwórz /return.html i aktywuj odbiornik. Wymagaj „CR ready”. Używaj C-R offline (w automacie routing lokalny Playwright przy navigator.onLine=false). Upewnij się, że lokalny magazyn W2 jest gotowy, zgodny z W1, bez oczekującej operacji. Wyeksportuj W1, pełny W2 i zachowaj oddzielnie potwierdzenie ADR-001. Zamknij karty i wyłącz emulację offline na czas przełączenia. Zachowaj profil, port i pamięć witryny.
3. Zmień katalog serwera na RB1. Otwórz / i przygotuj wycofanie. Wymagane są potwierdzenie odbiorcy C-R, blokada wysyłki i zweryfikowana kopia w bazie bs-controlled-rollback. Jeśli widzisz „waiting”, potwierdź aktywację. Dopiero kontrolowana karta /rollback.html otwiera garaż W1. Nie używaj bezpośredniego URL. Po odświeżeniu, przerwaniu lub restarcie zacznij ponownie od /. Nowa sesja unieważnia poprzednią. Nie kasuj pamięci witryny ani blokady.
4. Zamknij karty. Przywróć serwer C-R i wejdź na /return.html. Kliknij aktywację i poczekaj na „CR ready”. Otwórz C-R offline. Jeżeli zmieniono W1, użyj M08, sprawdź różnice, zapisz obie wersje, zaakceptuj tylko jednoznaczne zmiany albo anuluj. Nie wymuszaj scalenia. Blokada wysyłki pozostaje.
5. Przy STOP wróć przez bramkę C-R. Sprawdź dostępne miejsce i bieżący profil. Zachowaj kopie. Przy uszkodzeniu danych stosuj ADR-001 z niezależnym potwierdzeniem. Bez niego i bez zaufanego rejestru nie odtwarzaj W2. Kopia techniczna w IndexedDB nie chroni przed utratą profilu ani urządzenia.

## Odtworzenie

Z candidate/dev-01c uruchom `python3 rollback/build.py /tmp/RB1.zip` na nowej ścieżce. Wejściami są rollback/, public/transition.js, public/gate.js i oryginalne recovery/dev-01b/historical/138.0/public z pakietu nadrzędnego. Python 3.12, Chromium, Playwright i Node 24. Uruchom `CR_BUILD=/ścieżka/CR RB_BUILD=/ścieżka/RB python3 rollback/test.py` z oboma rozpakowanymi buildami i testami pakietu nadrzędnego. Test tworzy własny serwer i profil. Zestaw RB01–20 jest niezależny od pierwotnego P07.
