# Jakość wydania lokalnego 1

Wynik catalogue/build.py, dane kontrolne w catalogue/quality.json. Liczymy klucze brands oraz pozycje models rejestru ledger, odrębne kody DU wariantów i wpisy aliases. Model oznacza pozycję rodziny handlowej, bez deklaracji rozstrzygnięcia generacji. EP8 z różnymi kodami zachowuje dwie pozycje źródłowe. Kategorie liczą wyłącznie modele. Duplicates to powtórzenia tej samej pozycji w różnych treściach słownika, po odjęciu pierwszego wystąpienia. Kopie identycznych plików liczone raz. LegacyIds to klucze overlay, bez dopisywania brakujących treści. OriginalTypes rozdziela treści worklist, w tym kandydatów zestawów i parametry. Brak osobnego słownika narzędzi.

Rules sumuje reguły z worklist i wąskie oszacowania z automaticTemplates. Część reguł dotyczy bezpieczeństwa bez interwału. Documents liczy unikalne URL z worklist. Technical i approved liczą sprawdzone i zatwierdzone dokumenty. Żadna reguła nie ma zweryfikowanego dowodu. Pending obejmuje wszystkie reguły. Conflicts liczy otwarte sprawy worklist. Missing liczy nazwane pozycje wykazu braków, które mogą się pokrywać. Nie mierzymy udziału w rynku.

```json
{
  "counts": {
    "brands": 34,
    "models": 218,
    "variants": 3,
    "aliases": 4,
    "legacyIds": 755,
    "rules": 23,
    "estimates": 12,
    "qualityRules": 11,
    "documents": 12,
    "technical": 0,
    "approved": 0,
    "pending": 23,
    "duplicates": 511,
    "conflicts": 21,
    "missing": 11,
    "dictionaries": 4
  },
  "categories": {
    "fork": 55,
    "shock": 33,
    "drive": 34,
    "brake": 31,
    "tire": 0,
    "post": 22,
    "motor": 43,
    "battery": 0
  },
  "overlayTypes": {
    "rules": 184,
    "serviceKitCandidates": 168,
    "workshopParameters": 203,
    "compatibility": 96,
    "safetyAlerts": 7,
    "upgradeEvidence": 14,
    "safetyNotices": 1,
    "parameters": 76,
    "workshopParts": 6
  },
  "originalTypes": {
    "rules": 11,
    "serviceKitCandidates": 3,
    "parameters": 7
  },
  "digest": "3de096b79644703da40f95256ed88d5470b546d5e86222b5b9dbaff298a5a8ff"
}
```
