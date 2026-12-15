# BikeService 138.0 · Hybrid Premium

Przebudowa objęła działającą aplikację na gałęzi `feature/bikeservice-138-visual-ux`. Punktem odniesienia jest commit `b08ad06` z zatwierdzonym logo. Po akceptacji kierunku Hybrid Premium ostatnie poprawki wprowadzono na podstawie commitu `372cf04`. Finalna paczka jest przeznaczona do testów na fizycznym Androidzie.

## Finalne poprawki

- Zdjęcie aktywnego roweru ma na szerokościach 320–430 px o około 12–13 px wyższą ramkę i zachowuje oryginalne proporcje. Dotyczy to MTB, e-MTB i zdjęć dodanych przez użytkownika.
- Statusy mają czytelniejsze etykiety, kolorowe krawędzie i spójne tło. Zbliżający się termin ma kolor żółty, osiągnięty pomarańczowy, przekroczony czerwony, a aktualny zielony. Kontrast tekstu na tle znacznika wynosi odpowiednio 9,82:1, 6,65:1, 5,19:1 i 8,90:1.
- W historii pogrubiono dystans i czas jazdy, a kwoty wydatków, wymian i płatnych serwisów wyróżniono pomarańczowym kolorem i krojem o rozmiarze 16 px. Wyświetlane kwoty pochodzą z istniejących zapisów i zachowują ich walutę.
- Najmniejsze etykiety nawigacji, garażu, harmonogramu i kosztów oraz opisy przy zdjęciach mają co najmniej 12 px. Zachowano logo, rozmieszczenie przycisków nawigacji i układ formularzy.

## Interfejs

- Garaż ma ciemne, grafitowe tło, kompaktowe podsumowanie serwisów całej floty i sportową kartę aktywnego roweru. Zdjęcie mieści cały rower. Karta pokazuje godziny jazdy, dystans i najpilniejszy serwis z paskiem postępu. Pozostałe rowery MTB i e-MTB widnieją w krótkiej liście z indywidualnymi statusami i dostępem do edycji.
- Harmonogram i szczegóły podzespołów używają wspólnych kart, ikon i wskaźników. Widok odróżnia cztery stany: aktualne, zbliżające się, osiągnięte i przekroczone. Rozróżnienie momentu osiągnięcia i przekroczenia dotyczy prezentacji. Reguły kwalifikowania terminów, wartości interwałów i mechanizm przypomnień zachowują dotychczasowe działanie.
- Wprowadzono wspólny styl dla dodawania i edycji przejazdów, historii, kosztów i statystyk, ustawień, konta Google, ekranu powitalnego, formularzy roweru i okien dialogowych. Logowanie i rejestrację nadal obsługuje wspólny przepływ Google.
- Dolna nawigacja ma wyróżnioną akcję „Dodaj jazdę” i cele dotykowe o wymiarach co najmniej 44 × 44 px. W długich formularzach roweru, przejazdu i serwisu przycisk zapisu jest widoczny podczas przewijania. Formularz kosztu pokazuje przycisk pod polami. Interfejs uwzględnia bezpieczne obszary ekranu, widoczny fokus i systemową preferencję ograniczenia animacji.
- Zmiana zachowuje siedem języków, układ istniejących danych, mechanizmy przechowywania, procedury logowania i synchronizacji oraz konfigurację manifestu PWA.

## Wyniki weryfikacji

