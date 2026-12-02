# Wireframes și flux de navigare

## Ecrane

| Fișier | Ecran | Legat de |
|---|---|---|
| [01-signup.png](img/01-signup.png) / [01-signup-code.png](img/01-signup-code.png) | Sign Up + cod de verificare | UC1 |
| [02-login.png](img/02-login.png) | Login | FR4 |
| [03-dashboard.png](img/03-dashboard.png) | Dashboard | FR18-FR20 |
| [04-tranzactii.png](img/04-tranzactii.png) | Listă tranzacții | FR7 |
| [05-tranzactie-noua.png](img/05-tranzactie-noua.png) | Tranzacție nouă / editare | UC2 |
| [06-bugete.png](img/06-bugete.png) | Listă bugete | UC3 |
| [07-buget-nou.png](img/07-buget-nou.png) | Buget nou / editare | UC3 |
| [08-goals.png](img/08-goals.png) | Goals (formulare pe aceeași pagină) | FR16-FR17 |
| [09-recurente.png](img/09-recurente.png) | Plăți recurente | FR11-FR12 |
| [10-statistici.png](img/10-statistici.png) | Statistici + export CSV | UC4 |
| [11-profiluri.png](img/11-profiluri.png) | Profiluri (opțional) | FR26-FR27 |
| [12-admin.png](img/12-admin.png) | Panou admin | FR24-FR25 |

Formularele mari (tranzacție, buget) sunt pe pagină separată. Cele mici (goal, plată recurentă, profil, categorie admin) sunt pe aceeași pagină. Ștergerea deschide peste tot un dialog „Sigur ștergi?".

## Flux de navigare

```mermaid
flowchart TD
    SU[Sign Up] -->|date valide| COD[Cod de verificare]
    COD -->|cod corect| DASH[Dashboard]
    SU <-->|are deja cont| LOGIN[Login]
    LOGIN -->|email + parolă| DASH

    DASH -->|navbar| TR[Tranzacții]
    DASH -->|navbar| BUG[Bugete]
    DASH -->|navbar| GOAL[Goals]
    DASH -->|navbar| REC[Recurente]
    DASH -->|navbar| STAT[Statistici]
    DASH -->|navbar| PROF[Profiluri]
    DASH -->|navbar, doar admin| ADM[Admin]

    DASH -->|Adaugă tranzacție| TRF[Formular tranzacție]
    TR -->|Adaugă / Editează| TRF
    REC -->|Plată recurentă nouă| TRF
    PROF -->|Tranzacție în profil| TRF
    TRF -->|Salvează / Anulează| TR

    BUG -->|Buget nou / Editează| BUGF[Formular buget]
    BUGF -->|Salvează / Anulează| BUG

    STAT -->|Export CSV| CSV[(Fișier CSV descărcat)]

    DASH -->|Logout| LOGIN
```

Din orice ecran de după login se poate ajunge la celelalte din navbar, de aceea nu am desenat toate săgețile.
