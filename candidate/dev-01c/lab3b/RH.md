# RH • projekt do decyzji PM-00

Bez wdrożenia i bez przyjęcia nowego ADR. ADR-001–004 pozostają nadrzędne.

## Założenia i granica gwarancji

Dowód posiadania poświadczenia urządzenia uwierzytelnia wywołanie. Nie dowodzi tożsamości profilu ani tego, co zapisano w IndexedDB. UID wymaga niezależnie zweryfikowanego uwierzytelnienia. Gość wymaga uprzednio zatwierdzonego przypisania urządzenia do konkretnej lokalnej przestrzeni. Przy braku wiarygodnego przypisania odmowa. Zmiana flagi hold na false, numer podany przez klienta, Origin, checksum importu i deklaracja strony nie wystarczają. Nie przyjmujemy atestacji przeglądarki.

**Offline** serwer może nadal wykonywać stary plan do chwili otrzymania blokady lub wygaśnięcia uprawnienia. Odłączenie nie odwoła wcześniej zaakceptowanego PUSH. Krótki czas ważności ogranicza okno dopuszczania nowych dostaw, kosztem przypomnień kalendarzowych przy dłuższej nieobecności. Nie ogranicza czasu wyświetlenia już wysłanych wiadomości. Jeżeli PM-00 wymaga braku nowych dopuszczeń od początku lokalnej zmiany, konieczne jest potwierdzone odcięcie i opróżnienie przed rozpoczęciem właściwego importu. Offline można wtedy tylko zabezpieczyć kopię i przygotować odseparowany podgląd. Samo działanie offline bez takiego warunku nie daje gwarancji. Inna karta nadal połączona może nie wiedzieć o lokalnym odzysku. Automatyczne odnawianie przez taką kartę niweczy granicę czasową.

## Warianty

|Wariant|Bezpieczeństwo i zaległe operacje|Dostępność, offline i RB1|
|---|---|---|
|A • operator|Trwała blokada. Zwolnienie na serwerze po niezależnej kontroli, jednorazowe i związane z bieżącą wersją. Wymaga ochrony roli przed błędem lub przejęciem.|Najwolniejszy powrót. Bez operatora tylko praca lokalna. RB1 nie zwalnia blokady. Samo ręczne zwolnienie nie rozwiązuje niewykrytego importu offline.|
|B • protokół|Serwer wydaje ograniczone czasowo prawo konkretnej parze po uwierzytelnionym przejściu. Odrzuca spóźnione operacje. Poprawne poświadczenie nie wyklucza błędnego stanu lokalnego.|Szybszy powrót przy znanej ciągłości. Wygaśnięcie zatrzymuje dostawy offline. Powrót z RB1 wymaga nowego dopuszczenia. Nie używać dla niejednoznacznych importów.|
|C • hybryda|Jak B tylko dla udowodnionej ciągłości. A po odzyskiwaniu, zmianie właściciela, luce lub konflikcie. Przy braku niezależnego dowodu także operator nie zwalnia.|Koszt dwóch ścieżek i obsługi wyjątków. Lokalny RB1 i praca offline możliwe bez prawa publikacji.|

Rekomendacja projektowa C, początkowo z ręcznym zwolnieniem każdego recovery. PM-00 musi zdecydować o zakresie operacji offline, maksymalnym dopuszczalnym oknie nieaktualności, zasadach odnawiania, roli operatora i wymaganym dowodzie dla gości. Brak decyzji oznacza brak uprawnienia.

## Proponowany protokół

1. Osobny trwały stan uprawnień powiązać z urządzeniem, tożsamością profilu, odciskiem subskrypcji, epoką, generacją danych, monotonicznym numerem przejścia, ostatnią rewizją, skrótem operacji oraz czasem wygaśnięcia serwera. Stany UNKNOWN, HELD, REVIEW, ACTIVE. Tylko ACTIVE z kompletem zgodnych danych i ważną zgodą może dopuścić próbę. STOP i blokady ADR-004 mają pierwszeństwo. Zagubiony wpis nie odtwarza uprawnień.
2. Przed importem, odzyskiem, zmianą profilu lub przejściem do RB1 utrwalić lokalną blokadę, odciąć kolejki, powiadomić SW i karty. Nie ufać ich potwierdzeniom jako jedynemu mechanizmowi. Serwer po uwierzytelnieniu ustawia HELD, zwiększa numer przejścia, unieważnia poprzednią zgodę i zamyka prawo do zapisu i claimów. Ścieżka blokady musi pozostać możliwa po wygaśnięciu zgody na dostawę. Przy globalnym STOP brak wyjątków od odcięcia. Nie odblokowuj lokalnie.
3. Dla harmonogramu stosować ADR-003, trwałe wersjonowane null, ACK oraz zgodny state. Dopuszczalna wyłącznie operacja wygaszenia w kontrolowanej ścieżce, bez zastępowania subskrypcji. Rozliczyć próby w toku. Wymagaj dostatecznej transakcyjności blokady i anulowania lub utrzymuj HELD przez całe rozliczenie. Brak ACK wymaga ponownego odczytu. Nigdy nie kasować epoki ani obniżać rewizji.
4. Numery przydziela i sprawdza serwer. CAS na całej krotce, osobny klucz idempotencji i skrót treści. Ta sama operacja z tym samym skrótem może zwrócić dotychczasowy wynik bez skutku ubocznego. Inny skrót, stare okno, epoka, generacja, klient W1 lub stara karta nie zmieniają stanu. Dawny ACK nie otwiera okna. Jedna sekcja krytyczna po stronie serwera przy współbieżności, lokalny mutex tylko pomocniczo.
5. Przy restarcie wymagana ponowna kontrola stanu serwera. W razie przerwania importu przywrócić dziennik ADR-001, zachować obie kopie i hold. Nie zakładać atomowości między magazynami. Wymagać rozliczenia M08, profilu, generacji i aktualnej projekcji. Odtworzone dane nie zyskują prawa do synchronizacji Firebase ani transportu bocznego. Zwolnienie planisty nie może automatycznie zwolnić blokady chmurowej.
6. Przejście HELD → REVIEW wymaga jawnego żądania i kontroli poprzedniego stanu. REVIEW → ACTIVE tylko po odrębnej autoryzacji związanej z potwierdzonym stanem i jednorazowym wyzwaniem serwera. Wymagana nowa generacja uprawnienia i kontrolowana rotacja epoki według ADR-003, aktualna projekcja, ACK i odczyt zgodnego state. Częściowe przejście pozostawia odmowę. Brak automatycznego odnowienia przez starszą kartę. RB1 pracuje lokalnie, nie zmienia chronionego kontraktu. Zachować subskrypcję i nie odtwarzać starego celu.
7. Kontrola także dla ręcznego wywołania, Cron i retry, przy wyborze, zajęciu i bezpośrednio przed transportem. Weryfikuj świeżość czasu serwera i nadal posiadany claim. Zapis wyniku tylko do tej samej próby. Nierozliczona próba oznacza STOP dla ponownego dopuszczenia. P08 nadal obowiązuje. Logi bez identyfikatorów urządzeń, danych lub poświadczeń.
