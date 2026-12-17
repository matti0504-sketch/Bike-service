# DEV-04E.3B-PRE • pakiet dowodowy • STOP

Nie zawiera kopii aplikacji ani nowego buildu. Weryfikacja plików pakietu poleceniem sha256sum -c SHA256SUMS w jego katalogu głównym. Dokumenty i dodatkowe narzędzia są pod candidate/dev-01c/pre3b. Przed próbą użyć osobnego rozpakowania zatwierdzonego BikeService-DEV-04E-R2.1-WIP.zip o SHA-256 d1101e348aced83e31ac50e07e7850a7e841a1c948d17efbcc165e247608d1d4. Zweryfikować tamten manifest przed dodaniem samego folderu pre3b do candidate/dev-01c. Alternatywnie użyć checkoutu końcowego PRE i oryginalnych dwóch buildów R2.1. Nie zastępować wcześniejszych dowodów.

Środowisko Linux x64 glibc, Bash, Node 24.22.3, npm 11.19.1, Miniflare 4.20260730.0, workerd 1.20260730.1, Python 3.12.14, Playwright 1.62.0, websockets 16.0, Chromium 156.0.8078.79. Użyć istniejącego laboratorium z dev04er21/README.md. MF to katalog z package.json, package-lock.json i node_modules. Bez pełnego cache nie ponawiać instalacji offline. Brak wersji oznacza BLOCKED. Nie są potrzebne GitHub Actions ani dostęp do chmury. Do prób potrzebne są porty loopback i odrębny profil przeglądarki. Katalog wyników nie może wcześniej istnieć.

```bash
cd candidate/dev-01c
: "${MF:?}"
D=$(mktemp -d)
export CR_BUILD="$D/app" RB_BUILD="$D/rb" OUT="$D/results"
python3 -m zipfile -e ../../build/BikeService-DEV-04E-R2.1-WIP.zip "$CR_BUILD"
python3 -m zipfile -e ../../build/BikeService-138-RB1.zip "$RB_BUILD"
bash pre3b/run.sh
```

Skrypt grupuje wykonane polecenia. Nie wykonuje odczytu publicznych domen, dostępu do Git, migracji zdalnych ani wywołań Wrangler. Oczekiwane ograniczenie flagi jest w osobnym logu. Narzędzie public_config.py jest odrębnym, opcjonalnym odczytem tylko dwóch uprawnionych publicznych stron i wskazanego przez HTML pliku push-config.js. Nie uruchamia JavaScript ani nie drukuje kluczy. Porównanie głównego index.html wymaga checkoutu Git. Skrypt phone.py odtwarza mapowanie 20×16 z historycznych dokumentów.

browser.py rozszerza sterownik ADR-003 w pamięci, zachowuje asercje rollbacku i wyłącza z zakazu HTTP wyłącznie lokalny POST /pre-local. Relay komunikuje się przez stdin z jednorazowym workerd, bez dostępu do usług. Kontroler, IDB i odbiorca RB1 są rzeczywiste. Urządzenie, decyzja o przejęciu i dane są syntetyczne. Pełny powrót zachowuje hold. Dodatni test rotacji działa na osobnym czystym profilu. Żaden wynik nie jest niezależnym podpisem odbiorowym.

Aktualne dowody są w evidence/pre3b. Dołączone źródła Workera i migracji są wyciągiem z bazy pod te same ścieżki, nie materiałem do bezwarunkowego wdrożenia. Źródła wykonawcze powiązane przez artifacts.sha256. Używać wyłącznie zatwierdzonego zestawu R2.1.
