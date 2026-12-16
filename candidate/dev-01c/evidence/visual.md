# Oględziny w Chromium

Osiem PNG w ../screens pochodzi z bieżących prób. Powtarzalne obrazy o identycznych bajtach nie generują różnicy Git.

- garage, schedule i history przy 390 px. Widoczne logo, duży obraz, statusy, pasek postępu, nawigacja, przycisk jazdy i wpisy kosztów. Na zrzucie harmonogramu widać chwilowy komunikat po usunięciu przejazdu. Stany ekranów z różnych chwil nie służą do porównania liczników.
- done i instruction przy 390 px. Widoczny zapis, pola i potwierdzenie. Układ obu formularzy sprawdzono w 98 kombinacjach.
- costs, ride i settings przy 375 px w EN. Długa nazwa zawija się w tytule jazdy, selektor pokazuje skrót. Widoczny zapis nad nawigacją. Oddzielny panel ustawień ma dostępną kontrolkę zamknięcia.

R01 łączy 294 pomiary widoków z W1/B, 98 pomiarów formularzy W2 oraz kontrole ADR. Szerokości 320, 340, 360, 375, 390, 412, 430 px. Test wpisania dystansu sprawdza utrzymanie fokusu. Fizyczna klawiatura ekranowa, instalacja, ekran startowy po aktualizacji i rzeczywiste powiadomienia Android pozostają niepotwierdzone. Ikony i logo ujęto w sumach buildu.
W C-R.4A ponowiono kontrolę ośmiu widoków. Zachowano układ garażu, nawigację, formularze i widoczność przycisków zapisu w badanych widokach.

C-R.4B • ponowne oględziny ośmiu bieżących zrzutów. Widoczny pasek postępu w harmonogramie, karty historii, zdjęcie garażu i zapis w obu modalach. Na ekranie jazdy długa nazwa zawija się w nagłówku, w selektorze pozostaje skrócona. Stan języka angielskiego przy polskich preferencjach regionalnych jest celowy. W Git zmieniły się bajty schedule.png.
