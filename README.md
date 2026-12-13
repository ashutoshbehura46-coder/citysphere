# CitySphere

CitySphere is a citizen-first smart-city coordination prototype, with issue reporting, map-based civic issue tracking, an admin workflow, environmental hotspots, mobility and emergency information, and a new Weather & Solar intelligence page.

## Project structure

- `src/` — React + TypeScript + Vite frontend
- `citysphere-backend/` — Express API and PostgreSQL integration
- `citysphere-ai/` — FastAPI rule-based complaint advisory service
- `citysphere-backend/database/schema.sql` — PostgreSQL schema
- `DEPLOYMENT_GUIDE.md` — deployment steps and production checklist

## Run locally

### Frontend

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

### Backend

```bash
cd citysphere-backend
npm install
```

Copy `.env.example` to `.env`, configure PostgreSQL credentials, run `database/schema.sql` against the database, then run:

```bash
npm start
```

### AI advisory service

```bash
cd citysphere-ai
python -m venv .venv
```

Activate the environment, install dependencies, and start the API:

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Weather & Solar

The Weather & Solar page uses Open-Meteo forecast data for selected Odisha cities or browser geolocation. It displays current weather, a seven-day forecast, solar radiation, a configurable indicative PV output estimate, and rule-based civic planning advisories. No API key is required for the free non-commercial Open-Meteo endpoint. Attribution is included in the page.

## Notes

This is a hackathon/demo prototype. The citizen/admin role selector is not production authentication. Mobility alerts and emergency directory entries are demo data stored in the browser. Review `DEPLOYMENT_GUIDE.md` before public deployment.
