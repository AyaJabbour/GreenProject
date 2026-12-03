# GreenProject — Plateforme de coordination numérique des projets bas-carbone

Application web Full Stack conçue à partir du cahier des charges **Projet 01 — Coordination numérique des projets bas-carbone** (Programme simulé : *« Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma »*).

> **Note sur les données :** Tous les acteurs, établissements, dates, blocages, décisions et chiffres de démonstration sont exclusivement **simulés à des fins pédagogiques**.

---

## 1. Architecture & Stack technique

```
Frontend (React + Vite + TS + Tailwind + Recharts)
        │  REST JSON + JWT Bearer
        ▼
Backend (FastAPI + SQLAlchemy + Pydantic + Passlib/JWT)
        │  SQLAlchemy / psycopg2
        ▼
Base de données (PostgreSQL 16)
```

- **Frontend** : React 18, Vite 6, TypeScript, Tailwind CSS, Lucide React, Recharts, React Router, Axios.
- **Backend** : Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, `python-jose` (JWT), `passlib` (`pbkdf2_sha256` / `bcrypt`).
- **Base de données** : PostgreSQL (`backend/sql/schema.sql`).

---

## 2. Structure du projet

```
Projet_Bas_carbone/
├── .env.example
├── README.md
├── start-app.ps1              # Script de lancement rapide (PostgreSQL + API + Frontend)
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── sql/
│   │   └── schema.sql         # Script DDL PostgreSQL complet
│   ├── app/
│   │   ├── main.py            # Point d'entrée FastAPI + Swagger
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py          # Modèles SQLAlchemy & relations UML
│   │   ├── schemas.py         # Schémas Pydantic v2
│   │   ├── auth.py            # JWT & contrôle d'accès par rôle
│   │   ├── audit.py           # Journal d'audit & traçabilité
│   │   ├── services.py        # Calcul des KPI, alertes et sérialisation
│   │   ├── seed.py            # Jeu de données simulées Tanger–Tétouan–Al Hoceïma
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── dashboard.py
│   │       ├── projets.py
│   │       ├── acteurs.py
│   │       ├── taches.py
│   │       ├── blocages.py
│   │       ├── decisions.py
│   │       ├── audit.py
│   │       └── scenarios.py
│   └── tests/
│       ├── conftest.py
│       └── test_api.py
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── api/client.ts
        ├── context/AuthContext.tsx
        ├── components/
        ├── pages/
        └── types/
```

---

## 3. Installation et exécution

### Prérequis
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+

### 1. Base de données PostgreSQL
Créez la base `greenproject` (ou exécutez `backend/sql/schema.sql`) :
```sql
CREATE DATABASE greenproject;
```
Puis copiez `.env.example` vers `backend/.env` et ajustez `DATABASE_URL` si nécessaire :
```env
DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5433/greenproject
```

### 2. Backend FastAPI
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- Documentation interactive Swagger : `http://127.0.0.1:8000/docs`
- Au premier démarrage, les tables sont créées et le jeu de données simulées est injecté automatiquement (`AUTO_SEED_DEMO=true`).

### 3. Frontend React
```bash
cd frontend
npm install
npm run dev
```
- Interface web : `http://localhost:5173`

---

## 4. Comptes de démonstration (5 rôles)

Mot de passe commun : `Demo2026!` (des boutons de connexion 1-clic sont disponibles sur la page `/login`).

| Rôle | E-mail | Permissions principales |
|---|---|---|
| **Coordinateur** | `coordinateur@greenproject.sim` | Pilote global : projets, tâches, arbitrage des ambiguïtés, résolution des blocages, réinitialisation démo |
| **Financeur** (Direction régionale) | `financeur@greenproject.sim` | Tableau de bord, indicateurs, gestion des acteurs, décisions, blocages |
| **Commune** | `commune@greenproject.sim` | Mise à jour tâches, signalement/résolution blocages, décisions & accusés de réception |
| **Entreprise** | `entreprise@greenproject.sim` | Mise à jour tâches, signalement/résolution blocages, décisions |
| **Distributeur** | `distributeur@greenproject.sim` | Mise à jour tâches raccordement, signalement blocages, accusé de réception des décisions |

---

## 5. Les 3 scénarios de conflit obligatoires (Section 13)

Accessibles depuis la page **3 Scénarios de test** (`/scenarios`) :
1. **Conflit 1 — Ambiguïté de responsabilité** : la tâche *« Transmission du dossier technique complet (Al Idrissi) »* oppose Commune et Entreprise. Le coordinateur peut **arbitrer** et désigner un responsable unique.
2. **Conflit 2 — Tâche sans responsable** : la tâche *« Relance de la commune pour l'autorisation (Ibn Battouta) »* n'a aucun responsable, déclenchant une alerte et faisant baisser l'indicateur 1 sous 100 %.
3. **Conflit 3 — Décision non transmise et échéance dépassée** : la décision destinée au Distributeur sur le *Lycée Tariq Ibn Ziyad* est *En attente* et la tâche de raccordement associée est automatiquement détectée *En retard*.

---

## 6. Documentation des endpoints API

- `POST /api/auth/register` — Créer un compte
- `POST /api/auth/login` — Connexion JWT
- `GET /api/auth/me` — Profil connecté
- `GET /api/dashboard` — KPIs, graphiques, tâches urgentes, blocages, décisions, échéances, alertes
- `GET /api/analytics` — 3 indicateurs de performance (tâches attribuées, délai moyen blocages, respect des jalons)
- `GET /api/alerts` — Centre d'alertes filtrable
- `GET/POST/PUT/DELETE /api/projets` & `GET /api/projets/{id}`
- `GET/POST/PUT /api/acteurs` & `GET /api/acteurs/{id}`
- `GET/POST/PUT/DELETE /api/taches` & `POST /api/taches/{id}/arbitrer`
- `GET/POST/PUT /api/blocages` & `POST /api/blocages/{id}/resoudre`
- `GET/POST/PUT /api/decisions` & `POST /api/decisions/{id}/accuser-reception`
- `GET /api/audit` — Journal d'audit
- `GET /api/scenarios`, `POST /api/scenarios/reset-demo`, `POST /api/scenarios/{num}/recreer`

---

## 7. Tests automatisés

```bash
cd backend
python -m pytest -v
```
