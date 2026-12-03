# Testare prototip

## 1. Context și mediu de testare

Testarea a acoperit prototipul complet (frontend React + backend Express + bază de date MySQL), rulat local cu `VITE_USE_MOCK=false`:

- **API REST (`http://localhost:5000/api`):** suită automată de 29 de teste de integrare în [server/tests/api.test.js](../server/tests/api.test.js) (cu `node:test`, rulată prin `npm test`), acoperind Health, Auth, Categorii, Tranzacții, Bugete, Dashboard, Statistici, Export CSV și cazuri de eroare `400`/`401`/`403`/`404`/`409`.
- **UI end-to-end (`http://localhost:5173`):** parcurgerea completă în browser a fluxurilor UC1–UC4, validări în formulare, persistență după refresh (`F5`) și verificarea paginilor în mod previzualizare.
- **Mediu:** Windows, Node.js `v24.11.0`, MySQL `8.0.44`, Chromium (browser integrat).

### Rulare teste automate API

```bash
npm test
```

Suita reinițializează baza cu `schema.sql` + `seed.js` înainte și după rulare, pornește aplicația Express pe un port liber și verifică toate cele 6 module (29 teste, ~3 secunde).

## 2. Date de probă (`server/src/db/seed.js`)

Baza a fost inițializată curat cu `npm run db:init --prefix server`:

- **Conturi demo (ambele verificate):**
  - `demo@smartbudget.ro` / `parola123` (rol `user`)
  - `admin@smartbudget.ro` / `admin1234` (rol `admin`)
- **Categorii:** 11 predefinite (`user_id = NULL`: 9 de tip `expense`, 2 de tip `income`) + 1 categorie custom per cont (`Cursuri`, `expense`).
- **Tranzacții:** 32 per cont (13 în luna precedentă, 19 în luna curentă), incluzând tranzacții cu 2 categorii (ex. `Cinema + pizza`, `Internet`, `Factură curent + gaz`) și 2 plăți recurente (`Internet`, `Abonament autobuz`).
  - Pe contul demo: sold total `4.280 lei`, luna curentă venituri `3.500 lei`, cheltuieli `2.360 lei`.
- **Bugete inițiale (pe luna curentă):**
  - `Mâncare`: `1.120 / 1.000 lei` (`112%`, stare `exceeded`)
  - `Transport`: `340 / 400 lei` (`85%`, stare `warning`)
  - `Facturi`: `420 / 600 lei` (`70%`, stare `ok`)
  - `Distracție`: `180 / 500 lei` (`36%`, stare `ok`)

## 3. Scenarii de testare și rezultate

