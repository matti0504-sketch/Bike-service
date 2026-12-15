# BikeService 137.0 — uruchomienie na środowisku testowym

Pakiet zawiera statyczne pliki dla Firebase Hosting oraz opcjonalny harmonogram Web Push dla Cloudflare Workers Free. Aplikacja używa adresu `https://bikeservice-test.firebaseapp.com/`. Istniejące dane tego projektu oraz reguły Firestore pozostają dostępne. Rozpakuj ZIP w Cloud Shell na Androidzie opcją **Upload file** i uruchom polecenia w katalogu `BikeService-137.0-Firebase-test`. [Google Cloud Shell](https://shell.cloud.google.com/?project=bikeservice-test)

## 1. Uruchom przypomnienia lokalne

```bash
cd "$HOME" &&
unzip -n BikeService-137.0-Firebase-test.zip &&
cd BikeService-137.0-Firebase-test &&
sha256sum -c SHA256SUMS &&
firebase hosting:sites:list --project bikeservice-test
```

Po potwierdzeniu witryny `bikeservice-test` uruchom `firebase deploy --config firebase.json --project bikeservice-test --only hosting`. Polecenie obejmuje wyłącznie statyczną witrynę. Zatwierdzony projekt testowy ma już swoją konfigurację Google Auth i reguły Firestore. W tej konfiguracji możesz sprawdzić przypomnienia przy otwartej aplikacji. Przełącznik tła uruchomisz po następnym kroku.

## 2. Uruchom harmonogram w planie Free

1. W Cloudflare utwórz testowy token API uprawniony do zarządzania Workers, harmonogramami i D1 w swoim koncie. Zapisz identyfikator konta. W Cloud Shell ustaw wartości metodą poniżej. Token wklej na własnym terminalu. [Tokeny Cloudflare](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)

   ```bash
   read -rs -p 'Token API Cloudflare: ' CLOUDFLARE_API_TOKEN && export CLOUDFLARE_API_TOKEN
   read -r -p 'Identyfikator konta Cloudflare: ' CLOUDFLARE_ACCOUNT_ID && export CLOUDFLARE_ACCOUNT_ID
   cd "$HOME/BikeService-137.0-Firebase-test/push-scheduler"
   npx --yes wrangler@4 d1 create bikeservice-test-reminders
   ```

2. Zapisz zwrócony `database_id`. Utwórz plik `wrangler.toml` z dołączonego wzoru poleceniami poniżej. Zachowaj `APP_ORIGIN` testowego Firebase. `VAPID_SUBJECT` to adres kontaktowy operatora wymagany przy wysyłce Web Push.

   ```bash
   read -r -p 'Identyfikator utworzonej bazy D1: ' BS_D1_ID
   read -r -p 'Adres e-mail kontaktowy dla VAPID: ' BS_PUSH_EMAIL
   python3 - "$BS_D1_ID" "$BS_PUSH_EMAIL" <<'PY'
   from pathlib import Path
   import re
   import sys
   database, email = sys.argv[1:]
   if not re.fullmatch(r"[a-fA-F0-9-]{36}", database) or not re.fullmatch(r"[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", email):
       raise SystemExit("Sprawdź identyfikator D1 i adres e-mail.")
   template = Path("wrangler.example.toml").read_text()
   Path("wrangler.toml").write_text(template.replace("REPLACE_WITH_TEST_DATABASE_ID", database).replace("YOUR-EMAIL@example.com", email))
   PY
   ```

3. Utwórz tabelę oraz klucze. Po wdrożeniu zapisz adres HTTPS wypisany przez Wrangler i publiczny klucz VAPID. Wygenerowane pliki z kluczem prywatnym i kodem aktywacyjnym przechowuj poza katalogiem `public`.

   ```bash
   npx --yes wrangler@4 d1 execute bikeservice-test-reminders --remote --file schema.sql &&
   node generate-keys.mjs > vapid.public.txt &&
   npx --yes wrangler@4 deploy &&
   npx --yes wrangler@4 secret put VAPID_JWK < vapid.private.json &&
   npx --yes wrangler@4 secret put ENROLLMENT < enrollment.private.txt &&
   cat vapid.public.txt
   ```

   Sprawdź w panelu Cloudflare, czy funkcja ma aktywny wyzwalacz co 5 minut. Utworzenie lub aktualizacja Cron może propagować się z opóźnieniem. [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)

4. Dodaj **publiczny** adres Workera oraz publiczny klucz do pliku `push-config.js`. Wklej adres bazowy HTTPS bez końcowego `/schedule`. Polecenie dopisze ścieżkę i opublikuje wyłącznie statyczną aplikację w Firebase testowym.

   ```bash
   cd "$HOME/BikeService-137.0-Firebase-test" &&
   read -r -p 'Adres HTTPS testowego Workera: ' BS_PUSH_URL &&
   python3 - "$BS_PUSH_URL" <<'PY' &&
   from pathlib import Path
   from urllib.parse import urlsplit
   import json
   import re
   import sys
   url = urlsplit(sys.argv[1])
   key = Path("push-scheduler/vapid.public.txt").read_text().strip()
   if url.scheme != "https" or not url.hostname or url.username or url.password or url.path not in ("", "/") or url.query or url.fragment:
       raise SystemExit("Podaj sam adres HTTPS Workera.")
   if not re.fullmatch(r"[A-Za-z0-9_-]{87}", key):
       raise SystemExit("Sprawdź publiczny klucz VAPID.")
   config = {"url": url.geturl().rstrip("/") + "/schedule", "publicKey": key}
   Path("public/push-config.js").write_text("window.bsPushConfig = Object.freeze(" + json.dumps(config) + ");\n")
   PY
   firebase deploy --config firebase.json --project bikeservice-test --only hosting
   ```

5. Otwórz na telefonie `https://bikeservice-test.firebaseapp.com/`. W ustawieniach włącz **Powiadomienia systemowe**, udziel zgody i włącz **Powiadomienia po zamknięciu aplikacji**. Kod aktywacyjny odczytaj prywatnie z `push-scheduler/enrollment.private.txt`. Po udanym zapisaniu aplikacja pokaże stan harmonogramu. Pozostałe profile na tym urządzeniu wymagają osobnego włączenia tła.

## 3. Próby na telefonie

| Próba | Oczekiwany wynik |
| --- | --- |
| Godziny i kilometry | Ustaw krótkie wyprzedzenie. W poradniku jednego podzespołu ustaw interwał kilometrowy, następnie zapisz przejazdy doprowadzające kolejno do wyprzedzenia, dokładnego limitu i jego przekroczenia. Analogicznie sprawdź istniejący interwał godzinowy. Ukryty element powinien zniknąć z listy monitorowanych. |
| Kalendarz przy zamkniętej karcie | Ustaw testowy interwał w dniach w rowerze testowym. Dobierz datę ostatniego serwisu tak, aby termin lub wyprzedzenie przypadało na następny lokalny dzień. Przed północą włącz tło, sprawdź stan harmonogramu i zamknij wszystkie karty BikeService. Zostaw telefon z dostępem do sieci. Po kolejnych przebiegach Cron sprawdź powiadomienie systemowe przed ponownym otwarciem aplikacji. |
| Kliknięcie i deduplikacja | Otwórz alert systemowy. Pojedynczy alert prowadzi do właściwego elementu, a alert zbiorczy do serwisu danego roweru. Kilka odświeżeń i synchronizacji przy niezmienionym stanie nie powinno ponowić powiadomienia o tym samym etapie. |
| Wyłączenie oraz prywatność | Z wyprzedzeniem zaplanuj termin, wyłącz tło lub powiadomienia systemowe, zamknij kartę i odczekaj do planowanej pory. Na drugim koncie i w trybie gościa sprawdź, czy stare odnośniki i nazwy rowerów poprzedniego konta są niedostępne. |
| Obsługa platform | Powtórz próbę po dodaniu do ekranu głównego i w zwykłym Chrome. Przeprowadź także próbę w Firefox. Zapisz ustawienia baterii, dostęp do sieci, godzinę oczekiwaną i rzeczywistą oraz informację, czy karta była zamknięta. Wymuszone zatrzymanie przeglądarki jest osobnym scenariuszem systemowym. |

Harmonogram można wyłączyć w aplikacji lub przez wyłączenie Cron Workera. Aby wrócić do testowej 136.1, wybierz poprzednie wydanie w Firebase Hosting w projekcie `bikeservice-test`. [Raport 137.0](RAPORT-137.0-POWIADOMIENIA.md)
