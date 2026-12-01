# SmartBudget Frontend-Backend API Contract

Base URL configured via `VITE_API_URL` (default `http://localhost:5000/api`).
All endpoints except `/auth/*` require `Authorization: Bearer <token>`.

## Fixed Values & Formats

- `type`: `"income"` | `"expense"`
- Budget `status`: `"ok"` (< 80%) | `"warning"` (>= 80% and < 100%) | `"exceeded"` (>= 100%)
- Recurring `frequency`: `"daily"` | `"weekly"` | `"monthly"` | `"yearly"`
- Dates: `YYYY-MM-DD`
- Amounts: `number`

## Standard Error Format

Non-2xx responses return JSON:

```json
{
  "error": {
    "message": "Text pentru utilizator",
    "fields": {
      "amount": "Suma trebuie să fie > 0"
    }
  }
}
```

- `401` on any authenticated endpoint clears the token and redirects to `/login`.
- Network failure throws `ApiError(0, "Nu s-a putut contacta serverul")`.

## Auth

- `POST /auth/register`
  - Request: `{ email, password }`
  - Response `201`: `{ message, email }`
  - Errors: `400` (validation), `409` (email used), `502` (email could not be sent)
- `POST /auth/verify`
  - Request: `{ email, code }`
  - Response `200`: `{ token, user: { id, email, role } }`
  - Errors: `400` (invalid or expired code)
- `POST /auth/resend-code`
  - Request: `{ email }`
  - Response `200`: `{ message }`
- `POST /auth/login`
  - Request: `{ email, password }`
  - Response `200`: `{ token, user: { id, email, role } }`
  - Errors: `401` (invalid credentials), `403` (unverified or blocked account)

## Categories

- `GET /categories` → `[{ id, name, type, isCustom }]`
- `POST /categories` `{ name, type }` → `{ id, name, type, isCustom }` (`409` if duplicate name)
- `PUT /categories/:id` `{ name, type }` → `{ id, name, type, isCustom }` (custom only)
- `DELETE /categories/:id` → `204` (custom only)

## Transactions

`Transaction`:
```json
{
  "id": 1,
  "type": "expense",
  "amount": 95,
  "date": "2026-11-09",
  "description": "Cinema + pizza",
  "categories": [{ "id": 1, "name": "Mâncare" }, { "id": 3, "name": "Distracție" }],
  "recurring": { "frequency": "monthly", "nextDueDate": "2026-12-09" },
  "profileId": null
}
```
(`recurring` is `null` if non-recurring.)

- `GET /transactions?search=&from=&to=&type=&categoryId=&minAmount=&maxAmount=`
  - Response `200`: `{ items: [Transaction], summary: { count, totalIncome, totalExpense } }`
- `GET /transactions/:id` → `Transaction`
- `POST /transactions`
  - Request: `{ type, amount, date, description, categoryIds: number[], recurring: { frequency, nextDueDate } | null, profileId: null }`
  - Response `201`: `Transaction`
  - Errors `400`: `amount <= 0`, empty `categoryIds`, invalid `date`
- `PUT /transactions/:id`
  - Request: same as `POST /transactions`
  - Response `200`: `Transaction`
- `DELETE /transactions/:id` → `204`

## Budgets

`Budget`:
```json
{
  "id": 1,
  "name": "Mâncare",
  "limitAmount": 1000,
  "startDate": "2026-11-01",
  "endDate": "2026-11-30",
  "categories": [{ "id": 1, "name": "Mâncare" }],
  "spent": 1120,
  "percent": 112,
  "status": "exceeded"
}
```

- `GET /budgets` → `[Budget]`
- `GET /budgets/:id` → `Budget`
- `POST /budgets` `{ name, limitAmount, startDate, endDate, categoryIds }` → `201 Budget`
  - Errors `400`: `limitAmount <= 0`, empty `categoryIds`, `startDate > endDate`
- `PUT /budgets/:id` `{ name, limitAmount, startDate, endDate, categoryIds }` → `200 Budget`
- `DELETE /budgets/:id` → `204`

## Dashboard

- `GET /dashboard` →
```json
{
  "balance": 4280,
  "monthIncome": 3500,
  "monthExpense": 2360,
  "alerts": [
    {
      "budgetId": 1,
      "budgetName": "Mâncare",
      "spent": 1120,
      "limitAmount": 1000,
      "percent": 112,
      "status": "exceeded"
    }
  ],
  "budgets": [Budget],
  "recentTransactions": [Transaction]
}
```
(`recentTransactions` contains the latest 5 transactions.)

## Statistics & Export

- `GET /stats?from=&to=` →
```json
{
  "summary": { "income": 4700, "expense": 3150, "difference": 1550, "count": 27 },
  "byCategory": [{ "categoryId": 1, "name": "Mâncare", "total": 1120, "percent": 36 }],
  "byDay": [{ "date": "2026-11-01", "income": 2300, "expense": 0 }]
}
```
- `GET /export/csv?from=&to=` → `text/csv` attachment (`smartbudget_<from>_<to>.csv`)

## Calculation Rules

- **Budget `spent`**: sum of `expense` transactions (with `profileId == null`) in `[startDate, endDate]` that have **at least one** category from the budget. A transaction with multiple categories is counted in each matching budget, but only **once** per budget.
- **`byCategory`**: counts `expense` transactions (with `profileId == null`) in the interval; a transaction with multiple categories is counted in **each** category.
- **`balance`**: sum of all `income` transactions minus sum of all `expense` transactions (`profileId == null`).
