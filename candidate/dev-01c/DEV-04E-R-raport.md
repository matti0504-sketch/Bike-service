# DEV-04E-R • WIP • raport dla nadzoru

**Do niezależnego odbioru lokalnego. Bramka kolejności zapisów po stronie usługi pozostaje zablokowana.** W lokalnym teście poprzedni termin W1 zastąpiono bezpośrednio terminem W2, bez kasowania subskrypcji. Standardowy build pozostaje offline. Nie uruchomiono usług, rzeczywistej dostawy, E.3–E.5, wdrożenia, merge, pilotażu ani DEV-05.

## Punkt startowy i zakres

Repozytorium matti0504-sketch/Bike-service, feature/dev-04-push-notifications. HEAD, FETCH_HEAD i ls-remote zgodne na wejściu c25e9c8e520caa4240db989e3282beb628cdbf71. Praca na istniejącym czystym worktree. Zweryfikowano 346 wpisów SHA256SUMS.DEV04E. W środowisku pozostała kopia poprzedniego ZIP o oczekiwanym SHA-256 eabce1c4226cc221c7cd458eea06d65158c4cd22f736a0669f000adbda5f32a8. CRC, 382 wpisy i porównanie plików kandydata z Git poprawne. Dostępne także fixtures/57adb3b.zip i RB1. Brak brakujących plików wejściowych. Szczegóły w evidence/dev04er/input.log.

- Kod aplikacji i testy Node a186d4ff2a41505330e3dc5d48eb4790a6b8d225.
- Rozszerzenie testu przeglądarkowego f90d3215c3a46fa2f75cea55b41032c09d3653d1. Wyłącznie dev04e/browser.py. Przebieg w restart.log.
- Końcowy checkpoint dokumentacyjny w CHECKPOINT.txt. [Wykaz zmian](CHANGES.DEV04ER.txt), [macierz](DEV-04E-R-macierz.csv), [kontrakt i wniosek PM-00](dev04e/CONTRACT-R.md).

## Przyczyna i dowód

Poprzedni localUpdate wyłączał W1, utrwalał tylko metadane W2 i pomijał reschedule. Pair i push widziały wyłącznie wyłączony slot. Wprowadzono osobną intencję planowania powiązaną z zatwierdzoną projekcją, bez zmian evaluate, reminder-plan, noticeSnapshot, D1/D2, ADR, autoApply=false, mechanizmu hold i wyglądu aplikacji.

|R01, czas Unix w ms|W1|Oczekiwany następca|Odczyt SQLite|
|---|---:|---:|---:|
|[Przed](evidence/dev04er/before.log) FAIL|2053897200000|2053983600000|2053897200000|
|[Po](evidence/dev04er/after.log) PASS|2053897200000|2053983600000|2053983600000|

Wejściowy test E05 powtórzono w entry.log. W contract.log pozostał test braku zapisu w trybie bez adaptera. Zmieniono wyłącznie atrapę magazynu tego zestawu, by obsługiwała zapis grupowy. R01 jest osobnym testem na aktywnym lokalnym adapterze. W Node wykonano kod obsługi komunikatów i jego kolejkę, z symulowanym magazynem i transportem oraz rzeczywistą funkcją api odzyskanego 137.0 z SQLite w pamięci. Zestaw nie certyfikuje aktywnego wdrożenia.

public/index.html i public/service-notices.js przekazują opcje oraz wznawiają wyłącznie aktualną intencję. public/service-notice-worker.js atomowo zapisuje w IDB wyłączony slot zgodności i stan lokalny. Pełna projekcja transportowa pozostaje wyłącznie za bramkami testu. Worker wybiera aktywny tryb do parowania i wybudzania. Wymusza ponowne ustalenie terminu po wybudzeniu i nie ufa staremu potwierdzeniu po timeout. Stary profil, generacja i karta nie mogą ponowić nieaktualnego wpisu. Przy braku następnego terminu dozwolona operacja wysyła null. Brak zgody, konfiguracji lub blokada odzysku zatrzymują operację. Nie wysyła się danych roweru.

## Regresja i ograniczenia

