# BikeService 136.1 — weryfikacja reguł bez zmiany produkcji

Reguły dotyczą ścieżki `users/{uid}/syncRecords/{key}`. Użyj dokładnego pliku `firestore.rules` z 136.1. Testy aplikacji z symulowanym Firestore badają zachowanie klienta. Poniższe czynności służą osobno do sprawdzenia wykonania samych reguł.

**Wynik dla 136.1.** Właściciel zgłosił 7 zaliczonych testów i kod wyjścia `0` w Google Cloud Shell, na emulatorze projektu `demo-bikeservice`. Użyto oryginalnych reguł z commita `99db08f`. Poniższe polecenie z checkoutu używa identyfikatora `demo-bike-service`, zapisanego w teście repozytorium. Oba identyfikatory dotyczą projektów demonstracyjnych emulatora.

## Metoda podstawowa — rzeczywisty emulator

W katalogu repozytorium użyj Node.js, npm i Javy zgodnej z Firebase CLI. Środowisko testowe musi mieć dostęp do pobrania pliku `cloud-firestore-emulator` z Google Cloud Storage. Poniższe polecenie wybiera identyfikator projektu demonstracyjnego. Testy wymagają adresu loopback i czyszczą wyłącznie bazę emulatora tego projektu.

```bash
BS_RULES_TOOLS=$(mktemp -d)
npm install --prefix "$BS_RULES_TOOLS" firebase@13.5.0 firebase-tools@15.39.0 @firebase/rules-unit-testing@6.0.0
NODE_PATH="$BS_RULES_TOOLS/node_modules" "$BS_RULES_TOOLS/node_modules/.bin/firebase" \
  emulators:exec --only firestore --project demo-bike-service 'node --test tests/firestore_rules.cjs'
```

