# BikeService 136.1 — audyt bezpieczeństwa synchronizacji

Podstawa audytu to commit `54d2b8b` (136.0). Zakres obejmował synchronizację, izolację lokalnych profili, serializator dokumentów i `firestore.rules`. Właściciel potwierdził test wdrożeniowy na odrębnym projekcie `bikeservice-test`. Baza produkcyjna i Vercel pozostały poza zakresem audytu.

## Ustalenia i poprawki

| Problem w 136.0 | Poprawka w 136.1 |
| --- | --- |
| Po utracie odpowiedzi transakcji serwer mógł mieć nowe rekordy, choć lokalny punkt odniesienia nadal ich nie znał. Następna synchronizacja mogła potraktować późniejszą lokalną edycję i usunięcie jako niezależne od zakończonego zapisu. | Dziennik w profilu UID zapisywany przed wysłaniem każdej grupy przechowuje treść, rewizję i lokalny stan odniesienia. Po ponowieniu aplikacja rozpoznaje zgodny zapis po treści i rewizji, odtwarza punkt odniesienia i ponownie stosuje późniejsze lokalne edycje oraz usunięcia. Współbieżne zmiany wciąż korzystają z reguł konfliktów i kopii odzyskiwania. |
| Po rozpoczęciu wylogowania SDK mogło jeszcze raportować stary UID. Czekająca transakcja mogła zakończyć wysyłkę przed powiadomieniem aplikacji o zmianie stanu Auth. | Naciśnięcie wylogowania natychmiast unieważnia oczekujące operacje synchronizacji i ponowienia offline. UID i generacja profilu są sprawdzane przed zastosowaniem danych i podczas transakcji. Żądanie przekazane wcześniej do Firestore może się jeszcze zakończyć dla poprzedniego właściciela. Wynik nie przechodzi do następnego profilu, a reguły mają odrzucić zapis do ścieżki poprzedniego właściciela pod tokenem innego UID. |
| Karta z pustym widokiem mogła po potwierdzeniu skopiować garaż gościa na konto, choć druga karta zapisała już dane tego konta. | Potwierdzenie kopiowania i zapis zgody na synchronizację weryfikują UID, generację i wersję lokalnego profilu po oczekiwaniu. Kopia inicjalna jest przypisana dopiero po potwierdzeniu, że profil nie zmienił się w czasie jej zapisu. Obsłużono też usunięcia logiczne ustawień przy odtwarzaniu. |
| Limit 60 KB po stronie klienta nie obejmował wszystkich ograniczeń poszczególnych pól w regułach. Reguły sprawdzały kształt daty, ale akceptowały część nieistniejących dat oraz zerowe wartości niektórych opcjonalnych interwałów. | Klient sprawdza dozwolone rodzaje, klucze, typy, limity pól, daty i rozmiar danych przed wysłaniem. Reguły weryfikują dni miesiąca, lata przestępne, dodatnie wartości podanych interwałów i nazwy zawierające treść. Dane z istniejącej kopii, które wykraczają poza schemat chmury, pozostają lokalne. |

Dziennik utrwala wynik tylko wtedy, gdy otrzymano potwierdzenie albo stan odczytany po przerwaniu pasuje do oczekiwanego rekordu i rewizji. Jeśli po niepotwierdzonym zapisie inne urządzenie zdążyło zmienić ten sam dokument, aplikacja nie może potwierdzić poprzedniej rewizji na podstawie aktualnego dokumentu. Obowiązuje wtedy normalne scalanie konfliktów i kopia odzyskiwania. Dziennik 136.1 nie odtworzy potwierdzeń, których brakowało już przed aktualizacją z 136.0.

## Weryfikacja uprawnień i zgodności dokumentów

