# Model de date și endpoint-uri

Baza de date este MySQL (relațională, InnoDB, `utf8mb4_unicode_ci`), cu chei străine și constrângeri de integritate definite în [schema.sql](../server/src/db/schema.sql). Legăturile many-to-many (tranzacții–categorii și bugete–categorii) au tabele de legătură dedicate.

## Diagrama ER

```mermaid
erDiagram
    users ||--o{ verification_codes : "are (CASCADE)"
    users ||--o{ categories : "creeaza custom (CASCADE)"
    users ||--o{ transactions : "are (CASCADE)"
    users ||--o{ budgets : "are (CASCADE)"
    users ||--o{ goals : "are (CASCADE)"
    users ||--o{ recurring_payments : "are (CASCADE)"
    users ||--o{ profiles : "are (CASCADE)"

    transactions ||--o{ transaction_categories : "are (CASCADE)"
    categories ||--o{ transaction_categories : "in (RESTRICT)"
    budgets ||--o{ budget_categories : "are (CASCADE)"
    categories ||--o{ budget_categories : "in (RESTRICT)"

    goals ||--o{ goal_contributions : "primeste (CASCADE)"
    profiles ||--o{ transactions : "grupeaza (SET NULL)"
    recurring_payments ||--o{ transactions : "genereaza (SET NULL)"

    users {
        int id PK
        varchar email UK
        varchar password_hash
        enum role "user | admin"
        tinyint is_verified
        tinyint is_blocked
        datetime created_at
    }
    verification_codes {
        int id PK
        int user_id FK
        char code "6 cifre"
        datetime expires_at
        tinyint used
        datetime created_at
    }
    categories {
        int id PK
        int user_id FK "NULL = predefinita"
        varchar name
        enum type "income | expense"
        datetime created_at
    }
    transactions {
        int id PK
        int user_id FK
        int profile_id FK "NULL = general"
        int recurring_id FK "optional"
        enum type "income | expense"
        decimal amount
        date date
        varchar description
        datetime created_at
    }
    transaction_categories {
        int transaction_id PK, FK
        int category_id PK, FK
    }
    budgets {
        int id PK
        int user_id FK
        varchar name
        decimal limit_amount
        date start_date
        date end_date
        datetime created_at
    }
    budget_categories {
        int budget_id PK, FK
        int category_id PK, FK
    }
    goals {
        int id PK
        int user_id FK
        varchar name
        decimal target_amount
        date deadline "optional"
        datetime created_at
    }
    goal_contributions {
        int id PK
        int goal_id FK
        decimal amount
        date date
        datetime created_at
    }
    recurring_payments {
        int id PK
        int user_id FK
        varchar description
        decimal amount
        enum frequency "daily | weekly | monthly | yearly"
        date next_due_date
        tinyint is_active
        datetime created_at
    }
    profiles {
        int id PK
        int user_id FK
        varchar name
        decimal total_budget "optional"
        date start_date "optional"
        date end_date "optional"
        datetime created_at
    }
```

## Tabele, chei străine și indecși

| Tabelă | Rol | Chei străine și reguli `ON DELETE` | Indecși principali |
|---|---|---|---|
| `users` | conturi (`role`: `user`/`admin`, `is_verified`, `is_blocked`) | — | `uq_users_email (email)` |
| `verification_codes` | coduri de 6 cifre cu expirare și flag `used` | `user_id -> users(id)` (`CASCADE`) | `idx_codes_user (user_id)` |
| `categories` | categorii predefinite (`user_id` NULL) și custom (`income`/`expense`) | `user_id -> users(id)` (`CASCADE`) | `idx_categories_user (user_id)` |
| `transactions` | venituri și cheltuieli (`income`/`expense`) | `user_id -> users` (`CASCADE`), `profile_id -> profiles` (`SET NULL`), `recurring_id -> recurring_payments` (`SET NULL`) | `idx_transactions_user_date (user_id, date)`, `idx_transactions_date`, `idx_transactions_profile`, `idx_transactions_recurring` |
| `transaction_categories` | legătura M:N tranzacții – categorii | `transaction_id -> transactions` (`CASCADE`), `category_id -> categories` (`RESTRICT`) | `PK (transaction_id, category_id)`, `idx_tc_category (category_id)` |
| `budgets` | limite de cheltuieli pe interval (`start_date`..`end_date`) | `user_id -> users(id)` (`CASCADE`) | `idx_budgets_user_dates (user_id, start_date, end_date)` |
| `budget_categories` | legătura M:N bugete – categorii | `budget_id -> budgets` (`CASCADE`), `category_id -> categories` (`RESTRICT`) | `PK (budget_id, category_id)`, `idx_bc_category (category_id)` |
| `recurring_payments` | definiții de plăți recurente (`daily`/`weekly`/`monthly`/`yearly`) | `user_id -> users(id)` (`CASCADE`) | `idx_recurring_user (user_id)`, `idx_recurring_due (is_active, next_due_date)` |
| `goals` | obiective de economisire (etapa finală) | `user_id -> users(id)` (`CASCADE`) | `idx_goals_user (user_id)` |
| `goal_contributions` | contribuții la un goal (etapa finală) | `goal_id -> goals(id)` (`CASCADE`) | `idx_contributions_goal (goal_id)` |
| `profiles` | profiluri separate de cheltuieli (etapa finală) | `user_id -> users(id)` (`CASCADE`) | `idx_profiles_user (user_id)` |

`ON DELETE RESTRICT` pe `transaction_categories.category_id` și `budget_categories.category_id` împiedică ștergerea unei categorii folosite în tranzacții sau bugete (API-ul întoarce `409 Conflict`).

## Mecanismul de persistență

