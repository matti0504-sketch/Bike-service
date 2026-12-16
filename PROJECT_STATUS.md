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
