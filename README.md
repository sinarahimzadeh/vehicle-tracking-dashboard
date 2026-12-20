# Live Vehicle Tracking Dashboard (Belval / Esch-sur-Alzette)

A real-time digital-twin dashboard displaying simulated vehicles moving along road routes in **Belval / Esch-sur-Alzette, Luxembourg**, with live telemetry charts and simulation controls.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, React Leaflet (OpenStreetMap), Recharts
- **Backend:** Node.js, Express, TypeScript
- **Communication:** 1-second REST polling (`GET /api/simulation`)
- **Hosting:** GitHub Pages (Frontend) + Render (Backend)

## Project Structure

```text
vehicle-tracking-dashboard/
├── backend/                   # Express + TypeScript simulation API
│   └── src/
│       ├── index.ts           # HTTP server & REST endpoints
│       ├── routes.ts          # 5 Belval / Esch-sur-Alzette road loops
│       ├── simulation.ts      # Vehicle kinematics, stops, and history
│       ├── simulation.test.ts # Unit tests
│       └── types.ts
├── frontend/                  # React + TypeScript + Vite dashboard
│   └── src/
│       ├── components/
│       │   ├── TopBar.tsx       # Clock, status, Start/Pause/Reset, speed
│       │   ├── FleetSidebar.tsx # Fleet stats, vehicle list, Add Vehicle
│       │   ├── MapView.tsx      # Leaflet map + smooth marker animation
│       │   └── VehiclePanel.tsx # Selected car details + 2 live charts
│       ├── App.tsx
│       ├── App.css
│       ├── types.ts
│       └── useSimulation.ts     # 1-second REST polling & action helpers
├── .github/workflows/deploy.yml
├── render.yaml
└── README.md
```

## Architecture & Design Decisions

- **1-Second REST Polling over WebSockets:** Chosen for simplicity, transparent debugging in browser DevTools, and reliable compatibility with free-tier hosting (such as Render sleep/wake cycles). One `GET /api/simulation` response delivers the entire fleet snapshot every second, and the frontend smoothly interpolates each marker's coordinates between updates.
- **Shared Backend Simulation + Local Browser Selection:** The backend maintains one shared fleet simulation, so global controls (`Start`, `Pause`, `Reset`, `Add Vehicle`, playback speed) affect everyone viewing the dashboard. Vehicle selection remains local to each browser tab so multiple reviewers can inspect different cars independently.

## Local Setup

### 1. Backend
```bash
cd backend
npm install
npm run dev
```
Runs at `http://localhost:4000` (health check: `GET /api/health`).

Run unit tests:
```bash
cd backend
npm test
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`. To point at a custom API URL, set `VITE_API_URL` in `frontend/.env`.

## Deployment (Render + GitHub Pages)

1. **Backend (Render):** Create a new Web Service from this repo using `backend` as the root directory (or deploy via `render.yaml`), build command `npm install && npm run build`, start command `npm start`.
2. **Frontend (GitHub Pages):**
   - In your GitHub repo settings: **Settings → Pages → Source: GitHub Actions**.
   - Add a repository variable **Settings → Secrets and variables → Actions → Variables**: `VITE_API_URL` = your Render service URL (e.g. `https://your-backend.onrender.com`).
   - Push to `main` to trigger `.github/workflows/deploy.yml`.

## Known Limitations

- Simulation state is stored in memory and resets if the backend process restarts.
- Render's free tier spins down after inactivity; initial requests can take ~30–60 seconds to wake the server (the UI displays a connecting banner during wake-up).
- Vehicle motion and stops are synthetically generated along predefined Belval/Esch road loops rather than live GPS/traffic feeds.
