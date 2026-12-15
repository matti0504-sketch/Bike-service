# BikeService 136.1 — etap wdrożenia testowego

Pakiet zawiera gotowy HTML 136.1 z konfiguracją **BikeService-Test-Web**, konfigurację Firebase Hosting i oryginalne reguły Firestore z `99db08f`. Właściciel potwierdził zaliczenie wszystkich 7 testów tych reguł w rzeczywistym emulatorze `demo-bikeservice`. Następny etap obejmuje uruchomienie pakietu we wdrożonym projekcie **`bikeservice-test`**. [Audyt synchronizacji](AUDYT-SYNCHRONIZACJI-136.1.md)

Docelowy adres to **`https://bikeservice-test.firebaseapp.com/`**. Domena aplikacji i domena Firebase Auth są takie same, więc istniejący mechanizm logowania ma dostęp do przekierowania awaryjnego na Androidzie. Firebase Hosting obsługuje pod tym adresem ścieżki logowania. Panel aplikacji po raz pierwszy otworzy osobny lokalny garaż przypisany do tej domeny. [Logowanie z przekierowaniem w Firebase](https://firebase.google.com/docs/auth/web/redirect-best-practices)

## 1. Sprawdź ustawienia projektu testowego

1. W Firebase Console otwórz projekt **`bikeservice-test`**. W **Authentication → Sign-in method** włącz Google, jeśli nie jest aktywne. W **Authentication → Settings → Authorized domains** sprawdź obecność `bikeservice-test.firebaseapp.com` i dodaj domenę, jeśli jej brakuje. Wybierz testowe konta Google. [Firebase Console](https://console.firebase.google.com/project/bikeservice-test/overview) · [Konfiguracja Google Auth](https://firebase.google.com/docs/auth/web/google-signin)
2. W **Firestore Database** sprawdź, czy istnieje baza **`(default)`**. Jeżeli jej brakuje, utwórz bazę Firestore w projekcie `bikeservice-test` w trybie produkcyjnym z domyślną blokadą dostępu, a następnie użyj reguł z pakietu. [Tworzenie bazy Firestore](https://firebase.google.com/docs/firestore/quickstart)
3. W **Hosting** sprawdź, czy projekt ma witrynę o identyfikatorze **`bikeservice-test`**. Przy pierwszym uruchomieniu wybierz **Get started** w panelu Hosting. W pakiecie jest już konfiguracja witryny. [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)

## 2. Uruchom wdrożenie z Cloud Shell na Androidzie

1. Pobierz `BikeService-136.1-Firebase-test.zip` na telefon. W Chrome otwórz Google Cloud Shell i prześlij ZIP z folderu **Pobrane** do katalogu domowego opcją **Upload file** w menu terminala. Jeśli menu jest niewidoczne, użyj widoku komputerowego Chrome. [Google Cloud Shell](https://shell.cloud.google.com/?project=bikeservice-test)
2. Wklej poniższy blok w terminalu. Używa Firebase CLI zainstalowanego w Cloud Shell i wyświetla witryny projektu oraz sumę kontrolną pliku reguł. Sprawdź, czy na liście jest `bikeservice-test`, a kontrola plików kończy się `OK`.

   ```bash
   cd "$HOME" &&
   unzip -n BikeService-136.1-Firebase-test.zip &&
   cd BikeService-136.1-Firebase-test &&
   sha256sum -c SHA256SUMS &&
   firebase hosting:sites:list --project bikeservice-test
   ```

3. Gdy projekt i witryna są potwierdzone, uruchom wdrożenie **testowe**. Pierwsze polecenie publikuje reguły do bazy `(default)` projektu `bikeservice-test`. Drugie udostępnia HTML dopiero po powodzeniu pierwszego. Oba polecenia wskazują projekt jawnie. [Firebase CLI](https://firebase.google.com/docs/cli)

   ```bash
   cd "$HOME/BikeService-136.1-Firebase-test" &&
   sha256sum -c SHA256SUMS &&
   firebase deploy --project bikeservice-test --config firebase.json --only firestore:rules &&
   firebase deploy --project bikeservice-test --config firebase.json --only hosting
   ```

4. Otwórz `https://bikeservice-test.firebaseapp.com/` w Chrome na telefonie. Jeżeli CLI poda alias `web.app`, wpisz ręcznie adres `firebaseapp.com`, aby przetestować także przekierowanie logowania w tej samej domenie. W panelu konta wybierz logowanie Google. Jeśli przeglądarka zablokuje wyskakujące okno, użyj przycisku przekierowania w panelu. Strona testowa jest osiągalna publicznie po wdrożeniu. Dostęp do danych zależy od zalogowanego UID i reguł Firestore.

Jeśli CLI zgłosi problem z autoryzacją, sprawdź konto przez `firebase login:list`, a następnie zaloguj się na konto z uprawnieniami do testowego Firestore i Hosting. Na telefonie możesz użyć `firebase login --no-localhost`.

## Test odbiorczy na syntetycznych danych

| Próba | Oczekiwany wynik |
| --- | --- |
| Gość i włączenie synchronizacji | Gość może zapisać lokalny rower, a synchronizacja jest niedostępna. Konto widzi własny garaż. Synchronizacja rozpoczyna się dopiero po osobnej zgodzie. Kopię sprzed pierwszej synchronizacji można pobrać. |
| Drugie urządzenie, to samo konto | Zapisz przykładowy rower, przejazd i koszt na telefonie. Drugie urządzenie odzyskuje dokładnie te rekordy przy pierwszej synchronizacji. Trzy kolejne synchronizacje nie zwiększają liczby rekordów. |
| Drugie konto i wylogowanie | Sprawdź, czy konto B ani gość nie odzyskują garażu konta A. Wyloguj się, gdy synchronizacja trwa, i sprawdź, czy jej wynik nie pojawia się na koncie B. |
| Konflikt zmian na dwóch urządzeniach | Zmień tę samą nazwę roweru na obu urządzeniach przed synchronizacją, a na drugim urządzeniu zmień też inne pole. Zsynchronizuj kolejno oba urządzenia. Sprawdź, czy nazwa zapisana wcześniej na serwerze oraz zmiana drugiego pola są widoczne na obu urządzeniach, a poprzedni stan można pobrać z kopii odzyskiwania. |
| Przerwanie sieci i usunięcie | Przerwij połączenie w czasie synchronizacji. Zmień lokalnie nazwę roweru i usuń syntetyczny przejazd. Po ponowieniu sprawdź wynik na obu urządzeniach, w tym brak duplikatów i brak przywrócenia usuniętego przejazdu. Sprawdź lokalną kopię odzyskiwania. |
| Kontrola projektu i reguł | W konsoli projektu `bikeservice-test` sprawdź, czy syntetyczne rekordy pojawiły się pod `users/{uid}/syncRecords`. Zapisz datę testu, użyte urządzenia, wersję, wynik każdej próby i ewentualne kody błędów. |

## Decyzja o produkcji

Po zaliczeniu prób zachowaj wyniki i przedstaw oddzielnie do zatwierdzenia produkcyjny HTML oraz dokładną wersję reguł. Przed zmianą zachowaj aktualną publikację Vercel i treść opublikowanych reguł. Jeżeli po zatwierdzonym wdrożeniu wystąpi błąd izolacji lub utrata danych, wstrzymaj synchronizację przez przywrócenie poprzednich reguł oraz przywróć poprzednią publikację. Dokumenty zapisane w tym czasie pozostaw do analizy.

## Weryfikacja pakietu

Pakiet przygotowano lokalnie za pomocą `build_staging_136_1.py --firebase-hosting`. Sprawdzono zgodność konfiguracji z Firebase CLI, zgodność reguł z `99db08f` i serwowanie wyłącznie zawartości `public/` na lokalnym silniku Hosting. W Chromium na komputerze i w emulacji Pixel 7 sprawdzono przekierowanie po zablokowaniu okna logowania oraz oddzielny magazyn danych dla obu domen Firebase. Te próby używały symulowanego logowania. Test rzeczywistego logowania Google i synchronizacji pozostaje do wykonania po publikacji testowej.
