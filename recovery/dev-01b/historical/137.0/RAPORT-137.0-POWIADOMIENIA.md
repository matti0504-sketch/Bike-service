# BikeService 137.0 — powiadomienia serwisowe

Podstawą jest zatwierdzona wersja 136.1 z poprawką logowania. Właściciel potwierdził rzeczywiste logowanie Google, synchronizację i odzyskiwanie danych w projekcie `bikeservice-test`. [Raport odbioru 136.1](RAPORT-136.1-LOGOWANIE.md)

## Co obejmuje wersja

- Przypomnienia obejmują wszystkie rowery profilu i wszystkie monitorowane czynności. Rozróżniają zbliżający się termin, osiągnięcie terminu i przekroczenie. Użytkownik może zmieniać wyprzedzenie w dniach, godzinach i kilometrach oraz osobno wyłączyć powiadomienia systemowe i działanie w tle. Puste pole ustawień przywraca domyślne wyprzedzenie.
- Alert godzinowy korzysta z istniejącego licznika. Alert kalendarzowy zachowuje interwał serwisu i porównuje lokalne daty. Limit kilometrowy można włączyć dla wybranego elementu w jego poradniku. Pierwsze ustawienie lub zmiana interwału przyjmuje aktualny stan licznika jako punkt odniesienia. Po odnotowaniu kolejnego serwisu punkt odniesienia wynika z jego daty i zapisanych przejazdów. Przy rozliczaniu przejazdów z dnia serwisu aplikacja korzysta z kolejności zdarzeń, gdy dostępne są ich znaczniki. Informacja o limicie kilometrowym i wyprzedzeniu jest lokalna dla profilu na danym urządzeniu.
- Service Worker wyświetla powiadomienie systemowe i zachowuje w IndexedDB najwyższy zgłoszony stan dla cyklu serwisu. Powiadomienia dotyczące kilku pozycji jednego roweru są grupowane. Kliknięcie pojedynczej pozycji otwiera poradnik tego elementu, a kliknięcie grupy otwiera harmonogram roweru.
- Konfiguracja Web Push jest dobrowolna. Po włączeniu Service Worker uzgadnia najbliższy termin kalendarzowy z harmonogramem i przelicza kolejny po odebraniu sygnału. Godziny i dystans są sprawdzane po zapisaniu lub pobraniu danych na tym urządzeniu. Zmiana licznika na innym urządzeniu zostanie uwzględniona po kolejnej synchronizacji w aplikacji.
- Harmonogram Cloudflare otrzymuje losowy identyfikator urządzenia, adres subskrypcji i najbliższy czas powiadomienia. Zapisuje skrót tokenu urządzenia. Treść przypomnień, UID Firebase, nazwy rowerów, historia i podzespoły pozostają w aplikacji. Powiadomienia z Service Workera pokazują lokalizowany komunikat bez nazw rowerów. Wylogowanie lub zmiana profilu unieważnia stary harmonogram na urządzeniu, usuwa powiadomienia z poprzedniego profilu i blokuje jego odnośniki. Przy spóźnionym sygnale po zmianie profilu lub wyłączeniu tła aplikacja pomija stary alert. Przeglądarka może wtedy pokazać własny ogólny komunikat o aktywności witryny.
- Zachowano Firestore, dotychczasowe klucze i formaty danych, interwały producentów, logo, tryb gościa i logowanie. Dodane ustawienia lokalne są opcjonalne. Wersja zawiera siedem języków.

## Platformy i koszty

