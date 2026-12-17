# DEV-04E.3B-PRE • raport przekazania • WIP / STOP

**Decyzja wykonawcy: rekomenduję odbiór przygotowania lokalnego. STOP dla migracji i wdrożenia testowego.** Brak zgody na działania infrastrukturalne. Pakiet nie stanowi niezależnego odbioru.

## Baza i odpowiedzialność

PM-00 przyjął DEV-04E.3A jako ACCEPTED WITH LIMITATIONS – READ-ONLY INFRASTRUCTURE VERIFICATION. Odrębność dwóch projektów potwierdzona. Właściciel na własnym komputerze potwierdził odtworzenie kopii logicznej D1, kolumny 6/6, indeksy 4/4, rekordy 1/1 i integralność SQLite. To wynik właściciela. Nie pobierano ani nie badano jego bazy. Nadzór potwierdził ciągłość historii R2.1. Wyniki poniżej pochodzą z nowego lokalnego przebiegu Codexa.

Gałąź feature/dev-04-push-notifications. Baza Git 57c810c8f5f870b213aae46b45f6c713c03f6862, bezpośredni rodzic i testowana implementacja c9495b0504bb42a34b0f05d8c049b886110e6b62. Potwierdzono HEAD, FETCH_HEAD i ls-remote oraz brak różnic względem zapisanych refów R2.1 na wejściu. [Zakres plików](Zmiany.txt). Własny checkpoint PRE w CHECKPOINT.txt pakietu. Brak zmian aplikacji, migracji, schedulera, RB1 i historycznych macierzy. Nie tworzono nowego buildu. Wykorzystano identyczne rozpakowane pliki z zatwierdzonych artefaktów.

## PRE-01–05 • wykonanie lokalne

- SHA-256 pakietu R2.1 d1101e348aced83e31ac50e07e7850a7e841a1c948d17efbcc165e247608d1d4, aplikacji 1aedd0f856ca75f2595d2799251a57f468ea6ca17a1bd9d661efdbebff5418d5 i RB1 d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e. Node 24.22.3, npm 11.19.1, Miniflare 4.20260730.0, workerd 1.20260730.1. Sprawdzono skróty lockfile, package.json i binarium. Bez reinstalacji i Actions.
- R2 8/8, ADR-003 6/6 (pięć grup i test nadrzędny), preflight 3/3 bez dodatkowej flagi. Z flagą 2 PASS i 1 FAIL. Runtime zwraca No such compatibility flag dla fetch_redirect_error. Nie zakładamy równoważności. R09 oryginalnie A zastępuje B z 204, w odebranym wariancie B późne A dostaje 409 i pozostaje B. R2-10 nadal BLOCKED. R2-10-R PASS lokalnie. Sprawdzono retencję po roku, null, 404/410, rotację, spóźnione operacje, zachowanie 50 wpisów i odmowę 51. Brak nowej polityki usuwania.
- Chromium 156.0.8078.79, rzeczywiste SW i IndexedDB. RB01–20 PASS. P07-R PASS lokalnie, historyczne P07 FAIL z odstępstwem. P08 pozostaje, brak gwarancji jednego alertu. Zachowano Service Core, integrację katalogu, D1/D2, ADR-001–003, autoApply=false, Hybrid Premium i catalogue-network-v1. Bez powtarzania ich pełnych audytów.
- Dodatkowy sterownik połączył Chromium z lokalnym workerd/D1. Przerwanie po rzeczywistym lokalnym zapisie null, utracony ACK, STOP, dwie karty, syntetyczny wake, restart, ponowienie i sprawdzenie state. RB1 działa lokalnie, dwa powroty w tym restart, M08, dane, kotwice, koszty, projekcje i syntetyczne powiązanie zachowane. Podczas powrotu hold nie został zdjęty. W drugim, czystym profilu bez hold uruchomiono istniejący koordynator z syntetycznym kontekstem zgody i projekcją. Worker potwierdził epokę 2, rewizję 1 i nowy termin w D1. Nie wykazano zdalnej integracji ani rzeczywistej ciągłości subskrypcji telefonu.

