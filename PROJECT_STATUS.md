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

## Macierz Service Core 139.1 • weryfikacja PASS

Oryginalny plik `BikeService-139.1-Service-Core-macierz-testow.xlsx` dostarczono
osobno. Rozmiar 23 471 bajtów i SHA-256
`0f95e5602044ac514aec2082a1893b486bd8e406d54f4ee70b7c0140117b7d23`
są zgodne z [manifestem telefonu](recovery/dev-01b/evidence/phone-2026-12-15/phone-artifact-manifest.json).
Kontrola CRC arkusza bez błędów. Oryginał pozostaje poza repozytorium.

[Rejestr](candidate/dev-01c/matrix.csv) zachowuje wszystkie osiem kolumn
arkusza „Przypadki” oraz kolejność 87 wierszy. Sprawdzono zgodność po ponownym
odczycie CSV. ID są unikalne, bez luk w seriach D01–D07, E01–E10, H01–H14,
M01–M09, P01–P12, R01–R03, S01–S16, U01–U07 i Z01–Z09.
P1 mają D06, H14, P08, P10, R03, S07, U04 i Z08. Pozostałe 79 ma P0.

Liczby przypadków i priorytety w 15 obszarach zgadzają się z arkuszem „Pokrycie”.
Sprawdzono przypisania i liczebności [KA1–KA9](candidate/dev-01c/criteria.csv).
Jeden przypadek może obejmować kilka kryteriów. Podział z „Jak czytać” jest
zgodny z planem (30 integracyjnych, 23 jednostkowe, 16 w emulatorze Firestore,
15 przeglądarkowych i 3 na rzeczywistym Androidzie).

Wszystkie statusy C-R to NIEWYKONANY. Pola wyników, dowodów, SHA, buildów reguł
i rodzaju uruchomienia pozostają puste. Przy przyszłym wykonaniu P0 zapisać
rewizję aplikacji, build reguł, ID i rodzaj uruchomienia. Dla regresji zachować
zanonimizowany stan przed i po operacji. Nie przypisano wcześniejszych wyników B ani C.

Plan checkpointów według PM-00

1. C-R.0 WIP obejmuje bazę B i testy offline. Zamknięcie osobnym commitem po
   potwierdzeniu ZIP i weryfikacji technicznej.
2. C-R.1 dopiero po odbiorze. Dalsze C-R.2, C-R.3 i C-R.4 poza tym zleceniem.
   Brak zmian usług i wdrożeń. Kopia aktywnej konfiguracji pozostaje otwarta w DEV-02.

## Uzupełnienie C-R.0 • WIP/BLOCKED

Checkpoint wykonawczy `dcc406a308754db3e0507fc3a2852a93e9ca2c29` pozostaje
źródłem wyników bazowych. Pusty szablon z checkpointu
`db3bfd4382c96b8a2d174cd2e7f5056c45bd2a0d` zastąpiono pełnym rejestrem.
Bez ponownego uruchamiania testów. C-R.1 wstrzymany.

Porównanie z sekcją I instrukcji PM-00 potwierdza w Git drzewo bazowe
`ddcb9c70e0110b777b16ef54fb5a3e1ddfacda14` i blob głównego index.html
`27f537e9a37324b07df2e63444a23333c6384472`. PM-00 potwierdził wcześniej
integralność rewizji 4. Niezależna kontrola archiwum w tej sesji pozostaje otwarta.

### Materiały do przekazania poza publicznym repozytorium

1. Do częściowego porównania zawartości wystarczą `SHA256SUMS.txt` z 111 wpisami
   oraz manifest Git z 88 blobami rewizji 4. Dokładna nazwa tego drugiego
   pliku nie występuje w instrukcji. Odczytać ją ze spisu SHA. Nie używać
   manifestu stage-b jako manifestu całego pakietu.
2. Do uzupełnienia źródeł PM-00 potrzebny jest główny `DEV-01B-raport-PM-00.md`.
   Pomocnicze źródła wymagań z katalogu macierzy to
   `BikeService-139.0-audyt-Service-Intelligence.html` (59 136 B) oraz
   `BikeService-139.0-statystyki-katalogu.xlsx` (75 752 B). Nie są wymagane
   do przepisania macierzy. Sumy w manifeście telefonu.
3. Do potwierdzenia SHA-256 samego ZIP, CRC, pełnego zestawu plików i wszystkich
   sum potrzebny jest oryginalny ZIP rewizji 4 lub jego identyczna bajtowo kopia.
   Po udostępnieniu całego ZIP osobna wysyłka pozycji 1–2 jest zbędna.

W Git są już B, raporty A/B, projekt techniczny, raport przekazania Codexa,
uzupełnienie PM-00, status historyczny, dowód testu PUSH oraz mapa pochodzenia HTML.
Nie potrzeba ich osobnych kopii, prywatnych konfiguracji ani danych użytkowników.
Blokada usług DEV-02 pozostaje niezależna od dostarczenia materiałów.
