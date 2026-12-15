---
id: csv-izvoz-posmatranih-rezultata-za-launch-risk-radar
title: CSV izvoz posmatranih rezultata za Launch Risk Radar
status: locked
version: 1
locked_at: 2026-12-15
locked_at_time: 2026-12-15T04:52:31+01:00
branch: spec/csv-izvoz-posmatranih-rezultata-za-launch-risk-radar
locked_hash: 81b3dce7f4dbe61a
---

# CSV izvoz posmatranih rezultata za Launch Risk Radar

## Goal
Korisnici postojećeg Launch Risk Radar dashboarda treba da mogu da preuzmu posmatrane rezultate kao CSV. Novi endpoint `GET /api/export.csv` vraća jedan red po posmatranom tokenu iz postojećeg `observedOutcomeReport` (`src/outcomes.js`), iza iste HTTP Basic Auth zaštite kao dashboard.

## Non-goals
- Ne menja postojeće ponašanje ni postojeće testove, osim dodavanja polja `firstSeen` (REQ-009) i polja `firstSeen` i `firstAlert` u izveštaju (REQ-003).
- Ne dodaje nove zavisnosti.
- Ne menja računanje ishoda, filter prvog MC (5.000–30.000) ni redosled u `observedOutcomeReport`.
- Ne rekonstruiše vreme prvog posmatranja za ranije sačuvane zapise.
- Ne dodaje elemente u dashboard (npr. dugme za preuzimanje), filtriranje niti druge formate izvoza.

## Requirements
- REQ-001: Sistem mora da izloži endpoint `GET /api/export.csv` koji vraća posmatrane rezultate u CSV formatu.
  - Autorizovan `GET /api/export.csv` vraća status 200 i `Content-Type` tipa `text/csv`.
  - Telo odgovora može da se parsira standardnim CSV parserom.
  - Odgovor sadrži `Content-Disposition: attachment; filename="launch-risk-radar-outcomes.csv"` i `Cache-Control: no-store`.
  - Kada nema posmatranih tokena, odgovor je 200 i sadrži samo zaglavlje.
- REQ-002: Endpoint mora biti zaštićen istom HTTP Basic Auth zaštitom kao dashboard.
  - Zahtev bez kredencijala ili sa pogrešnim kredencijalima dobija isti odgovor o odbijanju kao dashboard i ne sadrži podatke iz izvoza.
  - Kredencijali koji važe za dashboard važe i za ovaj endpoint, bez nove konfiguracije.
- REQ-003: Izvoz mora da sadrži tačno jedan red podataka po stavci (par token/pool) iz `observedOutcomeReport`, istim redosledom.
  - Za izveštaj sa N posmatranih tokena, CSV sadrži N redova podataka, ne računajući zaglavlje.
  - Vrednosti u redovima odgovaraju vrednostima iz `observedOutcomeReport` za istu stavku.
  - `observedOutcomeReport` dodatno vraća `firstSeen` i `firstAlert`; njegova postojeća polja ostaju nepromenjena.
- REQ-004: Svaki red mora da sadrži sledeća polja, ovim redosledom: chain, mint, pool, vreme prvog posmatranja, prvi MC, MC pri prvom alertu, najveći posmatrani MC, višestruki rast i klasa ishoda.
  - Za token sa poznatim test podacima, svih devet polja ima očekivane vrednosti na očekivanim pozicijama.
  - Prvi red je zaglavlje `chain,mint,pool,first_seen,first_mc,first_alert_mc,peak_mc,multiple,outcome`.
  - Svaki red ima tačno devet polja; vrednost koja nedostaje je prazno polje.
  - `first_seen` je u formatu ISO 8601 u UTC; MC i višestruki rast (najveći MC / prvi MC) su u punoj preciznosti.
- REQ-005: Vrednosti moraju biti ispravno escape-ovane za CSV.
  - Polje koje sadrži zarez, navodnik ili novi red obavijeno je dvostrukim navodnicima.
  - Svaki navodnik unutar polja je udvostručen.
  - Parsiranjem se dobija originalna vrednost, bez dodatnih kolona ili redova, osim prefiksa iz sledeće stavke.
  - Tekstualna vrednost koja počinje sa `=`, `+`, `-` ili `@` dobija prefiks `'`, da je tabelarni programi ne protumače kao formulu.
- REQ-006: Funkcionalnost mora biti pokrivena testovima u postojećem stilu (`node --test`).
  - Testovi pokrivaju autorizovan i neautorizovan pristup, sadržaj redova i escape-ovanje zareza, navodnika i novih redova.
  - Novi testovi i svi postojeći, neizmenjeni testovi prolaze.
- REQ-007: Implementacija ne sme da uvede nove zavisnosti.
  - Liste zavisnosti u `package.json` ostaju nepromenjene.
- REQ-008: README mora da sadrži kratku sekciju o CSV izvozu.
  - Sekcija navodi putanju endpointa, potrebu za Basic Auth kredencijalima i izvezena polja.
- REQ-009: Skener mora da sačuva vreme prvog posmatranja svakog novog para token/pool u polju `firstSeen`.
  - Pri prvom posmatranju `firstSeen` dobija vreme tog posmatranja; kasnija skeniranja ga ne menjaju.
  - Ranije sačuvan zapis bez `firstSeen` ostaje bez njega i posle novih skeniranja, a `first_seen` u izvozu je prazan.
