# PawMatch — Tinder for Pets (DBMS Project)

Full-stack **Pet Matching & Adoption System** built with **Node.js, Express, HTML/CSS/JavaScript**, and a **3NF Relational SQL Database**.

- **Zero-Config Render Mode (Default)**: Automatically runs an embedded **SQLite** relational database (`sql.js`) with all 10 3NF tables, foreign keys, constraints, ACID transactions, and sample data—**no MySQL Workbench, no external database, and no manual SQL setup required**.
- **Optional MySQL Mode**: Set `DATABASE_URL` (or `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) to connect to any MySQL 8.0 database instead.

---

## Deploy on GitHub + Render (No Workbench or Manual SQL Needed)

1. Upload all files inside `tinder-for-pets-upload` to a GitHub repository.
2. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Web Service** (or **Blueprint** using `render.yaml`).
3. Connect your GitHub repository with:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Click **Create Web Service**.
   - No environment variables or external database setup are needed—the app automatically creates the 10-table 3NF schema and seeds sample data on boot!

---

## Run Locally (Zero Config)

```bash
npm install
npm start
```
Open `http://localhost:3000`.
