# 2428240120-frontend

React + Vite frontend for the Express rental-car API.
Student NPM: **2428240120** (shown in the browser footer for practical screenshots).

## Run locally

From the repository root, start the API and MongoDB:

```powershell
npm start
```

In another terminal:

```powershell
npm run frontend:dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` to `http://localhost:3000/*`.

Seeded demo accounts:

- Admin: `admin` / `adminrahasia`
- Staff: `staf1` / `rahasia123`

Only administrators can delete vehicles. Staff and administrators can create and update vehicles. Listing and filtering are public.

The vehicle form stores branch location as a nested object (`lokasi.kota`), and the list can filter by branch city. The HTTP client is Axios; JWT is added to protected requests automatically.

## Production build

```powershell
npm run frontend:build
```

For a deployed API, set `VITE_API_URL` to its base URL (for example `https://api.example.com`) before building. Configure the hosting provider to serve `index.html` for SPA routes such as `/cars` and `/account`.

For local development, `frontend/.env` sets only the Vite proxy target (`BACKEND_URL`). Keep `JWT_SECRET` only in the backend `.env`. Never add it to a frontend `.env` or any `VITE_*` variable: Vite embeds those variables in the browser bundle.

Before publishing this folder as the `2428240120-frontend` GitHub repository, verify that `.env`, `node_modules/`, and `dist/` are excluded by `.gitignore`.
