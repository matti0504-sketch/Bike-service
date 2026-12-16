# DEV-01C • C-R.0 • WIP / BLOCKED

Baza recovery/dev-01b `88209f70fe2075e09d3e255c5612ac458d8705ac`.
main `7acc4d8337bf16b26ddbe38406de2b5dff6bdad4`.
Nowa gałąź feature/dev-01c-reconstruction. [Pochodzenie, porównanie, testy i blokada usług](candidate/dev-01c/README.md).
[Historyczny status](recovery/dev-01b/PROJECT_STATUS.md) pozostaje zamrożony.

Instrukcja PM-00 ma 26 424 bajty, SHA-256
`05eb1f26d0e0d929ef7a2924c41a4356ee5873d649f6973fc75dc68955e3e981`.
Kopie identyczne. Brak pliku BikeService-DEV-01B-Recovery.zip w dostępnych
załącznikach. Wymagane potwierdzenie rewizji 4 poza publicznym repozytorium
(28 288 373 bajty, 112 plików, SHA-256
`6d906582efbf8aab84ea9ce6793ec9f6ca8c201a8921e1badbfbfaee46512e4b`,
111 sum i 88 wpisów Git). Drzewo bazowe ma 88 wpisów typu blob.
Zgodność z manifestem ZIP pozostaje niezweryfikowana.

Macierz oczekiwana w DEV-01B/recovery/evidence/phone-2026-12-15/BikeService-139.1-Service-Core-macierz-testow.xlsx.
Według phone-artifact-manifest.json 23 471 bajtów, SHA-256
`0f95e5602044ac514aec2082a1893b486bd8e406d54f4ee70b7c0140117b7d23`.
PM-00 podaje 79 P0, 8 P1 i 9 kryteriów. Po weryfikacji przenieść oryginalne
ID, priorytet, scenariusz, kryterium i oczekiwanie. Rozpocząć z niewykonanym
statusem, pustym wynikiem i dowodem. Bez arkusza nie nadano ID ani wyników.

Plan checkpointów według PM-00

1. C-R.0 WIP obejmuje bazę B i testy offline. Zamknięcie osobnym commitem po
   potwierdzeniu ZIP, przygotowaniu macierzy i weryfikacji technicznej.
2. C-R.1 dopiero po odbiorze. Dalsze C-R.2, C-R.3 i C-R.4 poza tym zleceniem.
   Brak zmian usług i wdrożeń. Kopia aktywnej konfiguracji pozostaje otwarta w DEV-02.

## Uzupełnienie C-R.0 • WIP/BLOCKED

Checkpoint wykonawczy `dcc406a308754db3e0507fc3a2852a93e9ca2c29` pozostaje
źródłem wyników. Po zgłoszeniu błędu wysyłki mobilnej uzupełniono jedynie
dokumentację i [pusty rejestr wyników](candidate/dev-01c/matrix-template.csv).
Bez ponownego uruchamiania testów. C-R.1 wstrzymany.

Porównanie z sekcją I instrukcji PM-00 potwierdza w Git drzewo bazowe
`ddcb9c70e0110b777b16ef54fb5a3e1ddfacda14` i blob głównego index.html
`27f537e9a37324b07df2e63444a23333c6384472`. PM-00 potwierdził wcześniej
integralność rewizji 4. Niezależna kontrola archiwum w tej sesji pozostaje otwarta.

### Materiały do przekazania poza publicznym repozytorium

1. Do przygotowania macierzy wystarczy wyłącznie XLSX wskazany powyżej.
   Sprawdzić rozmiar i sumę według [manifestu telefonu](recovery/dev-01b/evidence/phone-2026-12-15/phone-artifact-manifest.json).
   Odczytać oryginalne ID jako tekst, zachować priorytety i treść. Sprawdzić
   unikalność 87 ID, podział 79/8 i pokrycie 9 kryteriów. Rozbieżności zgłosić.
   Rejestr ma obecnie tylko nagłówek. Przy imporcie pozostawić wynik, dowód
   i SHA wykonania puste. Nie mapować automatycznie wykonanych testów B.
2. Do częściowego porównania zawartości wystarczą `SHA256SUMS.txt` z 111 wpisami
   oraz manifest Git z 88 blobami rewizji 4. Dokładna nazwa tego drugiego
   pliku nie występuje w instrukcji. Odczytać ją ze spisu SHA. Nie używać
   manifestu stage-b jako manifestu całego pakietu.
3. Do uzupełnienia źródeł PM-00 potrzebny jest główny `DEV-01B-raport-PM-00.md`.
   Pomocnicze źródła wymagań z katalogu macierzy to
   `BikeService-139.0-audyt-Service-Intelligence.html` (59 136 B) oraz
   `BikeService-139.0-statystyki-katalogu.xlsx` (75 752 B). Nie są wymagane
   do przepisania macierzy. Sumy w manifeście telefonu.
4. Do potwierdzenia SHA-256 samego ZIP, CRC, pełnego zestawu plików i wszystkich
   sum potrzebny jest oryginalny ZIP rewizji 4 lub jego identyczna bajtowo kopia.
   Po udostępnieniu całego ZIP osobna wysyłka pozycji 1–3 jest zbędna.

W Git są już B, raporty A/B, projekt techniczny, raport przekazania Codexa,
uzupełnienie PM-00, status historyczny, dowód testu PUSH oraz mapa pochodzenia HTML.
Nie potrzeba ich osobnych kopii, prywatnych konfiguracji ani danych użytkowników.
Blokada usług DEV-02 pozostaje niezależna od dostarczenia materiałów.