- **Pool MySQL (`mysql2/promise`):** configurat în [pool.js](../server/src/db/pool.js) cu `connectionLimit: 10`, `dateStrings: true` (datele vin direct ca `YYYY-MM-DD`, fără decalaje de fus orar) și `decimalNumbers: true` (sumele `DECIMAL(12,2)` vin ca `number` în JSON).
- **Interogări parametrizate și izolare pe utilizator:** toate interogările SQL folosesc placeholder-e `?` (protecție împotriva SQL injection) și filtrează după `user_id` extras din JWT (`req.user.id`).
- **Tranzacții SQL (`withTransaction`):** scrierea și modificarea tranzacțiilor cu categorii multiple (și eventual `recurring_payments`), respectiv a bugetelor cu categorii multiple, rulează într-o tranzacție `BEGIN` / `COMMIT` / `ROLLBACK` ca să nu rămână date parțiale.
- **Inițializare și seed:** `npm run db:init --prefix server` rulează [init.js](../server/src/db/init.js), care creează baza dacă lipsește, aplică [schema.sql](../server/src/db/schema.sql) și inserează datele demo din [seed.js](../server/src/db/seed.js).
- **Valori derivate din SQL:** `spent`, `percent`, `status` pentru bugete (`ok` < 80%, `warning` 80–99%, `exceeded` ≥ 100%), soldul din dashboard și agregările din statistici se calculează direct din interogări SQL, fără stocare redundantă. O tranzacție cu mai multe categorii este numărată o singură dată per buget, dar în fiecare categorie la `byCategory`.

## Endpoint-uri REST

Toate rutele sunt sub `/api` și folosesc **camelCase** în JSON (`limitAmount`, `startDate`, `categoryIds`, `nextDueDate`). Cu excepția `/api/health` și `/api/auth/*`, toate cer `Authorization: Bearer <token>`.

**Format standard de eroare:**
```json
{
  "error": {
    "message": "Mesaj pentru utilizator",
    "fields": { "amount": "Suma trebuie să fie mai mare ca 0." }
  }
}
```
Coduri HTTP folosite: `200`, `201`, `204`, `400` (validare), `401` (neautentificat / token invalid), `403` (cont neverificat/blocat sau acțiune interzisă), `404` (resursă inexistentă), `409` (duplicat sau resursă folosită), `500`/`502`.

### Implementate în prototip

| Modul | Metodă | URL | Descriere |
|---|---|---|---|
| Health | `GET` | `/api/health` | verificare server (`{ status: "ok" }`) |
| Auth | `POST` | `/api/auth/register` | creează cont neverificat + cod 6 cifre (`201`, `409` duplicat) |
| Auth | `POST` | `/api/auth/verify` | validează codul, activează contul și întoarce `{ token, user }` |
| Auth | `POST` | `/api/auth/resend-code` | generează și trimite un cod nou |
| Auth | `POST` | `/api/auth/login` | autentificare email + parolă → `{ token, user }` (`401`, `403`) |
| Categorii | `GET` | `/api/categories` | categorii predefinite + custom ale utilizatorului |
| Categorii | `POST` | `/api/categories` | adaugă categorie custom (`201`, `409` nume duplicat) |
| Categorii | `PUT` | `/api/categories/:id` | modifică categorie custom (`403` pe predefinite) |
| Categorii | `DELETE` | `/api/categories/:id` | șterge categorie custom (`204`, `403` predefinită, `409` folosită) |
| Tranzacții | `GET` | `/api/transactions` | listă + sinteză, cu filtre (`search`, `from`, `to`, `type`, `categoryId`, `minAmount`, `maxAmount`) |
| Tranzacții | `GET` | `/api/transactions/:id` | detalii tranzacție (`404` dacă nu aparține userului) |
| Tranzacții | `POST` | `/api/transactions` | adaugă tranzacție cu 1+ categorii și opțional `recurring` (`201`) |
| Tranzacții | `PUT` | `/api/transactions/:id` | actualizează tranzacția și categoriile asociate (`200`) |
| Tranzacții | `DELETE` | `/api/transactions/:id` | șterge tranzacția (`204`) |
| Bugete | `GET` | `/api/budgets` | lista bugetelor cu `spent`, `percent`, `status` |
| Bugete | `GET` | `/api/budgets/:id` | un buget cu progresul calculat (`404` dacă lipsește) |
| Bugete | `POST` | `/api/budgets` | creează buget pe 1+ categorii (`201`) |
| Bugete | `PUT` | `/api/budgets/:id` | modifică bugetul (`200`) |
| Bugete | `DELETE` | `/api/budgets/:id` | șterge bugetul (`204`) |
| Dashboard | `GET` | `/api/dashboard` | `balance`, `monthIncome`, `monthExpense`, `alerts` (`exceeded` primele), `budgets`, `recentTransactions` (5) |
| Statistici | `GET` | `/api/stats?from=&to=` | `summary`, `byCategory`, `byDay` (`400` dacă `from > to`) |
| Export | `GET` | `/api/export/csv?from=&to=` | fișier `text/csv` cu BOM UTF-8, antet `Data,Tip,Descriere,Categorii,Suma` și sinteză |

### Planificate pentru etapa finală

| Modul | Endpoint-uri planificate |
|---|---|
| Goals | `GET/POST /api/goals`, `PUT/DELETE /api/goals/:id`, `POST /api/goals/:id/contributions` |
| Plăți recurente | `GET /api/recurring`, `PUT/DELETE /api/recurring/:id`, `PATCH /api/recurring/:id/status` + job `node-cron` |
| Profiluri | `GET/POST /api/profiles`, `GET/PUT/DELETE /api/profiles/:id` |
| Admin (`role = admin`) | `GET /api/admin/users`, `PATCH /api/admin/users/:id/block`, `DELETE /api/admin/users/:id`, CRUD `/api/admin/categories` |
