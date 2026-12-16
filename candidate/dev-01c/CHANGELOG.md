# C-R.4

Ograniczenie wyprzedzenia, odrzucanie starszych rewizji i nieznanego schematu w workerze kandydata, odrzucanie pól zaufania i opis pochodzenia 138.0. [Wpływ, dowody i błędy](CR4.md).

# Historia zmian kandydata

## DEV-01C • C-R.3B

- Dodano przenośne W2 z UUID, osobnym potwierdzeniem i SHA-256 bajtów.
- Dodano import do pustego profilu, podsumowanie, kontrolę sesji i stanu
  docelowego, wycofanie przerwanego importu oraz blokadę wysyłania W1.
- Zachowano lokalny rejestr W2 i import 138.0. Dodano komunikaty w siedmiu
  językach i osobny zestaw T01–T22. W macierzy 87 odświeżono dowód M06.
- Wcześniejsze etapy opisano w CR1.md, CR2.md oraz CR3.md.
