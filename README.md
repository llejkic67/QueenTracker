# Queen Tracker

Fullstack web aplikacija za evidenciju i praćenje kvaliteta pčelinjih matica.

Pčelar vodi svoje košnice i matice, dodeljuje matice košnicama i kroz redovne
kontrole ocenjuje kvalitet matice (leglo, zaleganje, mirnoća, produktivnost,
zdravlje) i na osnovu toga dobija preporuku za dalji rad.

## Tehnologije

- **Frontend:** React + TypeScript (Vite)
- **Backend:** Node.js + Express + mysql2
- **Baza:** MySQL 8.4
- **Autentifikacija:** JWT (JSON Web Token) + bcrypt

## Struktura projekta

```
.
├── backend/     # Node.js + Express REST API
├── frontend/    # React + TypeScript klijent
└── database/    # SQL skripte (šema i seed podaci)
```

## Pokretanje backenda

Preduslovi: Node.js 18+ i MySQL 8.x.

```bash
cd backend
npm install
cp .env.example .env    # zatim popuni prave vrednosti
npm run dev
```

Server podrazumevano radi na `http://localhost:3001`.
Provera stanja: `GET /api/health` vraća status servera i konekcije na bazu.
