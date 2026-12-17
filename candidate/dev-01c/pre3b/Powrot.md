# PRE-08 • procedury awaryjne • tylko projekt okna

W każdym wariancie najpierw użyć odcięcia z Wdrozenie.md. Zabezpieczyć prywatnie chronologię, wersje, granice ACK, epoki, aktywne lease, wyniki dostaw i świeży stan po awarii. Nie ujawniać poświadczeń. Do wznowienia potrzebny podpis operatora i niezależna weryfikacja. Nie używać przywracania aplikacji do zmiany serwera.

## A. Przed migracją

Sprawdzić DDL, 6 kolumn, 4 indeksy i brak operacji przejęcia. Przy zgodnym stanie nie przywracać bazy. Wstrzymać okno, wrócić tylko do potwierdzonej wersji sprzed przerwy i oryginalnego routingu po zgodzie na wznowienie. Wersja 2207febe-1d80-44d7-8c37-98d0cbdd324a jest punktem odniesienia, nie wersja f87a3ae7-8a29-4bc4-ba96-7f0daafa507c. Eksport 6399 B działa w workerd na syntetycznej D1. Nie zawiera konfiguracji routingu, kluczy ani kompletnej konfiguracji wykonawczej. Odtworzenie z niego wymaga zgodności źródła, wiązań, Origin, VAPID_SUBJECT, istniejących sekretów, triggerów, flag i izolowanej próby. Bez tych warunków pozostać w STOP. Zachować subskrypcje, nie wymuszać ponownego parowania.

## B. Po migracji przed przejęciem

Pod odcięciem udowodnić brak jakiegokolwiek wcześniejszego przejęcia i nowszych potwierdzeń, porównać granicę UTC oraz prywatną kopię. Brak dowodu kieruje do C. Przy 11 poprawnych kolumnach preferować naprawę do przodu zgodnym R09. Przy 6 po rollbacku batch sprawdzić pełną zgodność z A. Stan częściowy oznacza STOP. Nie usuwać kolumn ręcznie. Przy konieczności przywrócenia rozliczyć wszystkie późniejsze operacje W1, przećwiczyć prywatne odtworzenie i uzyskać osobną zgodę na konkretny punkt. Użyć administracyjnego Time Travel wyłącznie po potwierdzeniu bazy, granicy i aktualnego bookmarku. Zachować punkt odwrócenia i sprawdzić wszystkie kolumny oraz indeksy ponownie. Nie uruchamiać R09 na 6 kolumnach. Lokalna próba takiej pary została odrzucona.

## C. Po pierwszym przejęciu lub przy niepewności

Zakaz przywrócenia niechronionego API, nawet jeśli zgodny jest fizyczny schemat. Oryginał w lokalnej próbie nadpisał null, pozostawiając niezmienione revision i op_hash. To może pozornie potwierdzić anulowanie. Kontrolować też due, next_try, lease i dowód wyłączności pisarza. Nie dopuszczać ruchu mieszanego. Utrzymać STOP do dostępności zgodnej wersji z CAS. Nie odtwarzać automatycznie sześciokolumnowej kopii. Bookmark może cofnąć potwierdzone zmiany, wygaśnięcia i anulowania. Odtwarzać najpierw w izolacji. Rozliczyć z niezależnym stanem wszystkie późniejsze operacje, w tym odwołane harmonogramy, rotacje i potwierdzenia Cron, odrzucić stare kolejki. D1 nie jest pełnym dziennikiem. Bez dowodu aktualnego maksimum dla każdego urządzenia utrzymać STOP. Zgodny serwer musi przejść próbę spóźnionego zapisu, ABA i starej epoki. Nie dopuszczać automatycznej eksmisji przy limicie 50.

## D. Rollback aplikacji

Tylko zatwierdzony 138.0-RB1 w granicach ADR-002/003. Potwierdzić kopie W1/W2 i kontroler. Zamrozić nowe intencje, pod kontrolą dopuścić wyłącznie autoryzowane anulowanie, przy wstrzymanych dostawach. Wymagać null, właściwego ACK i bieżącego state. Utrata odpowiedzi oznacza ponowienie identycznej intencji bez nowej numeracji. Brak pewności zatrzymuje przejście. Po potwierdzeniu RB1 pracuje lokalnie. Zakaz zapisów legacy do przejętego harmonogramu. Zachować powiązanie, token i subskrypcję. Sprawdzić historię, odczyty, koszty, projekcję i kotwice. Powrót przez return.html, weryfikacja aktywnego kontrolera i M08. Przy hold pozostaje praca lokalna. Nie wyłączać hold w celu przeprowadzenia próby. Odzyskanie harmonogramu dopiero przy wiarygodnym kontekście bez blokady, autoryzacji rotacji z CAS i zgodności nowej projekcji, ACK oraz state. Stara epoka odrzucona. P08 nie pozwala obiecać odwołania już nadanego sygnału.
