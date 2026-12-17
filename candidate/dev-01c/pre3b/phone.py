"""Generate a crosswalk from the original immutable matrices."""
import csv
from pathlib import Path
src=Path('DEV-04E-plan-E3-E5.md').read_text()
android=[line[1:-1].split('|') for line in src.splitlines() if line.startswith('|')][2:]
assert len(android)==16 and all(len(r)==6 for r in android)
with open('DEV-04-macierz.csv') as f:cases=list(csv.DictReader(f))
extra=[
('6,10,7','Na pierwszym planie dodaj jazdę, dwie korekty i serwis. Korekty nie tworzą nowego cyklu. Sprawdź zmianę terminu po serwisie i brak duplikatu.'),
('2','Osobny przebieg z ukrytą kartą i inną aplikacją na wierzchu. Potwierdź tło i pojedynczy alert właściwego progu.'),
('2','Rozdziel zamknięcie karty, usunięcie Chrome z ostatnich aplikacji i pełne zamknięcie przeglądarki. Zanotuj stan procesu. Wymuszone zatrzymanie Androida to oddzielne ograniczenie.'),
('3','Udokumentuj wygaszenie, tryb oszczędzania i odblokowanie bez otwierania aplikacji.'),
('10','Odrębnie zrestartuj telefon oraz SW przed i po wyświetleniu. Śledź ID zdarzenia i P08. Drugi alert zgłoś, nie uznawaj tagu za dowód pojedynczego wyświetlenia.'),
('9,8','Przerwij połączenie przed ACK, przywróć po zmianie terminu i ponów. Odrzuć przestarzałą propozycję do czasu potwierdzenia świeżości.'),
('4,6','Sprawdź też niepełny ALL bez pomiaru, ostatni dzień miesiąca i luty przestępny. Zapisz lokalną północ i UTC.'),
('5,8','Przekrocz wyłącznie próg h po jeździe. Powtórz po świadomej zmianie planu. Bez prognozy w czasie.'),
('5','Przekrocz wyłącznie km i porównaj Garaż, Harmonogram i uzasadnienie progu.'),
('6,8','Dwa terminy kalendarzowe +60/+120 s, ANY pierwszy, ALL drugi, anulowanie do null. Sprawdź w migawce, nie oczekuj precyzji sekundowej Cron.'),
('7,12','Dwa rowery z tą samą czynnością, dwa odrębne cele.'),
('12','Kliknij w otwartej i ponownie uruchomionej aplikacji. Sprawdź bilet i zachowanie innych danych.'),
('8,5','Odrzuć propozycję, następnie zatwierdź osobno. Sprawdź brak odczytu i alertu po anulowaniu, brak resetu kotwicy, aktualny próg po zgodzie.'),
('11','Sprawdź starą epokę, konto i gościa, odmowę biletu i brak ujawnienia danych.'),
('1,16','Na odrębnej zgodnej subskrypcji próbnej sprawdź odmowę, cofnięcie zgody i reload. Stan lokalny ma się wyłączyć. Nie unieważniaj zachowanej subskrypcji.'),
('1,8,16','Tylko na zatwierdzonym wygasłym odbiorcy zbadaj 404 i 410 oraz zmianę terminu w locie. Stary kontrakt usuwa zgodny wpis, po przejęciu pozostaje chroniona granica. Nie kasuj aktywnego urządzenia.'),
('9,16','Dla kontrolowanego 503 i timeout sprawdź brak retry przed 15 min i późniejsze 201 z wyczyszczeniem terminu. Bez autoryzacji lub rzeczywistej obserwacji pozostaw BLOCKED.'),
('8,13,15','Osobno zmień wersję SW w trakcie odczytu znacznika. Odmowa przy niepewnym kontrolerze, ponowna propozycja dopiero po network-only.'),
('13,14,15','Dwa cykle z restartem i potwierdzonym kontrolerem. RB1 tylko w zakresie ADR-002 na zgodnym loopback. Na urządzeniu bez takiego środowiska pozostaw BLOCKED. Bez historycznego workera.'),
('11,15,16','Odtwórz syntetyczną kopię ADR-001, ponów i zmień generację. Brak starego celu, brak wysyłki, zachowany hold. Nigdy nie usuwaj blokady na potrzeby próby.')]
assert [x['ID'] for x in cases]==[f'{i:02}' for i in range(1,21)]
refs={int(i) for ids,_ in extra for i in ids.split(',')}
assert refs==set(range(1,17))
with open('pre3b/Android.csv','w') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['ID','Scenariusz','Warunek źródłowy','Pierwotna obserwacja lokalna (nie wynik telefonu)','Próby A','Wymagany dodatkowy przebieg','Wynik fizyczny'])
 for row,(ids,note) in zip(cases,extra):
  w.writerow([row['ID'],row['Scenariusz'],row['Procedura'],row['Wynik'],ids,note,'NOT RUN'])