| ID | Modul / UC | Scenariu și date de intrare | Rezultat așteptat | Rezultat obținut | Stare |
|---|---|---|---|---|---|
| T1 | Auth / UC1 | `POST /api/auth/register` cu `test.uc1.v2@smartbudget.ro` + parolă validă | `201`, cod de 6 cifre generat în consolă | `201`, mesaj confirmare și cod `134229` afișat în consola serverului | PASS |
| T2 | Auth / UC1 | `POST /api/auth/login` pe contul nou înainte de verificare | `403` (cont neverificat) | `403` (`Contul nu este verificat. Verifică emailul.`) | PASS |
| T3 | Auth / UC1 | `POST /api/auth/verify` cu cod greșit (`000000`), apoi cu codul corect (`134229`) | `400` cu `fields.code`, apoi `200` cu `{ token, user }` | `400` (`fields.code`), apoi `200` cu JWT și user activat | PASS |
| T4 | Auth / UC1 | `POST /api/auth/register` din nou cu email deja verificat | `409` cu `fields.email` | `409` (`Emailul este deja folosit.`) | PASS |
| T5 | Auth / FR4 | Login cu parolă greșită (API + UI), apoi login cu `demo@smartbudget.ro` / `parola123`; `GET /api/dashboard` fără token | `401` la parolă greșită și fără token; `200` la demo + redirect `/dashboard` | `401` (`Email sau parolă greșită.` afișat în UI), `401` fără token, `200` + redirect pe Dashboard | PASS |
| T6 | Categorii | `GET /api/categories`, `POST` categorie nouă (`TestCat`), duplicat (`testcat`), `DELETE` predefinită (`1`), folosită (`12`), nefolosită (`16`) | `200` (12 cat.), `201`, `409`, `403`, `409`, `204` | Toate codurile și mesajele corespund exact (`200`, `201`, `409`, `403`, `409`, `204`) | PASS |
| T7 | Tranzacții / UC2 | Validări `POST /api/transactions`: `amount = 0` și `categoryIds = []` (API + formular UI) | `400` cu `fields.amount` / `fields.categoryIds`, erori vizibile sub câmpuri | `400` în API și mesaje inline vizibile în `/transactions/new` | PASS |
| T8 | Tranzacții / UC2 | `POST /api/transactions` validă cu 2 categorii + `recurring`, apoi `GET` cu filtre combinate, `PUT`, `DELETE`, `GET /999999` | `201` (`amount` number, `date` `YYYY-MM-DD`), `200` filtrat, `200` editat, `204` șters, `404` inexistent | Toate au trecut exact (`201`, `200`, `200`, `204`, `404`) | PASS |
| T9 | Tranzacții / UI + Persistență | Din `/transactions/new`, adăugare `Test E2E Browser` (`75 lei`, 2 categorii: `Mâncare`, `Distracție`) → **refresh pagină (`F5`)** → editare (`80 lei`, `Test E2E Editat`) → ștergere din dialogul „Sigur ștergi?” | Tranzacția rămâne după `F5` (MySQL), se actualizează și dispare după confirmare | Persistat după reload (`id=71`), actualizat la `80 lei`, șters după confirmare (cheltuieli revenite la `2.360 lei`) | PASS |
| T10 | Bugete / UC3 | Validări `POST /api/budgets`: `limitAmount = 0` și `startDate > endDate` | `400` cu `fields.limitAmount` / `fields.endDate` | `400` cu mesajele așteptate pe câmpuri | PASS |
| T11 | Bugete / UC3 | Creare buget test (`100 lei`), adăugare cheltuieli `85 lei` (85%) și `+25 lei` (110%), apoi `PUT` (`200 lei`) și `DELETE` | Trecere `ok` (0%) → `warning` (85%) → `exceeded` (110%) → `ok` (55%) → `204` | Tranziții exacte confirmate prin `GET /api/budgets/:id`, `PUT` (`200`) și `DELETE` (`204`) | PASS |
| T12 | Bugete + Dashboard / UI | Creare `Buget E2E` (`200 lei`, categoria `Sănătate`) din UI, verificare în `/budgets` și `/dashboard`, apoi ștergere din dialog | Afișat `110 / 200 lei (55%, În limită)` în ambele ecrane, apoi șters | Verificat în `/budgets` și `/dashboard`, șters curat după confirmare | PASS |
| T13 | Dashboard | `GET /api/dashboard` (API + UI) | Sold, venituri/cheltuieli lunare, 5 tranzacții recente, alerte cu `exceeded` înainte de `warning` | Sold `4.280 lei`, venituri `3.500 lei`, cheltuieli `2.360 lei`, 5 tranzacții, alerte ordonate (`Mâncare` depășit, apoi `Transport` atenție) | PASS |
| T14 | Statistici / UC4 | `GET /api/stats` cu `from > to`, apoi interval valid (API + UI `2026-11-01` – `2026-12-02`) | `400` la interval invalid; `200` cu `summary`, `byCategory`, `byDay` și grafice randate | `400` pe interval invalid; în UI: `7.600 lei` venituri, `2.160 lei` cheltuieli, `14` tranzacții, 2 grafice `<canvas>` randate | PASS |
| T15 | Export CSV / UC4 | `GET /api/export/csv` pe interval valid (API + buton UI) | `200`, `text/csv`, BOM UTF-8, antet `Data,Tip,Descriere,Categorii,Suma`, tranzacții + sinteză | `200`, `text/csv; charset=utf-8`, BOM prezent, antet corect, sinteză (`Venituri`/`Cheltuieli`/`Diferență`), descărcat `smartbudget_2026-11-01_2026-12-02.csv` (`865 B`) | PASS |
| T16 | Previzualizări | Navigarea în browser pe `/goals`, `/recurring`, `/profiles` | Paginile se încarcă fără erori în consolă și afișează nota de previzualizare | Toate 3 s-au încărcat fără erori JS, cu bannerul `Previzualizare – funcționalitate disponibilă în etapa finală` | PASS |

## 4. Erori identificate și rezolvate

- Nu au fost identificate erori blocante în aplicație în timpul testării API și UI; toate cele 29 de teste automate API și cele 6 fluxuri end-to-end din browser au trecut fără erori în consola JS.

## 5. Limitări cunoscute ale prototipului

- Paginile **Goals** (`/goals`), **Plăți recurente** (`/recurring`), **Profiluri** (`/profiles`) și **Admin** (`/admin`) sunt momentan în mod previzualizare (UI static, fără rute backend conectate).
- Opțiunea de recurență de la adăugarea unei tranzacții salvează înregistrarea în `recurring_payments`, dar job-ul automat (`node-cron`) care generează tranzacțiile la scadență intră în etapa finală.
- Fără credențiale SMTP configurate în `server/.env`, codul de verificare la înregistrare se afișează doar în consola serverului.
- Testele API sunt automatizate (`npm test` cu `node:test`), dar testarea UI end-to-end din browser rămâne manuală/asistată (fără suită Playwright/Cypress în această etapă).
