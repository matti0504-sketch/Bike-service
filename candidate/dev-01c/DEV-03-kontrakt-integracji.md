# DEV-03 • rozliczenie DEV-02C do decyzji PM-00

## 1. Tożsamość i odzyskanie

Kompilator catalogue/build.py pracuje na dokładnych wyciągach JSON z componentCatalog oraz Quality A. SHA-256 źródła i wyciągu oraz commit w DEV-03-rejestr-zrodel.json. W repozytorium polecenie python3 catalogue/recover.py wymaga historii Git, w tym obiektu c19ad86 z feature/central-i18n. Do powtórzenia wydania poza Git wystarczą catalogue/raw, ledger, rejestr oraz trzy JSON Quality A w pakiecie. Uruchom python3 catalogue/build.py z candidate/dev-01c. Historyczne wydanie odtwarza się z przypisanego commita, bez zastępowania słowników nowszymi.

- Kolejne ID B i M przydziela opiekun w ledger.json. Rejestr jest dopisywany, wycofane ID rezerwuje retired. Zmiana treści pod tą samą rewizją jest niedopuszczalna. Zmiana branży, generacji lub konstrukcji wymaga nowej tożsamości i dowodów. Rocznik jest kwalifikatorem. V-DU oznacza jawny kod wariantu Shimano. Brak kodu nie uprawnia do potwierdzenia tożsamości.
- Mapa locations wskazuje SHA wyciągu, kategorię, markę i indeks od zera. Scalono tylko identyczne pozycje tego samego słownika rodzin w jego kolejnych kopiach. Nie scalano generacji, części ani dowodów. Brak ID producenta w historycznej liście oznacza lokalny klucz. Trzy aliasy kodowe i transliteracja Ohlins służą wyszukiwaniu. NFKC i ignorowanie wielkości liter dotyczą filtra. Tekst użytkownika nie przydziela ID.
- Pozycje Quality A mapują oryginalny recordId na status blokady. Overlay nie dostarcza 755 pełnych rekordów. W quality-report są również dwie wadliwe referencje FOX i powiązane wpisy. Cała warstwa pozostaje odizolowana. Przed przyjęciem nowego źródła konieczne są potwierdzone pochodzenie, trwały identyfikator i przegląd mapy przez opiekuna oraz PM-00. Niezgodność lub wieloznaczność wymaga zachowania obu zapisów i osobnej decyzji. Nie przypisujemy wariantu przez podobieństwo nazwy. Nieznany klucz importu zatrzymuje kompilację do aktualizacji ledger. Konflikty treści pozostają w rejestrze, bez automatycznego rozstrzygnięcia.

## 2. Kategorie i zakresy

| Slot | Obiekt | Czynność |
|---|---|---|
| fork | widelec | small i full osobno |
| shock | amortyzator | small i full osobno |
| drive | napęd | plan napędu |
| brake | hamulec | plan hamulca |
| tire | opona własna | tire i niezależny milk |
| post | sztyca, także historyczne dropper | small, medium, full wg konfiguracji |
| motor | silnik | oddzielny plan elektryczny |
| battery | akumulator własny | oddzielny plan elektryczny |

ID modelu i wariantu w equipment są opcjonalne. Wybór kodu nie oznacza potwierdzenia generacji, rynku lub typu. Szczegóły własne pozostają w W1 i projekcji garażu W2. Montaż tworzy wyłącznie dotychczasowa operacja wymiany. Dla tire i battery brak list rodzin. Dodanie ich wymaga danych. Mapa wymaga odbioru PM-00.

## 3. Dowody i niewiadome

