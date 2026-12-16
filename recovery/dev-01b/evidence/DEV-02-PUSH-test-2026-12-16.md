# DEV-02 — potwierdzony rzeczywisty test powiadomień kalendarzowych PUSH
**Data zgłoszenia:** 16.12.2026, Europe/Warsaw.  
**Źródło:** bezpośrednia informacja użytkownika w rozmowie DEV-01B; brak niezależnych logów lub zrzutu tego konkretnego testu.

## Wynik testu
- Noc z 15 na 16.12.2026, rzeczywiste urządzenie użytkownika.
- Aplikacja nie była otwierana od wieczora.
- Powiadomienie dotyczące terminu kalendarzowego serwisu zostało automatycznie dostarczone.
- Wynik: **ZALICZONY — dostarczenie kalendarzowego Web PUSH przy zamkniętej aplikacji**.
- Dokładnej godziny, identyfikatora zdarzenia, logów Worker/D1, liczby ponowień i zachowania po kliknięciu użytkownik nie podał; nie przypisujemy im wyników.
- Wcześniejsze niepowodzenie (due/next_try NULL przed otwarciem) pozostaje zapisanym zdarzeniem. Nie zidentyfikowano przyczyny i nie wnioskujemy, że każdy scenariusz działa stabilnie.

## Decyzja
Mechanizm obecnie działa w udokumentowanej próbie. Wstrzymać prace naprawcze. Nie uruchamiać deploymentów, nie zmieniać ustawień Cloudflare, Firebase ani mechanizmu PUSH; nie podmieniać aktywnych plików archiwalnym kodem.

## Pozostałe prace (bez ingerencji)
1. Obserwować kolejne naturalne terminy (zalecane kilka kolejnych cykli), czy powiadomienia dochodzą bez otwierania aplikacji; odnotować duplikaty, właściwy rower/podzespół i zachowanie po wykonaniu serwisu, jeżeli użytkownik to przetestuje. To plan, nie wykonane testy.
2. Przy późniejszym dostępie do aktywnego środowiska uzyskać kopię tylko do odczytu: aktualny kod Workera i rewizję, ustawienia harmonogramu Cron, schemat i bezpieczną metainformację D1, aktualną wersję statycznych plików Firebase/PWA i reguł Firestore oraz publiczny adres harmonogramu i konfigurację, bez zapisu tokenów, prywatnego VAPID, kodów aktywacyjnych, danych kont/subskrypcji w publicznym Git. Oryginały aktualnej konfiguracji przechowywać w zabezpieczonym miejscu z kontrolą dostępu. Nie wykonywać migracji i nie pobierać wrażliwych danych bez konieczności. Wyznaczyć wersję referencyjną i chronić ją przed zmianami. 
3. Historyczny Worker 137.0, wg odzyskanych źródeł, używa W1. Bieżące wdrożenie i późniejsze lokalne poprawki (fetch_redirect_error, diagnostyka) pozostają niezweryfikowane; pozytywny test nie dowodzi ich postaci ani dostępności kopii. Wymaga potwierdzenia bez zmian usług.
4. W2: po uzyskaniu oryginalnej 139.1 C lub osobnej decyzji PM-00 zaplanować spójność ocen aplikacja/Worker, stref profilu, dni/miesięcy, ANY/ALL, historii oraz ochronę W1/W2, deduplikacji, istniejących subskrypcji i rollback. Nie wdrażać ani rekonstruować C w ramach tej aktualizacji.

## Zmiana statusu i zakres
PUSH kalendarzowy: zaliczony test rzeczywisty; dalszy zakres wyłącznie obserwacja stabilności, bezpieczne zabezpieczenie konfiguracji i przyszła integracja W2. DEV-02 (Service Engine) pozostaje otwarte z ograniczonym zakresem. Statusy w raportach z 15.12.2026 opisują stan historyczny przed tym potwierdzeniem. Nie zmieniano main i nie wykonano deploymentu; żadnych ponownych testów historycznych.