Wymagany wynik to kod wyjścia `0` i przejście wszystkich testów. Testy zapisują również komplet rzeczywistych dokumentów wygenerowanych przez serializator z HTML. Sprawdzają `serverTimestamp()`, prawidłowy odczyt i zapis właściciela, rewizje, usunięcia logiczne, wrogie ścieżki, obcy UID, dostęp bez logowania, próby nadania Pro, zbyt duże pola i nieprawidłowe daty. Błąd pobrania lub startu emulatora oznacza brak wyniku testów reguł. [Testowanie reguł z emulatorem](https://firebase.google.com/docs/firestore/security/test-rules-emulator)

## Metoda ręczna — Firebase Rules Playground

1. W Firebase Console otwórz **osobny projekt testowy** z bazą Cloud Firestore `(default)`. Nie wybieraj `bikeservice-a9794`. Otwórz **Firestore Database → Rules**. Zapisz dotychczasową zawartość edytora. Wklej `firestore.rules` 136.1 do edytora jako szkic. Otwórz **Rules Playground** lub **Simulator**. Nie naciskaj **Publish**. Symulator służy do obliczenia decyzji na podstawie reguł z edytora. [Firebase Rules Simulator](https://firebase.google.com/docs/firestore/security/get-started#test_your_rules)
2. Wybierz typ operacji i podaj ścieżkę bez prefiksu `/databases/(default)/documents`, np. `/users/alice/syncRecords/bike!trail!`. Dla uwierzytelnionych symulacji włącz **Authenticated** i podaj UID `alice` albo `bob`. Dla gościa wyłącz uwierzytelnienie. Użyj sztucznych UID. Nie podawaj identyfikatorów rzeczywistych klientów.
3. W testowym projekcie, jeśli symulator potrzebuje istniejącego stanu do `get`, `update` lub `delete`, możesz przygotować syntetyczne rekordy w zakładce **Data** z użyciem uprawnień administratora tego testowego projektu. Dla `/users/alice/syncRecords/bike!trail!` użyj formatu poniżej, z `rev` równym `1` i `updatedAt` typu timestamp. Dla `/users/alice/entitlements/current` użyj `{ "plan": "free" }`. Zapis administratora w zakładce Data omija reguły. Wyniki bezpieczeństwa odczytuj z symulacji, a nie z możliwości edycji w zakładce Data.
4. Zapisz rezultat każdej operacji jako **ALLOW**, **DENY** albo **NIEWYKONANY**. Jeśli określona operacja lub typ wartości nie jest dostępny w interfejsie, pozostaw **NIEWYKONANY** i sprawdź przypadek w oficjalnym emulatorze.

### Przykładowy dokument

```json
{
  "kind": "bike",
  "bike": "trail",
  "item": "",
  "deleted": false,
  "data": { "name": "Trail", "hours": 2, "km": 15, "electric": true },
  "rev": 1,
  "updatedAt": "w edytorze wybierz timestamp, nie string"
}
```

| Operacja i ścieżka | Tożsamość / zmiana | Oczekiwany wynik właściwego pliku |
| --- | --- | --- |
| `get /users/alice/syncRecords/bike!trail!` | `alice`, potem `bob`, potem gość | ALLOW, DENY, DENY |
| `list /users/alice/syncRecords` | `alice`, potem `bob`, potem gość | ALLOW, DENY, DENY |
| `create /users/alice/syncRecords/bike!new!` | Ustaw `bike: "new"`, rewizję `1` i czas serwera. Uruchom jako `alice`, `bob`, gość. | ALLOW, DENY, DENY |
| `update /users/alice/syncRecords/bike!trail!` | Zmień `data.name`, zwiększ `rev` z `1` do `2`, użyj czasu serwera. Uruchom jako `alice`, `bob`, gość. | ALLOW, DENY, DENY |
| `update /users/alice/syncRecords/bike!trail!` | Ustaw `deleted: true`, `data: {}`, rewizję `2` i czas serwera. Uruchom jako `alice`, `bob`, gość. | ALLOW, DENY, DENY |
| `delete /users/alice/syncRecords/bike!trail!` | `alice`, `bob`, gość | DENY we wszystkich przypadkach |
| `create /users/bob/syncRecords/bike!new!` | `alice` i poprawne dane. Powtórz z dodatkowym polem `uid: "bob"` lub `data.owner: "bob"`. | DENY |
| `create /users/alice/syncRecords/bike!new!` | `alice`, poprawne dane i dodatkowe `uid: "bob"` lub `data.plan: "pro"` | DENY |
| `get /users/alice/entitlements/current` | `alice`, `bob`, gość | ALLOW, DENY, DENY |
| `create`, `update`, `delete` uprawnień | `alice` dla własnego dokumentu, `bob` dla dokumentu Alice oraz gość | DENY we wszystkich przypadkach |
| `create` rekordu `bike` | Dodatkowe `photo`, licznik jako tekst, niezgodność klucza z identyfikatorem `bike` albo błędna rewizja | DENY w każdym wariancie |
| `create /users/alice/syncRecords/entry!trail!r-audit` | `kind: "entry"`, `bike: "trail"`, `item: "r-audit"`, dane `{ "kind": "ride", "date": "2025-02-29", "title": "Test", "h": 1, "km": 1 }` | DENY. Powtórzenie z poprawną datą `2024-02-29` i czasem serwera powinno dać ALLOW. |
| `create` poprawnego przejazdu jako właściciel | `data.note` z 12 000 liter `a`, następnie z 12 001 liter `a` | ALLOW, DENY przy pozostałych poprawnych polach |

### Ograniczenia symulatora

Aplikacja zapisuje `updatedAt` przez `serverTimestamp()`. Reguły wymagają `updatedAt == request.time`. Ręcznie podana data, nawet bliska bieżącej, zwykle nie spełnia tego warunku. Jeżeli interfejs nie umożliwia użycia transformacji czasu serwera, pozostaw pozytywne zapisy dokładnego pliku jako **NIEWYKONANE**. Odmowa poprawnego zapisu dla właściciela spowodowana samym znacznikiem czasu **nie potwierdza izolacji** przy odmowie tej samej operacji dla obcego użytkownika.

Do dodatkowej diagnostyki można w **niepublikowanym szkicu projektu testowego** zastąpić wyłącznie `r.updatedAt == request.time` przez `r.updatedAt is timestamp`. Zawsze najpierw uzyskaj **ALLOW** dla poprawnego zapisu właściciela, a potem zmień pojedynczo UID, ścieżkę, rewizję lub typ pola. Odnotuj, że taka próba bada reguły z poluzowaną kontrolą czasu. Usuń ten szkic po testach. Nie publikuj go. Dokładne działanie oryginalnego warunku `request.time`, transakcji i odczytów zbiorczych wymaga testu rzeczywistego emulatora.

Po zakończeniu opuść edytor bez publikowania zmian. Dla reguł z `99db08f` zapisanym punktem odniesienia jest zaliczony przebieg emulatora w Cloud Shell. Zmiana pliku reguł wymaga ponowienia testów. Odrębny test aplikacji z wdrożonym Firestore przebiega w projekcie `bikeservice-test`. [Plan testu wdrożeniowego](WDROZENIE-TESTOWE-136.1.md)
