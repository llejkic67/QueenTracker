# Queen Tracker

Fullstack web aplikacija za evidenciju i praćenje kvaliteta pčelinjih matica.

Pčelar vodi svoje košnice i matice, dodeljuje matice košnicama i kroz redovne
kontrole ocenjuje kvalitet matice (leglo, zaleganje, mirnoća, produktivnost,
zdravlje). Aplikacija automatski računa ukupnu ocenu i preporuku (zadržati,
pratiti, zameniti, hitno zameniti ili dodati novu maticu).

## Tehnologije

- **Frontend:** React + TypeScript (Vite), React Router, axios
- **Backend:** Node.js + Express + mysql2
- **Baza:** MySQL 8.4
- **Autentifikacija:** JWT (JSON Web Token) + bcrypt, upload slike preko multer

## Uloge

- **Gost** — javni deo: početna, vodič za obeležavanje matica, prijava/registracija
- **Pčelar** — svoje košnice, matice, dodele, kontrole kvaliteta, dashboard, rang lista
- **Administrator** — upravljanje korisnicima, ulogama, katalozima, statistika, evidencija aktivnosti

## Struktura projekta

```
.
├── backend/           # Node.js + Express REST API
│   ├── src/
│   │   ├── config/        # konekcija na bazu (mysql2 pool)
│   │   ├── controllers/   # logika ruta
│   │   ├── middleware/    # auth (JWT), upload (multer)
│   │   ├── routes/        # definicije REST ruta
│   │   ├── utils/         # validacija, audit log, boja matice
│   │   └── app.js
│   ├── scripts/           # seed-admin, seed-demo
│   └── server.js
├── frontend/          # React + TypeScript klijent
│   └── src/
│       ├── api/           # axios klijent (kači JWT)
│       ├── components/    # Layout, ProtectedRoute, badge-ovi
│       ├── context/       # AuthContext (useAuth)
│       ├── lib/           # labele, boja matice, greške
│       └── pages/         # sve stranice (javne, pčelar, admin)
└── database/          # SQL skripte (šema i seed podaci)
```

## Pokretanje

### 1. Preduslovi
- Node.js 18+
- MySQL 8.x (server pokrenut na `localhost:3306`)

### 2. Baza podataka
Kreiraj bazu i aplikacionog korisnika, pa pokreni šemu i seed (kao `root`):

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Napravi korisnika za aplikaciju (primer):
```sql
CREATE USER 'queen_app'@'localhost' IDENTIFIED BY 'tvoja_lozinka';
GRANT ALL PRIVILEGES ON queen_tracker.* TO 'queen_app'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Backend
```bash
cd backend
npm install
cp .env.example .env        # popuni DB_PASSWORD i JWT_SECRET
npm run dev                 # http://localhost:3001
node scripts/seed-admin.js  # kreira admin nalog (admin / Admin123)
node scripts/seed-demo.js   # (opciono) demo pčelar sa primer-podacima
```

Provera stanja: `GET http://localhost:3001/api/health`.

### 4. Frontend
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```
Dev server prosleđuje `/api` pozive backendu (Vite proxy).

## Demo nalozi

Nakon `seed-admin` i `seed-demo`:

| Uloga | Korisničko ime | Lozinka |
|-------|----------------|---------|
| Administrator | `admin` | `Admin123` |
| Pčelar (demo) | `pcelar` | `Pcela123` |

## Ključne karakteristike

- **Vlasništvo podataka** — svaki pčelar vidi samo svoje košnice i matice (provera preko `owner_id` iz tokena)
- **M:N relacija** matice ↔ košnice sa istorijom dodela; pravilo „samo jedna aktivna dodela" osigurano na nivou baze
- **Generisane kolone** — `total_score` i `recommendation` računa sama baza iz unetih ocena
- **Troslojna validacija** — React (klijent) + Express (server) + ograničenja u bazi
- **Boja matice** — automatski predlog na osnovu godine izleganja (međunarodni standard)
