# Arhitectură

Aplicația are 3 straturi: clientul React (SPA), API-ul REST în Express și baza de date MySQL. Frontend-ul comunică cu backend-ul exclusiv prin HTTP/JSON, prin stratul `client/src/api/`.

## Diagrama de arhitectură

```mermaid
flowchart LR
    U[Utilizator] --> FE

    subgraph Client["Client (Vite + React)"]
        FE[Pagini React + Router<br/>Tailwind CSS + Chart.js]
        API_CL[Strat src/api/<br/>http sau mock din .env]
    end

    subgraph Server["Server (Node.js + Express ESM)"]
        RT[Rute REST /api/*]
        MW[Middleware<br/>auth JWT + validate Zod + errorHandler]
        SRV[Servicii<br/>logica de business + SQL]
        MAIL[Nodemailer<br/>consolă / SMTP opțional]
    end

    DB[(MySQL 8<br/>pool mysql2/promise)]
    SMTP[Server SMTP<br/>opțional]

    FE --> API_CL
    API_CL -->|HTTP + Bearer JWT| RT
    RT --> MW --> SRV
    SRV -->|SQL parametrizat| DB
    SRV --> MAIL
    MAIL -.->|dacă e configurat| SMTP
```

*Notă: job-ul `node-cron` pentru generarea automată a tranzacțiilor recurente și rutele pentru Goals / Profiluri / Admin sunt planificate pentru etapa finală.*

## Componente

| Componentă | Tehnologie implementată | Rol |
|---|---|---|
| Frontend | Vite 8, React 19 (JS), React Router 7, Tailwind CSS 4, Chart.js (`react-chartjs-2`) | interfața SPA, grafice, formulare și pagini de previzualizare |
| Strat API client | `client/src/api/` (`client.js`, `http/*`, `mock/*`) | apeluri `fetch` către backend sau mock local, comutat din `VITE_USE_MOCK` |
| Backend API | Node.js (ESM), Express 5, `cors`, `dotenv` | rute REST sub `/api`, serializare JSON, export CSV |
| Validare | `zod` + middleware `validate` | validarea `req.body` și `req.query`, cu erori mapate pe câmpuri |
| Autentificare | `jsonwebtoken`, `bcrypt`, middleware `auth` | parole hash-uite, JWT semnat, reverificare în DB (`is_verified`, `is_blocked`) |
| Email | `nodemailer` ([mailer.js](../server/src/utils/mailer.js)) | trimite codul prin SMTP dacă e configurat; altfel îl afișează în consola serverului |
| Bază de date | MySQL (`mysql2/promise`, fără ORM) | pool de conexiuni + `withTransaction`, conform [data-model.md](data-model.md) |
| Joburi (etapa finală) | `node-cron` (neimplementat în prototip) | generare automată de tranzacții din `recurring_payments` la scadență |

## Fluxuri principale

### Înregistrare cu cod de verificare (UC1)

```mermaid
sequenceDiagram
    actor U as Utilizator
    participant FE as React
    participant API as Express
    participant DB as MySQL
    participant M as Mailer

    U->>FE: email + parolă
    FE->>API: POST /api/auth/register
    API->>API: validate(zod), hash parolă cu bcrypt
    API->>DB: salvează user (is_verified=0) + cod 6 cifre cu expirare
    API->>M: trimite codul (SMTP sau consolă dev)
    API-->>FE: 201 { message, email }
    U->>FE: introduce codul de 6 cifre
    FE->>API: POST /api/auth/verify
    API->>DB: verifică codul, marchează used=1 și is_verified=1
    API-->>FE: 200 { token, user }
```

### Adăugare tranzacție cu categorii multiple (UC2)

```mermaid
sequenceDiagram
    actor U as Utilizator
    participant FE as React
    participant API as Express
    participant DB as MySQL

    U->>FE: completează formularul (sumă, dată, 2+ categorii)
    FE->>API: POST /api/transactions (Authorization: Bearer JWT)
    API->>API: auth(JWT + DB) -> validate(zod)
    API->>DB: BEGIN
    API->>DB: INSERT recurring_payments (dacă e recurentă)
    API->>DB: INSERT transactions + INSERT transaction_categories
    API->>DB: COMMIT
    API-->>FE: 201 Transaction
    FE-->>U: actualizează lista / dashboard-ul fără reload complet
```

## Comunicarea frontend–backend și tratarea erorilor

1. **CORS:** backend-ul permite cereri de la `CLIENT_ORIGIN` (`http://localhost:5173`), cu headerele `Authorization`, `Content-Type` și expune `Content-Disposition` pentru descărcarea CSV.
2. **Traseul unei cereri:** `Componentă React` → `client/src/api/client.js` (atașează `Authorization: Bearer <token>` din `localStorage`) → `rută Express` → `auth` (verifică JWT și starea contului în DB) → `validate(schema)` (Zod) → `service` → `MySQL`.
3. **Format comun de eroare:** middleware-ul [errorHandler.js](../server/src/middleware/errorHandler.js) transformă orice `ApiError`, eroare de parsare JSON sau cod MySQL (`ER_DUP_ENTRY`, `ER_ROW_IS_REFERENCED_2`) în `{ error: { message, fields } }`, fără stack trace-uri către client.
4. **Tratarea `401` în client:** la orice răspuns `401` pe o rută protejată (alta decât `/auth/login`), [client.js](../client/src/api/client.js) șterge token-ul din `localStorage` și redirecționează automat către `/login`. Erorile de rețea aruncă `ApiError(0, "Nu s-a putut contacta serverul")`.

## Structura proiectului

```text
SmartBudget/
├── package.json                 # scripturi root (dev, install:all, db:init)
├── docs/                        # cerințe, UC, model date, arhitectură, testare, wireframes
├── client/                      # Vite + React
│   └── src/
│       ├── api/                 # client.js, index.js, CONTRACT.md, http/, mock/
│       ├── components/          # layout/ (Layout, Navbar, ProtectedRoute), ui/
│       ├── constants/           # previewData.js (date statice pentru paginile preview)
│       ├── context/             # AuthContext.jsx
│       ├── pages/               # auth/, dashboard/, transactions/, budgets/, statistics/, preview/
│       └── utils/               # formatare date și sume
└── server/                      # Express (ESM)
    └── src/
        ├── app.js, server.js    # configurare Express și pornire server
        ├── config/              # env.js (încărcare variabile din .env)
        ├── db/                  # pool.js, schema.sql, seed.js, init.js
        ├── middleware/          # auth.js, requireRole.js, validate.js, errorHandler.js
        ├── routes/              # index.js, auth, categories, transactions, budgets, dashboard, stats
        ├── services/            # logica de business și interogările SQL
        ├── validators/          # scheme Zod per modul
        └── utils/               # ApiError, asyncHandler, csv, dates, mailer, params
```

## Securitate

- Parolele sunt hash-uite cu `bcrypt` (cost 10), niciodată salvate în clar.
- Codurile de verificare au termen de expirare și pot fi folosite o singură dată (`used = 1`).
- Middleware-ul `auth` reverifică în baza de date că utilizatorul există, este verificat și nu este blocat.
- Fiecare interogare pe resursele utilizatorului filtrează strict după `req.user.id`.
- Validarea se face pe server cu Zod (nu doar în browser), iar interogările SQL sunt parametrizate.
