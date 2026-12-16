# Service Core 139.1 C-R • kontrakt lokalny

Rekonstrukcja DEV-01C. Plik powstał w C-R.3. Źródłami są powłoka B,
projekt techniczny i raport przekazania w recovery/dev-01b/evidence.
Nie przypisujemy temu plikowi pochodzenia z utraconego commita C.

1. W odizolowanej przeglądarce przy pierwszym uruchomieniu obowiązuje W1.
   Panel Service Core w ustawieniach wymaga jawnego potwierdzenia strefy IANA.
   W2 wymaga loopback, trybu offline, wyłączonej synchronizacji konta,
   Web Locks, Web Crypto i IndexedDB. Używać wyłącznie danych testowych.
2. editor.mjs wiąże formularze z komendami. Garaż, harmonogram i poradnik
   odczytują plan, kotwice i projekcję z jednego modelu. evaluate.mjs obsługuje
   ocenę oraz podgląd. Zapis wymaga potwierdzenia. Przy braku przebiegu
   historycznego obserwacja rozpoczyna się od potwierdzonego bieżącego licznika.
3. history-projection.mjs przechowuje oryginalne odczyty i wylicza projekcje.
   migration-local.mjs odtwarza stan z W1 oraz dziennika. Zmiana kosztu
   nie zastępuje odczytu. Wymiana tworzy identyfikator montażu dla wybranego
   slotu B. Brak automatycznej relacji covers. autoApply=false.
4. storage-local.mjs zapisuje zamiar, aktualizuje W1 i finalizuje W2.
   IndexedDB i localStorage mają osobne granice transakcji. Po przerwaniu
   użyć przycisku wznowienia w panelu. Obca zmiana W1 blokuje dalsze zapisy.
   Zamknąć inne wersje przed rozpoczęciem. Nie kasować magazynów w konflikcie.
5. Plik 138.0 pomija rozszerzenia, w tym koszty serwisów bez godzin.
   Pełny plik W2 zawiera kopię migracji, zapis operacji, model, rekordy,
   bieżące W1 i preferencje. SHA-256 pliku musi wystąpić w lokalnym rejestrze
   eksportów profilu. Po utracie profilu lub w innej przeglądarce import W2
   pozostaje niedostępny. Kopie nie są szyfrowane.
6. Import do aktywnego W2 archiwizuje dotychczasowy stan i tworzy nową
   epokę zapisów. Import W1 rozpoczyna nową historię rozszerzeń. Cofnięcie
   importu również archiwizuje zastępowany stan. Przycisk cofa jeden import.
   Nie przenosić identyfikatorów między profilami ani nie wysyłać W2 do chmury.

## C-R.3A • rozstrzygnięcie konfliktu i cofnięcie montażu

- Po niezależnym zapisie 138.0 otworzyć ustawienia Service Core. Porównać
  daty, odczyty i koszty, pobrać W1 oraz W2. Dziennik zabezpiecza obie wersje
  lokalnie. Potwierdzenie dotyczy konkretnej pary stanów i profilu.
- Wznowienie przez dopisanie jazd i wydatków jest dostępne tylko po zgodnym
  odtworzeniu całego W1. Zapis dotyczy wyłącznie IndexedDB. Po przerwaniu
  odświeżyć stronę i sprawdzić różnice ponownie. Zmiany istniejących zdarzeń
  wymagają oddzielnego wyjaśnienia. Pozostawić oba oryginały bez zmian.
- Przed cofnięciem wymiany sprawdzić wskazany poprzedni montaż. Potwierdzenie
  zachowuje wydatek oraz wersje zdarzeń. Zależny serwis blokuje cofnięcie.
- Pełny import W2 nadal wymaga potwierdzenia pochodzenia w profilu eksportu.
  Przenoszenie zaufania na inne urządzenie oczekuje na decyzję PM-00.

## C-R.3B • ADR-001 (zastępuje ograniczenie przenośności C-R.3A)

Eksportuj W2. Osobno skopiuj lub zapisz potwierdzenie i przenieś je do
niezależnego zaufanego miejsca, np. menedżera haseł. Nie przechowuj obu
plików razem. Potwierdzenie BS-W2 zawiera schemat, ID eksportu i SHA-256
dokładnych bajtów UTF-8. Nie zmieniaj formatowania JSON. Kopia zawiera dane
prywatne w postaci jawnej. Skrót nie jest podpisem ani dowodem tożsamości.

W nowym profilu wybierz odzyskiwanie W2 w panelu Service Core. Wklej
niezależne potwierdzenie, wskaż kopię i sprawdź profil oraz garaż przed
zgodą. Gość nie ma kryptograficznie potwierdzonej tożsamości. Konto wymaga
aktywnej sesji Firebase zgodnej z właścicielem. Stary import lokalny używa
rejestru eksportów. Bez obu źródeł zaufania pełny import jest zablokowany.
Jeśli masz dostęp do profilu źródłowego, wykonaj nowy eksport.

Po przerwaniu odśwież stronę i wznów lub wycofaj import. Przed zmianami
zabezpieczany jest również stan bez aktywnego W2. Nowsza wersja docelowa
unieważnia zgodę. Po imporcie obowiązuje trwała blokada wysyłania W1 i
kopiowania przywróconego garażu gościa na konto. Nie usuwaj blokady ręcznie.
Rozstrzygnięcie stanu chmury wymaga odrębnej procedury.

## C-R.4

Oznaczenie źródła z 138.0 dotyczy wartości bez potwierdzonego dowodu.
Przyznawanie uprawnień przez approved, trusted lub verified w JSON jest niedozwolone.
Lokalna ocena W2 pozostaje odłączona od dostaw. Kontrole wejścia workera W1
i testy DevTools nie ustanawiają protokołu W2 ani gwarancji dostarczenia.
Dowody końcowe są w CR4.md i matrix.csv kandydata.