## PRE-06–09 • granice integracji

[Izolacja](Izolacja.md) pozostaje częściowa. Główny plik Git wskazuje drugi projekt, a artefakt offline ma puste ustawienia. Nie utożsamiać Git z wdrożeniem Vercel. Publiczne odczyty obu stron zablokowało środowisko, dla Vercel zaobserwowano 403 na CONNECT. Nie ustalono zgodności kluczy publicznych i zakresu faktycznych odbiorców. Brak bezpiecznej podstawy do aktywacji W2 na zdalnym originie. Chroniony Worker przetwarza terminy ze wspólnej tabeli. Nie ma filtra Cron wyłącznie dla jednego urządzenia.

Próba D1 na syntetycznym rekordzie potwierdziła pięć wymuszonych wycofań batch po kolejnych krokach, 6→11 kolumn, 4 indeksy, zachowanie wszystkich sześciu pól, ponowienie bez skutku, W1 przed przejęciem i wersjonowane anulowanie po przejęciu. Oddzielny binding przywrócono do stanu wejściowego. Pierwszy sterownik zwrócił 403 przy parowaniu przez getWorker. Przejście na jawne trasy lokalne dispatchFetch rozwiązało problem próby. Bez zmian autoryzacji Workera. D1 odmówiło PRAGMA integrity_check (SQLITE_AUTH). D1 quick_check i integrity_check na logicznych kopiach SQLite przeszły. Zachowano logi obu błędów.

**Próba negatywna** wykazała, że R09 nie może pracować na sześciu kolumnach. Po przejęciu poprzedni niechroniony kontrakt przyjął późny zapis W1, zmienił termin z null i pozostawił numer rewizji oraz skrót bez zmian. To dowód zakazu mieszanego ruchu i niechronionego downgrade, nie regresja odebranego Workera. Minimalne zabezpieczenie to odcięcie każdej starej trasy przed przejęciem i kontrola faktycznej kolejki w razie wątpliwości. Test wykonano na odrzucanej bazie. Nie zmieniano R09 ani schematu.

[Procedura okna, dostępy i koszty](Wdrozenie.md) · [Przywracanie A–D](Powrot.md). Osobny szablon przerwy sprawdzono w lokalnym workerd dla czterech metod i dwóch równoległych scheduled, bez dostępu do danych i ruchu zewnętrznego. Nie dowodzi to wyłączenia trwających wywołań. Poleceń zdalnego CLI nie uruchamiano, równoważność importu pliku z D1 batch niepotwierdzona. Zabezpieczony eksport jest przydatny przed przejęciem, ale pełna odbudowa nadal wymaga potwierdzenia konfiguracji i flagi. Poprzedni kod f87a3ae7 pozostaje niedostępny.

## PRE-10–11 • dalsza decyzja

[Instrukcja właściciela](Telefon.md) · [20 kryteriów wobec 16 grup](Android.csv). Wszystkie fizyczne próby NOT RUN. Odpowiedź dostawcy nie jest dowodem wyświetlenia. [Macierz i rejestr dowodów](macierz.csv) wskazuje pliki w evidence/pre3b. [Rejestr ryzyk, blokad i STOP/GO](STOP-GO.csv). [Reprodukcja](README.md).

Najpierw niezależny odbiór i usunięcie blokad. PM-00 musi osobno określić operatora, zasoby, koszty, czas przerwy i procedurę awaryjną, zgodę na izolowaną próbę dokładnej ścieżki migracji, świeży eksport, bookmark i ewentualne odtworzenie, sterowanie ruchem, Cron i wersjami, zmianę D1 oraz publikację Workera. Osobnej decyzji wymaga ograniczenie transportu do jednego urządzenia po obu stronach, konfiguracja klienta i ewentualne zmiany Hostingu, później jawne przejęcie i rzeczywiste wysyłki do właściciela. Brak zgody oznacza utrzymanie STOP. Bez pilotażu, merge, DEV-05 lub zmian usług.
