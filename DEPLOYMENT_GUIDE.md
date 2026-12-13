# CitySphere deployment guide

## What's included

- React + Vite frontend (`npm run build`)
- Express + PostgreSQL backend (`citysphere-backend`)
- FastAPI complaint advisory service (`citysphere-ai`)
- Weather & Solar page using Open-Meteo (no API key required for the free non-commercial endpoint)

## 1. Frontend

1. In the project root, copy `.env.example` to `.env`.
2. Set `VITE_API_BASE_URL` to the public URL of your Express backend plus `/api`, for example `https://YOUR-BACKEND.example.com/api`.
3. Run `npm install` and `npm run build`.
4. Deploy the `dist` folder to a static host such as Vercel, Netlify or Render Static Sites.

The Vite build reads `VITE_API_BASE_URL` at build time. Set it in your hosting provider's environment-variable settings before building.

## 2. PostgreSQL + Express backend

1. Create a PostgreSQL database with your hosting provider.
2. Run `citysphere-backend/database/schema.sql` against that database once.
3. Deploy the `citysphere-backend` folder as a Node web service.
4. Set `DATABASE_URL` to the provider's connection string, `DB_SSL=true` when required by the provider, `AI_SERVICE_URL` to the public AI service URL, and `PORT` if your host requires it.
5. The backend health endpoint is `/api/health`.

For local development, copy `citysphere-backend/.env.example` to `citysphere-backend/.env` and fill in your own values.

## 3. Python advisory service

1. Deploy `citysphere-ai` as a Python web service.
2. Install with `pip install -r requirements.txt`.
3. Start with `uvicorn main:app --host 0.0.0.0 --port $PORT`.
4. Set the backend's `AI_SERVICE_URL` to this service's public base URL (without `/analyze-complaint`).

The AI service health endpoint is `/health`.

## 4. Local development

- Frontend: `npm install` then `npm run dev`
- Backend: `cd citysphere-backend`, `npm install`, configure `.env`, then `npm start`
- AI service: `cd citysphere-ai`, create a virtual environment, `pip install -r requirements.txt`, then `uvicorn main:app --reload --port 8000`

## 5. Before public launch

- Never upload `.env` files. Use the `.env.example` templates and configure secrets in the hosting provider.
- Configure CORS to allow only your deployed frontend domain before handling public traffic.
- Add authentication/authorization before treating the demo citizen/admin roles as real accounts. The current role switcher is a prototype demo control, not production authentication.
- Review database backups, rate limits, input validation, image upload storage and privacy policy.
- The weather/solar estimates are advisory only. They are not official weather alerts or guaranteed PV production forecasts.
- Open-Meteo's free API is intended for non-commercial use and requires attribution. Check its current terms before commercial deployment.

## Important current project note

The frontend's issue, report, confirmation and admin workflows call the Express API. Mobility alerts and emergency directory content are currently seeded in browser local storage. Add production APIs and persistent storage for those datasets before using them as live municipal records.
