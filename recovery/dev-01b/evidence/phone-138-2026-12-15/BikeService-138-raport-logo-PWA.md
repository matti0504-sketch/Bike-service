# BikeService 138.0 Hybrid Premium · integracja logo i PWA

## Zakres integracji

Załączony `BikeService-138-logo-PWA.zip` zawierał siedem plików. Logo nagłówka i logo ekranu powitalnego osadziłem w pełnej aplikacji, dzięki czemu wyświetlają się również przy otwieraniu samego HTML w trybie gościa. Nowe logo nagłówka jest widoczne na wszystkich istniejących ekranach aplikacji i w podglądzie Hybrid Premium. Układ koncepcji Garażu pozostał dostępny w osobnym podglądzie.

| Zasób | Integracja |
| --- | --- |
| `pwa-192.png` | Oficjalny obraz 192 × 192 px, wpis `any` w manifeście i `apple-touch-icon`. |
| `pwa-512.png` | Oficjalny obraz 512 × 512 px, wpis `any` w manifeście. |
| `pwa-maskable-512.png` | Wpis `maskable`, powiększony znak z tego samego zatwierdzonego obrazu 512 × 512 px, na pełnym czarnym tle. |
| `favicon.ico` | Oficjalny favicon ze sprawdzonymi klatkami 16, 32 i 48 px. |
| `logo-naglowek.png` | Oficjalne logo 256 × 256 px, osadzone w nagłówku wszystkich ekranów i prototypów. |
| `logo-start.png` | Oficjalne logo 512 × 512 px, osadzone na ekranie powitalnym pustego Garażu. |

W manifeście pozostały `id: "./"`, `start_url: "./"`, `scope: "./"` i `display: "standalone"`. Zachowałem nazwę aplikacji i kolory manifestu. Systemowy ekran startowy PWA może używać ikony i tła z manifestu. Ekran powitalny w BikeService używa osobnego logo. [MDN – manifest i instalacja PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)

## Margines bezpieczeństwa ikony Androida

W ikonie maskable z ZIP-a pomarańczowo-biały znak miał około 194 px szerokości. W finalnej ikonie powiększyłem go do 307 px, skalując pełny zatwierdzony obraz proporcjonalnie do 432 × 432 px i osadzając go centralnie na nieprzezroczystym tle 512 × 512 px. Zębatka, rower i klucz mieszczą się w kole bezpieczeństwa. Najdalszy piksel znaku ma promień około 194,5 px przy dopuszczalnych 204,8 px, co daje około 10,3 px zapasu. Sprawdziłem podgląd maski okrągłej i zaokrąglonej. Pozostałe pliki graficzne zachowały bajty z ZIP-a. [W3C – maski ikon i obszar bezpieczny](https://w3c.github.io/manifest/#icon-masks)

## Weryfikacja

- Chromium w emulacji Pixel 7 wczytał manifest, pokazał nowe logo, uruchomił Service Worker i nie zgłosił błędów instalowalności w DevTools. Test uruchomiłem lokalnie z wyłączoną konfiguracją Firebase.
- Lokalny silnik Firebase Hosting udostępnił HTML 138.0, manifest, wszystkie ikony i Service Worker z paczki dla `bikeservice-test`.
- Cztery koncepcje Garażu przeszły próby bez sieci w siedmiu językach. Hybrid Premium sprawdziłem w szerokościach 320–430 px. Kontrola katalogu wykazała 847/847 wpisów w każdym języku.
- Przeszło dziewięć zestawów regresji przeglądarkowej, w tym testy z emulatorem Firebase Auth, oraz trzy testy planowania i wysyłki Web Push. Po pierwszej próbie równoległej doprecyzowałem warunek oczekiwania w teście powiadomień. Pełne powtórzenie zakończyło się kodem 0.
- Mechanizmy logowania, synchronizacji, powiadomień i zapisu danych pozostały bez zmian. Reguły Firestore, Service Worker i harmonogram Cloudflare pozostają identyczne z wersją 137.0.

Test lokalny potwierdza konfigurację PWA. Wyświetlenie ikony bez znacznika Chrome można potwierdzić po rzeczywistej instalacji **WebAPK** na Androidzie. Zależy ona od Chrome i launchera urządzenia. Po zatwierdzeniu wersji testowej trzeba otworzyć ją pod autoryzowanym HTTPS, użyć opcji **Zainstaluj aplikację** i uruchomić BikeService z listy aplikacji. Kształt ikony, obecność znacznika i brak paska adresu należy sprawdzić na telefonie. [web.dev – sposoby instalacji na Androidzie](https://web.dev/learn/pwa/installation)

## Paczka do zatwierdzenia

Paczka zawiera pełną wersję deweloperską 138.0 z publiczną konfiguracją `bikeservice-test`. Repozytorium zawiera pustą konfigurację adresu nadawcy Web Push, więc przy ewentualnym przyszłym wdrożeniu testowym trzeba zachować już działający testowy `push-config.js`. Na tym etapie niczego nie opublikowano na Firebase ani Cloudflare. Gałąź 137.0 i `main` pozostały bez zmian.