| Obszar | Wynik |
|---|---|
| Regresja przeglądarkowa | 9 zestawów zaliczonych. Zakres obejmował konta, kopie zapasowe, poradniki, języki, ustawienia regionalne, synchronizację i jej izolację oraz przypomnienia. |
| Responsywność | 49 kombinacji języka i szerokości. Sprawdzono 320, 340, 360, 375, 390, 412 i 430 px w polskim, angielskim, niemieckim, francuskim, włoskim, hiszpańskim i czeskim. |
| Formularze mobilne | Długie okna i zapis sprawdzono przy 320 i 430 px we wszystkich językach oraz przy wszystkich siedmiu szerokościach po polsku. Zweryfikowano też cztery statusy, pełne zdjęcia obu typów rowerów i brak poziomego przewijania w sprawdzanych widokach. |
| Tłumaczenia | 853 wpisy w każdym z siedmiu języków, zgodne zestawy kluczy. |
| PWA | Chromium, emulacja Pixel 7. Aplikacja spełniała sprawdzane kryteria instalowalności, a Service Worker był aktywny. Symbol ikony maskable mieścił się w bezpiecznym okręgu. |
| Powiadomienia | 3 testy planowania i nadawcy zaliczone. Przeglądarkowa regresja objęła zdarzenie Push dostarczone przez narzędzie deweloperskie i otwarcie przypisanego roweru po kliknięciu. |
| Czytelność | Sprawdzono minimalny rozmiar tekstu na zakładkach i w dostępnych oknach w zestawie responsywnym. Na 20 zrzutach finalnej wersji w rozmiarze 390 × 844 px skontrolowano ekrany, dialogi i formularze na przykładowych danych MTB i e-MTB z symulowanym kontem. |

Logowanie sprawdzono w emulatorze Firebase Auth. Regresje synchronizacji użyły izolowanych danych testowych. Do sprawdzenia na fizycznym telefonie z Androidem pozostają obsługa klawiatury systemowej, instalacja i ikona na ekranie głównym oraz dostarczenie rzeczywistego Web Push po przyszłej publikacji testowej.

## Web Push i przyszła publikacja testowa

Warstwa Web Push z wersji 137.0 pozostaje w paczce. W repozytorium brak używanego na Cloudflare pliku `wrangler.toml`, flagi `fetch_redirect_error` w jego śledzonym przykładzie oraz opisanej diagnostyki w `push-scheduler/worker.mjs`. Gałąź zawiera dotychczasową obsługę błędu wysyłki. W śledzonym Service Workerze nie znaleziono tymczasowego powiadomienia diagnostycznego. Na potrzeby tej przebudowy pliki powiadomień, reguły Firestore i konfiguracja Cloudflare pozostały bez zmian.

Publiczny odczyt `push-config.js` z witryny testowej zwrócił HTTP 403. Paczka do obejrzenia zawiera repozytoryjny plik z wyłączonym zdalnym harmonogramem i pomija konfigurację wdrożeniową Firebase Hosting. Przed osobno zatwierdzoną publikacją na dotychczasowym środowisku testowym przygotuj nowy katalog z kopią działającego publicznego pliku `push-config.js` i publiczną konfiguracją Web projektu `bikeservice-test`.

```bash
python3 build_staging_138_0.py --config firebase-web-test.json \
  --push-config /ścieżka/do/działającego/push-config.js \
  --output bikeservice-138-hybrid-premium-staging
```

Polecenie buduje paczkę lokalnie i kopiuje wskazany plik konfiguracji Push bez zmian. Wygenerowana konfiguracja obejmuje wyłącznie Firebase Hosting dla witryny `bikeservice-test`. Działający projekt Cloudflare, Worker i D1 mogą dalej obsługiwać dotychczasowy adres testowy. Zachowanie adresu jest istotne dla już zarejestrowanych przeglądarek i subskrypcji. Przy pierwszym teście po zatwierdzonej publikacji sprawdź status istniejącego urządzenia, a następnie dostarczenie i kliknięcie rzeczywistego przypomnienia przy zamkniętej aplikacji.

## Jak obejrzeć paczkę

Wypakuj archiwum i otwórz `public/index.html`, aby obejrzeć aplikację w trybie gościa przez przeglądarkę obsługującą pliki lokalne. Do testu PWA na komputerze uruchom w katalogu paczki `python3 -m http.server 8765 --directory public` i otwórz `http://localhost:8765/`. Na Androidzie pełny test PWA wymaga bezpiecznego adresu HTTPS. Przykładowe dane ze zrzutów służą do prezentacji. Archiwum zawiera podgląd finalnego wyglądu garażu, harmonogramu i historii.

Żadna z tych zmian nie została wdrożona na Firebase, Cloudflare ani Vercel. Gałąź wersji 137.0 i `main` pozostały bez zmian.