- **Właściciel i gość.** Każde `get`, `list`, `create` i `update` w `syncRecords` jest warunkowane `request.auth != null` oraz `request.auth.uid == uid` ze ścieżki. Bez UID albo z UID drugiego użytkownika odpowiedni warunek nie jest spełniony. Fizyczne `delete` jest zabronione również właścicielowi. Usunięcie logiczne jest walidowanym zapisem następnej rewizji. Przypadki właściciela, gościa i obcego UID objęto też testami rzeczywistego emulatora opisanymi poniżej.
- **Manipulacja UID i Pro.** UID używany w regułach pochodzi z uwierzytelnionego żądania, a nie z pola aplikacji, danych dokumentu ani dodatkowego atrybutu `targetUid`. Dopisanie `uid`, `owner` lub `plan` do rekordu jest sprzeczne z białą listą pól. Własne uprawnienia można odczytać z `entitlements/current`. Reguły nie dopuszczają żadnego zapisu klienta w tym dokumencie. Testy obejmują sfałszowaną ścieżkę, dodatkowe pola, obce informacje o uprawnieniach i próby zapisu Pro.
- **Kształt i limity.** Porównałem klucze `rodzaj!rower!element`, znaczniki usunięcia, rewizje i listy pól `bike`, `component`, `service`, `entry`, `hidden` oraz `setting` z serializatorem HTML. Schemat obejmuje skalary i ograniczone teksty. Przykładowo notatka ma limit 12 000 znaków, tytuł wpisu 400, a identyfikatory 160. Klient stosuje też limit 60 000 bajtów UTF-8 dla całego `data`, zliczonych po serializacji JSON. Reguły ograniczają poszczególne pola, a limit dokumentu Firestore wynosi 1 MiB. Schemat nie zawiera zdjęcia. [Limity Firestore](https://firebase.google.com/docs/firestore/quotas)
- **Izolacja lokalna.** Dane są rozdzielone w aplikacji według potwierdzonego UID i osobnego profilu gościa. Nie są szyfrowane względem osoby z dostępem do magazynu tej samej przeglądarki. To ograniczenie systemu lokalnego, odrębne od autoryzacji żądań Firestore.

## Wyniki testów

| Badanie | Wynik |
| --- | --- |
| Przerwanie zapisu grupy z ponad 100 rekordami | W przeglądarce z symulowanym Firestore przeszły próby utraty odpowiedzi po zapisaniu pierwszej grupy, dalszej edycji roweru, usunięcia przejazdu, dokończenia wysyłki i trzech kolejnych ponowień bez dodatkowych zapisów ani duplikatów. Stabilny identyfikator nie oznacza wykrywania dwóch ręcznie dodanych osobnych przejazdów o identycznej treści. |
| Zmiana konta i wylogowanie podczas operacji | W emulacji Pixel 7 symulowany Firestore zatrzymał oczekującą transakcję po rozpoczęciu wylogowania, gdy stary UID był jeszcze aktywny. Drugie konto i gość nie otrzymały danych pierwszego konta. Lokalna zmiana pierwszego konta pozostała dostępna po ponownym zalogowaniu. |
| Wyścig kopiowania i zbyt duże dane | Test wykazał zachowanie garażu dodanego w innej karcie przed potwierdzeniem kopiowania. Rekord z notatką długości 12 001 znaków został odrzucony przed pierwszym żądaniem Firestore i pozostał w kopii. |
| Regresja 136.0 | Oczekiwane własności nowych testów nie były spełnione w bazowym wydaniu. Odtworzenie objęło utratę potwierdzenia zapisu, zapis przy opóźnionym wylogowaniu, kopiowanie w dwóch kartach i walidację zbyt dużego pola. |
| Istniejące testy klienta | Przeszły testy synchronizacji i kopii zapasowych, ekranów i lokalizacji oraz konto z rzeczywistym SDK w emulatorze Firebase Auth. Emulator Auth nie uruchamia reguł Firestore. |
| Wykonanie `firestore.rules` | **Zaliczone w Google Cloud Shell.** Właściciel projektu zgłosił wynik **7 zaliczonych, 0 nieudanych, 0 anulowanych i 0 pominiętych**, kod wyjścia `0`. Test wykonano na rzeczywistym emulatorze Firestore w izolowanym projekcie `demo-bikeservice`, z oryginalnymi regułami z commita `99db08f`. |

Pierwsza próba w środowisku Codex Cloud zakończyła się błędem `CONNECT 403` przy pobieraniu emulatora. Wynik z Google Cloud Shell obejmuje przypadki z macierzy reguł, w tym zapis ze znacznikiem `serverTimestamp()`. [Instrukcja powtórzenia testów](WERYFIKACJA-REGUL-136.1.md)

## Testy rzeczywiste na `bikeservice-test`

Właściciel projektu przekazał poniższe wyniki dla 136.1 sprzed poprawki obsługi logowania. Testy funkcjonalne wykonano z rzeczywistymi Firebase Auth i Cloud Firestore, a reguły sprawdzono odrębnie w emulatorze.

| Próba | Wynik |
| --- | --- |
| Reguły bezpieczeństwa Firestore w emulatorze | 7/7. |
| Logowanie Google w środowisku testowym | Zaliczone. Jeden raz Firebase wyświetlił komunikat „Unable to process request due to missing initial state”. Ponowne otwarcie karty i zalogowanie pozwoliło kontynuować. |
| Zapis oraz odzyskiwanie danych z chmury | Zaliczone. |
| Synchronizacja dwukierunkowa | Zaliczone. |
| Rozdzielenie danych dwóch kont Google | Zaliczone. |
| Dodawanie przejazdów offline i synchronizacja po odzyskaniu połączenia | Zaliczone. |
| Przeniesienie garażu gościa z zachowaniem wcześniejszych danych | Zaliczone. |
| Scalenie przejazdów dodanych niezależnie offline w Chrome i Firefox | Zaliczone. |
| Propagacja usunięcia przejazdów | Zaliczone. |

Przyczyna pojedynczego błędu logowania pozostaje niepotwierdzona. Właściciel wdrożył poprawioną paczkę na `bikeservice-test`, potwierdził rzeczywiste działanie logowania Google, synchronizacji i odzyskiwania danych i zatwierdził 136.1. [Raport poprawki](RAPORT-136.1-LOGOWANIE.md)
