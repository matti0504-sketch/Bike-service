# BikeService 136.1 — obsługa przerwanego logowania Google

Właściciel potwierdził testy rzeczywiste w projekcie `bikeservice-test`. Zaliczył logowanie Google, zapis i odzyskiwanie danych z chmury, synchronizację w obie strony, izolację dwóch kont, przejazdy offline, migrację garażu gościa, scalanie przejazdów z Chrome i Firefox oraz synchronizację usunięć. Odrębny przebieg testów oryginalnych reguł Firestore w emulatorze dał 7/7. [Audyt synchronizacji](AUDYT-SYNCHRONIZACJI-136.1.md)

## Diagnoza

Firebase raz wyświetlił „Unable to process request due to missing initial state”. Ponowne otwarcie karty i zalogowanie pozwoliło kontynuować. Komunikat dotyczy stanu rozpoczętej operacji logowania. Firebase Auth SDK 13.5.0 zapisuje oczekujące przekierowanie w `sessionStorage`, a po powrocie odczytuje i usuwa znacznik. Utrata lub niedostępność stanu jest możliwa po zmianie karty, ponownym otwarciu adresu z obsługą logowania albo przy ograniczeniach magazynu przeglądarki. Bez zapisu przebiegu incydentu nie można ustalić, czy błąd wystąpił w wyskakującym oknie, po przekierowaniu ani która okoliczność go wywołała. [Dokumentacja Firebase dotycząca przekierowań](https://firebase.google.com/docs/auth/web/redirect-best-practices)

Na testowym adresie `https://bikeservice-test.firebaseapp.com/` aplikacja i mechanizm Firebase Auth działają w tej samej domenie. Gdy przeglądarka blokuje wyskakujące okno, aplikacja może tam zaproponować logowanie w bieżącej karcie. Udostępniony przez Firebase ekran błędu działa poza panelem BikeService. Gdy pojawi się na całej stronie, użytkownik może otworzyć ponownie adres główny aplikacji i ponowić próbę.

## Poprawka

- Komunikat o przerwanym stanie logowania i przycisk **Odśwież kartę** są dostępne w siedmiu językach. Obsługa obejmuje znany tekst błędu i kody SDK związane ze zdarzeniem logowania lub oczekującym przekierowaniem. Po zamknięciu okna logowania użytkownik może też odświeżyć kartę albo podjąć nową próbę w panelu.
- Jeśli oczekiwanie na Firebase trwa 15 sekund, panel pokazuje instrukcję i możliwość ręcznego odświeżenia. SDK nadal może dokończyć aktywną próbę. Panel nie rozpoczyna drugiej operacji automatycznie.
- Ręczne odświeżenie używa standardowego przeładowania strony. Aplikacja zachowuje wersję 136.1, klucze i formaty danych, reguły Firestore, synchronizację i dotychczasowe ustawienia Firebase.

## Wyniki i następny test

| Test poprawionej wersji | Wynik |
| --- | --- |
| Odzyskiwanie logowania w Chromium przy szerokości 320 px | Zaliczone w siedmiu językach. Sprawdzono komunikat o brakującym stanie, ręczne odświeżenie z zachowaniem lokalnego garażu, opóźniającą się odpowiedź i dokończenie tej samej próby. |
| Przekierowanie w tej samej domenie | Zaliczone z symulowanym dostawcą. Po błędzie `auth/no-auth-event` sprawdzono komunikat i kolejną udaną próbę. |
| Firebase Auth Emulator z rzeczywistym SDK 13.5.0 | Zaliczone na komputerze i w emulacji Pixel 7. Sprawdzono ponowne uruchomienie przeglądarki, zmianę konta, wylogowanie i zachowanie danych lokalnych. |
| Katalog tłumaczeń | 827/827 wpisów w każdym z siedmiu języków. |
| Pełna regresja przeglądarkowa | 8/8 zestawów. Przeszły testy konta, kopii, poradników, ekranów, formatów i jednostek, przypomnień oraz oba zestawy synchronizacji z symulowanym Firestore. |
| Reguły Firestore | Plik jest identyczny z wersją `99db08f`, dla której właściciel zgłosił 7/7 w rzeczywistym emulatorze. |

## Odbiór wersji 136.1

Właściciel zatwierdził 136.1 po wdrożeniu poprawionej paczki na Firebase Hosting w projekcie `bikeservice-test`. Potwierdził rzeczywiste logowanie Google, synchronizację i odzyskiwanie danych z chmury. Wynik dotyczy środowiska testowego. Zatwierdzona wersja z poprawką logowania jest podstawą dalszego rozwoju 137.0. [Audyt synchronizacji](AUDYT-SYNCHRONIZACJI-136.1.md)
