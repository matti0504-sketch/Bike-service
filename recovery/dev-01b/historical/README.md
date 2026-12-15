# Uzupełnienie odzyskania DEV-01B: 136.1, 137.0, 138.0

Z Library odzyskano trzy oryginalne paczki historyczne. Są to migawki testowe, a nie odzyskane obiekty Git; identyfikatory historycznych commitów pochodzą z raportów i pozostają nieosiągalne w GitHub. Pliki nie są przeznaczone do wdrożenia. Root aplikacji nie jest modyfikowany.

- 136.1: potwierdzony materiał Firestore/W1 — oryginalny `firestore.rules`, dokumentacja oraz HTML kopii testowej.
- 137.0: oryginalne źródła harmonogramu `push-scheduler/worker.mjs`, `schema.sql`, przykład Wrangler, generowanie kluczy (nie uruchamiane), klient PWA i raporty. Nie zawierają późniejszych zmian diagnostycznych zgłoszonych przez użytkownika. Nie uruchamiać ich w Cloudflare.
- 138.0: finalna paczka Hybrid Premium na Android, 12 publicznych plików. 11/12 jest identycznych z etapem B; tylko HTML się różni, dodatkowo B zawiera 6 modułów silnika. To ważny punkt odniesienia do zmian silnika, nie dowód na odtworzenie commita 417b3d9.

**Ochrona konfiguracji:** w trzech historycznych kopiach `public/index.html` na publicznej gałęzi zastąpiono wyłącznie zawartość `script#bikeServiceFirebaseConfig` przez `{}`; resztę pozostawiono dokładnie zgodną z oryginałami. To jawnie odłączone kopie do analizy lokalnej, nie oryginalne HTML bajt w bajt. Wersje oryginalne i konfiguracja `firebase.json` pozostały w prywatnym pakiecie ZIP użytkownika. Nie publikowano konfiguracji wdrożeniowej, kluczy klienta Firebase ani danych użytkowników; niczego nie wdrażano. Oryginalne manifesty SHA256 (`ORIGINAL-SHA256SUMS`) dokumentują archiwa źródłowe, a nie pliki kopii gościa. Metryki różnic i Git blob SHA przed/po są w `../evidence/historical-html-provenance.json`.
