# Odtworzenie ADR-003 w niezależnym laboratorium

Linux x64 glibc, Bash, Node 24.22.3 (.nvmrc), npm 11.19.1, Miniflare 4.20260730.0, workerd 1.20260730.1. Testy przeglądarkowe dodatkowo Python 3.12.14, playwright 1.62.0, websockets 16.0, Chromium 156.0.8078.79 z /usr/bin/chromium lub CHROMIUM_PATH. Potrzebne działające procesy potomne i gniazda 127.0.0.1. Nie używać profilu osobistego. Nie są potrzebne konto, klucze ani wrangler.

Zacząć w katalogu głównym rozpakowanego ZIP. Sprawdzić sumy przed instalacją. Blokada wersji npm jest w dev04er21, ponieważ starszy test wyszukuje Miniflare względem katalogu roboczego. Uruchomienie ze złego katalogu bez zależności może skutkować MODULE_NOT_FOUND. Nie używać Node 22.16.0 do porównania.

```bash
sha256sum --quiet -c SHA256SUMS
cd candidate/dev-01c
sha256sum --quiet -c SHA256SUMS.DEV04ER21
unset MF
export OUT="$(mktemp -d)"
cd dev04er21
node -v
npm -v
npm ci --offline --ignore-scripts --no-audit --no-fund
tail -n 3 ../evidence/dev04er21/runtime.log | sha256sum --check - || exit 1
node ../dev04er2/test.mjs
cd ..
bash dev04er21/run.sh --node
```

Porównać wszystkie trzy sumy z runtime.log. Wersje przed sumami nie są wpisami manifestu. Brak lokalnej pamięci podręcznej npm wymaga jednorazowego przygotowania na autoryzowanym stanowisku tej samej platformy. W katalogu z package.json i package-lock.json wykonać `npm ci --ignore-scripts --no-audit --no-fund --cache /ścieżka/cache`. Do odizolowanego laboratorium przenieść wyłącznie dedykowany cache pakietów bez plików konfiguracyjnych i logów. Ustawić npm_config_cache na jego katalog. Ten ZIP zawiera lockfile i sumy, nie dystrybuuje binariów ani prywatnego cache. Alternatywnie ustawić MF na bezwzględną ścieżkę do osobnego katalogu z tym samym package.json, package-lock.json i instalacją. Instalacja testowa wykonawcy pochodziła z czystego npm ci --offline.

Pełny przebieg celowany zamiast samego --node z katalogu candidate/dev-01c po instalacji. Użyć nowego OUT. Nie trzeba oddzielnie powtarzać wcześniejszych poleceń node.

```bash
export OUT="$(mktemp -d)"
export CR_BUILD="$OUT/app" RB_BUILD="$OUT/rb"
python3 -m zipfile -e ../../build/BikeService-DEV-04E-R2.1-WIP.zip "$CR_BUILD"
python3 -m zipfile -e ../../build/BikeService-138-RB1.zip "$RB_BUILD"
bash dev04er21/run.sh
```

Preflight z --source-flag jest osobną próbą. Znany błąd nieznanej flagi skrypt oznacza BLOCKED i kontynuuje inne testy, pozostałe błędy przerywają przebieg. Logi w OUT. R09 porównuje zabezpieczony eksport z odebraną poprawką. Test browser.py dodaje punkty kontrolne przed i po przejściu w pamięci procesu test.py, zachowuje wszystkie asercje i nie zmienia artefaktu RB1. W prawdziwym SW z IndexedDB symuluje lokalny transport wraz z utraconym ACK. Oddzielny test.mjs używa rzeczywistego lokalnego workerd i D1 z syntetycznym wejściem, symulowanym magazynem klienta i atrapą wysyłki. Nie wywołuje domen PUSH. Świeże procesy nie oznaczają niezależnego odbioru.

Dwa buildy można odtworzyć z dwóch czystych rozpakowań, uruchamiając w każdym python3 build_local_139_1.py oraz python3 rollback/build.py z osobnymi, wcześniej nieistniejącymi ścieżkami docelowych ZIP jako argumentami. Porównać przez cmp i sha256sum.
