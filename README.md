# SmartBudget

SmartBudget este o aplicație web de tip Money Manager, făcută pentru materia Tehnologii Web. Te ajută să-ți urmărești veniturile și cheltuielile, să îți setezi bugete pe categorii și să analizezi evoluția cheltuielilor pe perioade.

## Problema abordată

Mulți oameni nu știu exact pe ce se duc banii zilnic, nu se țin de bugetul lunar și uită de plățile recurente (facturi, abonamente). Aplicația aduce într-un singur loc evidența tranzacțiilor, alertele de buget și statisticile pe intervale personalizate.

## Utilizatori vizați

- tineri și studenți
- persoane active profesional
- familii care vor să-și monitorizeze finanțele personale

## Obiective

- **O1:** autentificare securizată (email, parolă și cod de verificare), funcțională până la prototip.
- **O2:** dashboard dinamic cu venituri, cheltuieli, starea bugetelor și alerte în timp real.
- **O3:** modul de statistici cu filtrare pe intervale personalizate și export CSV corect formatat.
- **O4:** gestionarea tranzacțiilor cu categorii multiple și a bugetelor cu alerte, funcțională până la prototip.

## Funcționalități

**Implementate în prototip (frontend + backend + MySQL)**
- înregistrare cu cod de verificare de 6 cifre, verificare email, retrimitere cod și login cu JWT (UC1)
- categorii predefinite și categorii custom per utilizator (creare, editare, ștergere cu protecție pe categorii folosite)
- tranzacții (venit/cheltuială) cu categorii multiple, filtrare multiplă, editare, ștergere cu confirmare și opțiune de salvare ca plată recurentă (UC2)
- bugete pe una sau mai multe categorii, cu calcul automat din tranzacții și alerte la ≥80% (`warning`) și ≥100% (`exceeded`) (UC3)
- dashboard cu sold total, venituri/cheltuieli pe luna curentă, alerte prioritizate și ultimele 5 tranzacții
- statistici pe intervale predefinite sau personalizate (grafice pe categorii și pe zile) + export CSV cu BOM UTF-8 și sinteză (UC4)

**În previzualizare / etapa finală**
- obiective de economisire (Goals) și contribuții
- gestionarea plăților recurente + job automat (`node-cron`) de generare la scadență
- profiluri separate de cheltuieli (ex. vacanță, renovare)
- panou de administrare (utilizatori și categorii predefinite)

**În afara scopului:** conectarea la bănci prin Open Banking și recomandări de investiții bazate pe AI.

## Tehnologii

Stack bazat pe **MySQL, Express, React, Node.js**:

- **Frontend (`client/`):** React 19, Vite 8, React Router 7, Tailwind CSS 4, Chart.js (`react-chartjs-2`).
- **Backend (`server/`):** Node.js (ESM), Express 5, `mysql2` (promise pool), `zod`, `jsonwebtoken`, `bcrypt`, `nodemailer`, `cors`, `dotenv`.
- **Bază de date:** MySQL 8 (compatibil și cu MariaDB 10.4+), cu chei străine și tranzacții SQL.

## Instalare și rulare

### Cerințe
- Node.js 20+
- MySQL 8 (sau MariaDB / XAMPP pornit local)

### Pași

```bash
# 1. Clonează repository-ul
git clone <url-repo>
cd SmartBudget

# 2. Instalează dependențele (root, server și client)
npm run install:all
```

3. **Configurează variabilele de mediu:**
   - Copiază `server/.env.example` în `server/.env` și completează `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` și `JWT_SECRET`.
   - În `client/.env`, setează:
     ```env
     VITE_API_URL=http://localhost:5000/api
     VITE_USE_MOCK=false
     ```

4. **Inițializează baza de date cu schema și datele demo:**
   ```bash
   npm run db:init
   ```

5. **Pornește serverul și clientul simultan:**
   ```bash
   npm run dev
   ```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

### Conturi demo (din `seed.js`)

| Email | Parolă | Rol |
|---|---|---|
| `demo@smartbudget.ro` | `parola123` | `user` |
| `admin@smartbudget.ro` | `admin1234` | `admin` |

*Notă: dacă nu configurezi credențiale SMTP în `server/.env`, codul de verificare la crearea unui cont nou se afișează în consola serverului.*

## Echipa

| Nume | Email | Responsabilități |
|---|---|---|
| Schipor Devis | devis.schipor05@e-uvt.ro | Dashboard, statistici, export CSV, panou admin |
| Szoboszlai Raul Cristian | raul.szoboszlai05@e-uvt.ro | Autentificare, categorii, tranzacții CRUD cu categorii multiple |
| Parfene Daniel Emanuel | daniel.parfene04@e-uvt.ro | Bugete și alerte, plăți recurente, goals, profiluri (opțional) |

## Documentație

| Document | Stare |
|---|---|
| [Cerințe](docs/requirements.md) | gata |
| [Cazuri de utilizare](docs/use-cases.md) | gata |
| [Wireframes și flux de navigare](docs/wireframes/flow.md) | gata |
| [Model de date și endpoint-uri](docs/data-model.md) | gata |
| [Arhitectură](docs/architecture.md) | gata |
| [Plan de implementare](docs/implementation-plan.md) | gata |
| [Testare](docs/testing.md) | gata |