- R01–R16 zaliczone w zakresie lokalnym. Zdalnie i fizycznie BLOCKED. W R09 klient ponawia prawidłowy stan, lecz **kolejność na serwerze pozostaje BLOCKED**. Udana próba odtworzenia wyścigu oznacza potwierdzenie ograniczenia.
- Node 89 dotychczasowych + 7 DEV-04E + 12 nowych = 108 zaliczonych, bez pominiętych testów. W tym jeden test stwierdzający istnienie wyścigu. Sprawdzono rzeczywiste due w SQLite dla 23/24/25 godzin, końca miesiąca i roku przestępnego, wielu rowerów, ANY/ALL, ustawień własnych, utraty odpowiedzi, wznowienia, wyłączenia, parowania i wybudzenia. h/km bez ekstrapolacji. R12 używa atrapy odpowiedzi dostawcy.
- W Chromium prawdziwy SW i IDB, lokalne parowanie i atrapa transportu. Starsza karta odrzucona, po zatrzymaniu i starcie zachowana sekwencja 3. Pierwsza rozszerzona próba nie potwierdziła zatrzymania, bo oczekiwała również zniknięcia obiektu Playwright (restart-first.log). Potwierdzenie stanu procesu przez CDP i odczyt IDB po restarcie w restart.log. Adapter testowy ponownie podpięto po starcie. Nie sprawdzano fizycznego wybudzenia.
- Przy opracowaniu testu zmiany czasu pierwsza próba ujawniła brak tablicy faz w syntetycznym wejściu W1. Uzupełniono fixture. Bez zmiany logiki kalendarza.
- Regresja DEV-04 obejmuje 19 prób lokalnych, scenariusz 04 fizycznego ekranu pozostaje zablokowany. ADR-001 recovery/auth/transfer/conflict/faults/layout, w tym 7 języków × 7 szerokości. Autoryzacja konta i chmura symulowane. M05–M08, historia, koszty, kotwice, odczyty, D1, D2 i catalogue-network-v1 bez wykrytej regresji. 320/390 px offline bez błędów. RB01–20 PASS, P07-R PASS, historyczny P07 FAIL z odstępstwem. P08 po błędzie między wyświetleniem i zapisem możliwa druga próba z tym samym identyfikatorem.
- **Decyzja PM-00.** Historyczny PUT bez rewizji pozwolił opóźnionemu terminowi 2053983600000 zastąpić potwierdzony 2054070000000. Ponowne wybudzenie naprawiło wynik lokalnie. Brak gwarancji kolejności lub punktualności, zwłaszcza gdy wybudzenie nie nadejdzie. Przed aktywacją wymagana weryfikacja rzeczywistego kodu i decyzja o warunkowym zapisie z rewizją oraz polityce starszych klientów. Nie zmieniano API. E.1 otwarty. Wcześniejszy brak emulatora Firestore pozostaje poza próbą E-R.

## Powtarzanie

Linux x86_64, Node 24.22.3, Python 3.12.14, Chromium 156.0.8078.79, Playwright i websockets. Z candidate/dev-01c rozpakowanego pakietu w izolowanym środowisku:

```bash
d=$(mktemp -d)
python3 build_local_139_1.py "$d/app.zip"
python3 rollback/build.py "$d/rb.zip"
python3 -m zipfile -e "$d/app.zip" "$d/app"
python3 -m zipfile -e "$d/rb.zip" "$d/rb"
CR_BUILD="$d/app" RB_BUILD="$d/rb" D1_OLD_ZIP="$PWD/../../fixtures/57adb3b.zip" OUT="$d/results" bash dev04e/regression.sh
```

[Logi](evidence/dev04er) odpowiadają skryptom dev04e/regression.sh i tests/dev04.sh. Aby odtworzyć bazowy FAIL w osobnej kopii git archive c25e9c8, dodać do niej tylko dev04e/handoff.mjs i wykonać z candidate/dev-01c polecenie `TZ=Europe/Warsaw node --test --test-isolation=none --test-name-pattern=R01 dev04e/handoff.mjs`. [Instrukcja RB1](rollback/README.md).

## Wydanie

Dwie niezależne ekstrakcje git archive testowanego kodu. Porównanie cmp obu par buildów i RB1 z poprzednim artefaktem. Kontrole składni, zakresu i CRC w check.log. Brak workflow i wykonywalnego pre-push. SHA256SUMS.DEV04ER obejmuje śledzone pliki kandydata poza samym manifestem. Historyczne manifesty wskazują własne rewizje. Skan wzorców sekretów i adresów wykazał jedynie syntetyczny adres .invalid w tests/dev03r2.test.mjs. Nie używano rzeczywistych danych klientów ani nie generowano kluczy.

|Build|Pliki|Bajty|SHA-256|
|---|---:|---:|---|
|Aplikacja|33|3601840|4e421736b9a35692ba67a09cedf52f620ba50a5dd94f1350a8c237be1ea51d58|
|RB1|17|3354811|d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e|