| Rozwiązanie | Zakres |
| --- | --- |
| Service Worker i Web Push | Service Worker działa na zdarzeniach. Zdarzenie Push może uruchomić go przy zamkniętej karcie. Niezawodne planowanie kalendarza wymaga zewnętrznego nadawcy, ponieważ przeglądarka może uśpić lub zakończyć proces. PWA korzysta ze zgody użytkownika, HTTPS i usługi Push przeglądarki. System może opóźniać dostarczenie lub wstrzymać je przy braku sieci, wymuszonym zatrzymaniu, cofnięciu zgody albo ograniczeniach baterii. |
| Firebase Cloud Messaging | FCM jest bezpłatną usługą dostarczania wiadomości. Wysyłka automatyczna wymaga zaufanego zaplecza z uprawnieniami nadawcy oraz mechanizmu planowania. Dołączenie FCM do Firebase Spark nie zapewnia harmonogramu. W Chrome wykorzystana subskrypcja standardu Web Push może wskazywać usługę Google bez dodawania klienta FCM. |
| Firebase Spark | Funkcje Cloud Functions wdrażane w Firebase, w tym funkcje zaplanowane z Cloud Scheduler, wymagają projektu z rozliczeniami. Możliwe bezpłatne limity usług w planie Blaze nie są planem Spark. BikeService może zachować Auth, Hosting i Firestore na Spark, a wysyłkę powierzyć osobnej usłudze. |
| Cloudflare Workers i D1 | Do paczki dołączono opcjonalny harmonogram z wyzwalaczem co 5 minut i prostą kolejką D1 na planie Free. Serwer testowy obsługuje maksymalnie 50 sparowanych subskrypcji i wybiera do 10 terminów na przebieg. To granice implementacji testowej. Obowiązują bieżące limity żądań, CPU, Cron i wierszy SQL dostawcy. Większy ruch może wydłużyć kolejkę lub wymagać innej konfiguracji. |
| Przyszłe wydanie Android | Natywny harmonogram może działać na podstawie lokalnych danych za pomocą WorkManager i powiadomień systemowych, z powtórnym planowaniem po zmianie danych. Android 13 i nowsze wymagają zgody na powiadomienia. WorkManager dopuszcza opóźnienia związane z oszczędzaniem energii. Alarmy dokładne podlegają osobnym uprawnieniom i ograniczeniom Google Play. Przypomnienia serwisowe nie wymagają dokładności do minuty. Kod 137.0 jest wersją webową, a natywne planowanie należy do przyszłej aplikacji Android. |

- Web Push i cykl Service Workera. [Push API](https://developer.mozilla.org/docs/Web/API/Push_API) · [Service Worker API](https://developer.mozilla.org/docs/Web/API/Service_Worker_API)
- Firebase i warunki uruchomienia zaplecza. [Architektura FCM](https://firebase.google.com/docs/cloud-messaging/fcm-architecture) · [Plany Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [Funkcje zaplanowane](https://firebase.google.com/docs/functions/schedule-functions)
- Limity opcjonalnego harmonogramu. [Workers](https://developers.cloudflare.com/workers/platform/limits/) · [D1](https://developers.cloudflare.com/d1/platform/limits/) · [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- Android. [WorkManager](https://developer.android.com/develop/background-work/background-tasks/persistent) · [Zgoda na powiadomienia](https://developer.android.com/develop/ui/views/notifications/notification-permission) · [Alarmy systemowe](https://developer.android.com/develop/background-work/services/alarms/schedule)

## Wyniki weryfikacji

| Test | Wynik |
| --- | --- |
| Katalog tłumaczeń | 847/847 wpisów w każdym z siedmiu języków. |
| Planowanie i nadawca Web Push | 3/3 testy w Node.js. Objęto progi godzin i kilometrów, kalendarz i zmianę czasu, autoryzację urządzeń, anulowanie, współbieżną rezerwację wysyłki i weryfikację podpisu VAPID. Baza była lokalnym SQLite, a odpowiedzi dostawcy Push podstawiono w teście. |
| Service Worker w Chromium w emulacji Pixel 7 | Rzeczywisty Service Worker pokazał powiadomienia z właściwą fazą, w tym po ustawieniu dystansu w poradniku i zapisaniu przejazdu. Sprawdzono deduplikację, otwieranie elementu przez odnośnik, wyłączenie i izolację po zmianie profilu. |
| Powiadomienie przy zamkniętej karcie | Po zamknięciu karty BikeService test dostarczył zdarzenie przez Chromium DevTools. Service Worker pokazał powiadomienie, a ponowne zdarzenie nie utworzyło kolejnego odnośnika. Próba nie korzystała z zewnętrznej usługi dostarczającej Push. |
| Regresja przeglądarkowa | Sprawdzono dotychczasowe ekrany, poradniki, kopie, formaty regionalne, przypomnienia, konto i oba zestawy synchronizacji. Testy konta objęły Firebase Auth Emulator. Testy synchronizacji klienta używały symulowanego Firestore. |
| Hosting | Lokalny silnik Firebase Hosting udostępnił aplikację, manifest i Service Worker z wymaganymi nagłówkami. Pliki konfiguracyjne wdrożenia i harmonogramu pozostały poza katalogiem publicznym. |
| Reguły Firestore | Plik jest identyczny z wersją `99db08f`, dla której właściciel zgłosił 7/7 w rzeczywistym emulatorze. Wydanie testowe publikuje wyłącznie statyczną witrynę. |

## Zakres odbioru

Wersja jest przeznaczona do ręcznego uruchomienia na środowisku testowym. Wysyłka przez publicznego dostawcę Push i zachowanie konkretnego telefonu po zamknięciu aplikacji wymagają testu na rzeczywistym urządzeniu. [Instrukcja uruchomienia i testów na Androidzie](WDROZENIE-TESTOWE-137.0.md)
