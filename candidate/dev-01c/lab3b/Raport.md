# DEV-04E.3B-LAB + PRE-06 + RH • WIP / REMOTE STOP

Przygotowanie wykonawcy. Nie przeprowadzono niezależnego odbioru ani próby zdalnej. Punkt wejścia a185f2ed67314db498d307a963433d865f1dc50b, rodzic abc043511dff14285b2633c8361120be6e9866b8. Bazowy ZIP 61dbe2b7736f6032bcdb5cb2359204c0f9bf3e71655ea39a003bc6a725b89032 oraz Worker 4d38da1d3ec30e7702e0dc787f6f50c81672f8ad9a2f341ad9787155a65cdccc zgodne. Testowany zestaw bfb9e20fd39b1bf46fffb7b52ca4c4e07fdf142a. Końcowy SHA w CHECKPOINT.txt pakietu.

## LAB-00 i LAB-01

Brak autoryzowanego konektora konta, dostępnego Wrangler i konfiguracji poświadczeń Cloudflare w tym środowisku. Nie pobierano sekretów. Nie ustalono planu, zużycia, rzeczywistych ról, możliwości identyfikacji i bezpiecznego zamknięcia zasobów ani prywatnej ścieżki w budżecie jednego Workera. Brak podstaw do zapewnienia zerowego dodatkowego kosztu. Zadziałała bramka przed utworzeniem zasobów.

Sprawdzono publiczne źródła bieżącej dokumentacji cloudflare/cloudflare-docs na GitHub. Identyfikatory blobów i odnośniki do stron w sources.txt. Workers Free 100 tys. żądań/dzień i 10 ms CPU na wywołanie, Standard obejmuje 10 mln żądań i 30 mln ms CPU miesięcznie. D1 Free 10 baz, 5 mln odczytów i 100 tys. zapisów dziennie oraz 5 GB łącznie. Paid obejmuje 25 mld odczytów i 50 mln zapisów miesięcznie, 5 GB i 100 tys. baz. Dalsza baza 0,10 USD/miesiąc, kolejne miliony odczytów i zapisów odpowiednio 0,001 i 1 USD, dodatkowy GB-miesiąc 0,75 USD. Indeksy zwiększają koszt zapisu. Limity planu są współdzielone. Cennik nie jest stanem konkretnego konta.

Ostatni punkt odniesienia właściciela w pre3b/target.json obejmuje bikeservice-push-test, 2207febe-1d80-44d7-8c37-98d0cbdd324a, NOTICE_DB, bikeservice-test-reminders i Cron 5 min. Nie potwierdzono ponownie ich bieżącego stanu. Aktualny odczyt refów w logs/before.refs. Brak zmian chronionych refów sprawdzany oddzielnie przy przekazaniu.

## LAB-02–12 • wyniki wykonawcy

Pełne rozróżnienie w STOP-GO.csv. Odtworzenie według Operator.md. Skrypty zarządzania realizują offline walidację, porównanie inwentarza i kompilację żądań dla operatora. Brak zdalnego wykonawcy tworzenia i usuwania. Nie wolno traktować pokwitowań syntetycznych jako autoryzacji infrastruktury.

- logs/gate.log dokumentuje 43 wpisy kontrolne, w tym odmowę dla braku uprawnień, przekroczeń pięciu limitów, nazwy bez identyfikatora oraz obcego łańcucha. Domyślne uruchomienie nie modyfikuje usług.
- Nowy skrypt testuje faktyczne wywołania lokalnego D1Database.batch w workerd 1.20261210.1 i Miniflare 5.20261210.1. Wyłącznie syntetyczna baza i lokalny moduł. Ten sam kod migrate i zatwierdzone SQL. Osobna bariera w transakcji odrzuca zły znacznik albo STOP. Pięć błędów po kolejnych ALTER zachowało DDL, kolumny, indeksy i dane. Odrzucono obcą kolumnę, częściowy cel, dodatkowy indeks i trigger. Zachowano wszystkie wartości, 11 kolumn i cztery indeksy. Powtórzenie po celowo zignorowanej odpowiedzi nie powtórzyło migracji.
- logs/device.json zawiera wyłącznie trzy fikcyjne wiersze z domeną invalid i schemat. SHA-256 w results.txt. Odtworzenie w SQLite i integrity_check PASS. PRE-07-PRAGMA pozostaje BLOCKED. Test STOP obejmuje zapis już utrwalony, opóźnienie obsługi ACK przez klienta, późniejsze równoległe odmowy i cofnięcie przez blokadę wewnątrz batch. Nie jest to pomiar propagacji w Cloudflare.
- Lokalne obserwacje 16 wywołań, 512 odczytów, 55 zapisów i 32768 B z dostępnych metadanych. To częściowe dane bez błędnych instrukcji i części kontroli, nie rozliczenie limitów zdalnych. Czas przebiegu 2581 ms. Proces zakończył emulator przez dispose. Nie uruchomiono Cron, zewnętrznego transportu ani dostaw.
- LAB zdalnie utworzył zero baz, Workerów i zestawów uprawnień. Zero wywołań i operacji na zdalnej D1 przez wykonawcę. Czas istnienia zasobów nie dotyczy. Nie zlecono płatnej operacji. Rachunek i zużycie konta niezweryfikowane. Brak dowodu zdalnej migracji, eksportu, usunięcia lub pełnej zgodności infrastruktury przed i po. Żadnych zmian w istniejących usługach z tego zadania.

## PRE-06 i RH

Odczyt publicznego HTML obu domen nie dotarł do treści (logs/pre06.log). Główny plik Git wskazuje bikeservice-a9794, bez zatwierdzonej roli produkcyjnej. Artefakt kandydata z dynamicznym SDK nie przesądza o stanie Vercel. Jedna instrukcja właściciela w Wlasciciel.md. Brak nowych wyników właściciela. Projekt RH.md i 18 przypadków RH.csv do decyzji, bez nowego ADR. Rekomendowany wariant C z ręcznym rozliczeniem recovery i wyborem rygoru offline przez PM-00.

Zachowano FINAL-PREP i ADR-004 z ograniczeniami lokalnymi, PRE-02-F-R ACCEPTED LOCAL EVIDENCE, PRE-02-F FAIL, P07 FAIL i odrębne P07-R, ograniczenie P08, R2-10 BLOCKED i R2-10-R odebrane z ograniczeniami lokalnymi. Bez zmian public, aplikacji, R09, migracji, RB1 i ADR. Nie tworzono buildu. Do decyzji nadzoru wyłącznie przygotowanie lokalne. Przed kontynuacją LAB wymagana kompletna weryfikacja LAB-00, zatwierdzenie izolowanego mechanizmu wywołania, egzekwowania limitów i zdalnego cyklu życia. Jeśli wymaga to dodatkowego zasobu, pozostaje STOP do osobnej decyzji PM-00.