intro="""# Jedna instrukcja dla właściciela • wszystkie próby NOT RUN

Dziś obowiązuje STOP. Zestaw do przyszłego okna po osobnej autoryzacji. Nie przesyłaj bazy, endpointów urządzeń, kluczy ani treści poświadczeń. Do ustalenia izolacji przekaż wyłącznie wynik porównania identyfikatorów i skrótów. Bez zmian w panelach potwierdź przypisanie obu domen, projekt i alias Vercel, wdrożony artefakt, wersje SDK i kontrolera, źródło publicznej konfiguracji PUSH, faktyczny Origin i odbiorcę /schedule. Porównaj lokalnie skróty SHA-256 zdekodowanego 65-bajtowego publicznego klucza z konfiguracji, dotychczasowego zatwierdzonego publicznego VAPID i subscription.options.applicationServerKey. Bez odczytu klucza prywatnego. Brak publicznego wzorca lub nierówność oznacza STOP. Potwierdź, że wyłącznie wyznaczone syntetyczne profile i urządzenie korzystają z planisty. Nie kopiuj danych innych urządzeń.

Po spełnieniu bramek z procedury wykonuj każdą próbę A ze wszystkimi przypisanymi poniżej rozszerzeniami 01–20. To obowiązkowe podpróby, a nie równoważność samych tytułów. Użyj Android Chrome i syntetycznych danych. Zapisz oznaczenie próby, wersję systemu, Chrome, tryb PWA, build, kontroler, godzinę UTC i Europe/Warsaw, stan zasilania oraz sieci. Dla każdej próby osobno odnotuj plan i ACK, odczyt state, claim Cron, odpowiedź dostawcy, faktyczne wyświetlenie w systemie, ID zdarzenia i wynik kliknięcia. Dowód urządzenia to zanonimizowane zdjęcie lub nagranie z godziną. HTTP 201 nie oznacza wyświetlenia. Dla oczekiwanego braku alertu zanotuj początek i koniec obserwacji, co najmniej dwa okna Cron i rozliczenie poprzednich prób oraz TTL. Niedostępny przypadek oznacz BLOCKED, nieudany FAIL. P08 nie gwarantuje pojedynczego alertu.

STOP oznacza przerwanie przez właściciela, odcięcie przez operatora i rozliczenie operacji w locie. „Anuluj” wymaga wersjonowanego null, ACK oraz zgodnego state. Sprzątaj tylko dane próbne, pozostaw subskrypcję i dotychczasową konfigurację. Nie używaj prawdziwej kopii D1 jako danych testowych.

|A|Warunek|Czynność|Oczekiwanie|Dowód|STOP|Sprzątanie|
|---|---|---|---|---|---|---|
"""
Path('pre3b/Telefon.md').write_text(intro+''.join(f'|A{i:02}|'+ '|'.join(row)+'|\n' for i,row in enumerate(android,1))+'\n## Rozszerzenia 20 kryteriów źródłowych\n\n'+''.join(f"**{row['ID']} {row['Scenariusz']}** (A {ids}). {note}\n\n" for row,(ids,note) in zip(cases,extra)).rstrip()+'\n')
print('20 unique source IDs, 16/16 Android groups referenced, 20 NOT RUN')
