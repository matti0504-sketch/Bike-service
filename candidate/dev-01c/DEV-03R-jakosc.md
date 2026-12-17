# DEV-03R • jakość katalogu

Zakres danych pozostał bez zmian względem 5a68ebf. Użyto porównania Git słowników, wydania, rejestru ID, reguł i konfliktów oraz testu A1 sprawdzającego pochodzenie. Nie uruchamiano ponownie konsolidacji. [Metoda i liczby według kategorii](DEV-03-raport-jakosci-katalogu.md) i catalogue/quality.json pozostają właściwe dla tej rewizji.

| Jednostka | Wynik |
|---|---:|
| Marki / pozycje rodzin / warianty z kodem | 34 / 218 / 3 |
| Aliasy / historyczne identyfikatory kontroli | 4 / 755 |
| Wpisy reguł (szacunki + badawcze) | 23 (12 + 11) |
| Dokumenty według unikalnych adresów | 12 |
| Zweryfikowane technicznie / zatwierdzone | 0 / 0 |
| Nowe rekordy / nowe scalenia | 0 / 0 |
| Materiały oczekujące / sprawy otwarte | 11 / 21 |

[Wykaz 32 pozycji](DEV-03R-materialy.csv) podaje zakres, przyczynę i wymagane dowody. Brak nowych plików właściciela w załącznikach, Library i katalogach współdzielonych. Nie powtarzano zapytań do niedostępnych źródeł. Opiekun danych powinien dostarczyć oryginały z manifestami. Master v1.5 pozostaje research_only. W Quality A 10 spraw dotyczy sprzecznego zakresu, 7 proponowanego rozszerzenia, 3 niejednoznacznych czynności i 1 niezgodnego źródła. Wszystkie mają activationAllowed=false. Bez nowych wpisów dla opon i akumulatorów. Warianty testowe istnieją wyłącznie w testach.

## Zasady dopasowania zastępujące opis DEV-03

Wynik resolve rozróżnia unknown, candidate, ambiguous, conflict i exact. Tylko exact dostarcza wiersz dla identify. Prefiks może pomóc w formularzu. Nie uprawnia do nadania ID. Rozpoznawane są dokładna etykieta, etykieta z kodem zgodnym z jawnym modelCode oraz dokładny zapis kwalifikowany rokiem z katalogu i osobnym polem year. Kod z nazwy opcji można wykorzystać po świadomym wyborze. Przy kilku wariantach można wpisać dokładny kod w szczegółach przy modelu. Sama nazwa ani pierwszy rekord nie wybiera wariantu. Konflikt zachowuje wcześniejsze zapisy i nie potwierdza przypisania. Bez automatycznej migracji.

Rocznik wpisany osobno w polu szczegółów jako cztery cyfry służy wyłącznie do dopasowania istniejącego zakresu. Brak osobnego roku w dawnym wpisie nawet z tekstem „FOX 36 2024” pozostawia zwykłą heurystykę B bez ID oszacowania E. Dane producenta i uprawnienia do stosowania reguły wymagają osobnego dowodu.