W catalogue/research.json dokument ma własny klucz D, URL, rewizję, język, kontrolę i zatwierdzenie. Brak danych to null. Oryginał pod recordId w issue-worklist określa także właściwą sekcję, zakres i ograniczenia. Rewizja wpisu reguły jest lokalna. Tekst historyczny nie upoważnia do aktywacji. Są osobne dziedziny interwałów, procedur, narzędzi, materiałów, części i momentów. Brak zatwierdzonych wpisów we wszystkich sześciu. Publikacja wymaga niezależnego sprawdzenia każdej dziedziny, jednoznacznego wariantu i czynności, zgodności D2, rewizji, strony lub sekcji, HTTPS, języka, daty kontroli, decyzji uprawnionej osoby i przekładów instrukcji PL/EN/DE/FR/IT/ES/CS. Nie importować zaufania z kopii. Wydanie nie włącza żadnej instrukcji producenta. APPROVED_EVIDENCE pozostaje puste. Istniejące dopasowanie tokenu starszych zapisów może wskazać kandydata. Nie stanowi zgody na przyszłą publikację. Dane własne mają pierwszeństwo. Brak pomiaru lub kotwicy pozostaje niewiadomą w evaluate.

## 4. Wydanie i decyzja

Schema 1, release 1 z SHA-256 serializacji danych, osobne revision modeli, wariantów i reguł. Wersja dokumentu nieznana. Zmiana źródeł, wycofanie dowodu lub modyfikacja szablonów wymaga publikacji nowej rewizji i znacznika razem z modułami. Dla przyszłego wydania należy zwiększyć release w kompilatorze, wersję zmienianych rekordów oraz B-heuristics przy zmianie algorytmu. Publikowanie online pozostaje poza zakresem. Sprawdzenie świeżego znacznika w tej samej domenie zakłada poprawny serwer statyczny bez wymuszania starej kopii. Brak odczytu blokuje decyzję. Skrót zapewnia kontrolę spójności, bez dowodu autorstwa.

12 wpisów E obejmuje tylko pełny serwis widelca i dokładnie wskazane lata dla FOX i RockShox. Używają dotychczasowych szacunków 125/200 h. Formularz pokazuje kod oszacowania przy zgodności z szablonem. Inne kombinacje zachowują dotychczasowe szablony B. To nie jest masowy import zaleceń. Konflikt jawnego kodu wyklucza dopasowanie. Wycofanie szacunku usuwa powiązanie z jego ID, nie wyłącza niezależnego szablonu B. Zmiana wydania nie aktualizuje zapisanych wartości.

Warunki zewnętrzne przechodzą przez conditions i units-calendar. h w dziesiątych, km w milionowych, d cywilne, m jawnie jako month od kotwicy. 1–4 unikalne jednostki i ID, IANA, ANY lub ALL. Reguły wydania są wyłącznie godzinowe. Nie udostępniamy przez planV1 dowolnego wielowarunkowego planu nieprzedstawialnego w W1. Dla add i replace zachowane pierwszeństwo i brak spłaszczenia. Silnik evaluate, progi, cykle i prognozy liczników bez zmian.

Pole catalogue operacji planV1 przechowuje wersję wiązania, skrót wydania, rewizję heurystyk, profil, epokę, ID czynności wraz z zakresem, model, wariant lub null, ID i rewizję oszacowania, klasę i wartości. Pozostałe pola operacji przechowują rower, rewizje, komponent, montaż i stan poprzedni. Własne nadpisanie wyklucza ofertę. Po zapisaniu modelu trzeba ponownie otworzyć formularz, porównać aktywną wartość z propozycją i osobno potwierdzić. Przed zapisem kontrola profilu, epoki, rewizji garażu, stanu W1, świeżego wydania i warunków pod Web Lock. Idempotencja po ID. Replay historyczny nie odczytuje katalogu. Zgoda nie tworzy zdarzenia. W razie przerwania działa dziennik i verify, bez deklaracji wspólnej transakcji localStorage oraz IndexedDB. Niejednoznaczność pozostawia blokadę i kopie. Brak migracji masowej. ADR-001, ADR-002, blokada wysyłki, autoApply=false i reconcilePlansV1 zachowane.
