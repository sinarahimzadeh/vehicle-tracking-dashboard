# Live Vehicle Tracking Dashboard (Belval / Esch-sur-Alzette)

A real-time digital-twin dashboard displaying simulated vehicles moving along road routes in **Belval / Esch-sur-Alzette, Luxembourg**, with live telemetry charts and simulation controls.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, React Leaflet (OpenStreetMap), Recharts
- **Backend:** Node.js, Express, TypeScript
- **Communication:** 1-second REST polling
- **Hosting:** GitHub Pages (Frontend) + Render (Backend)

## Project Structure

```text
vehicle-tracking-dashboard/
├── backend/       # Express + TypeScript simulation API
├── frontend/      # React + TypeScript + Vite dashboard
├── .github/       # GitHub Actions workflow for GitHub Pages
└── README.md
```

## Architecture & Design Decisions

- **1-Second REST Polling:** Chosen over WebSockets for simplicity, straightforward debugging in browser DevTools, and reliable compatibility with free-tier hosting (e.g., Render sleep/wake cycles). The frontend smoothly animates vehicle markers along their routes between 1-second updates.
- **Shared Simulation State:** The backend runs a single shared simulation instance. Global actions (`Start`, `Pause`, `Reset`, `Add Vehicle`, playback speed) affect the shared fleet, while selecting a vehicle to inspect its telemetry remains local to each browser tab.

## Local Setup

### 1. Backend
```bash
cd backend
npm install
npm run dev
```
Runs at `http://localhost:4000`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`.

## Known Limitations

- Simulation state is stored in memory and resets if the backend process restarts.
- Render's free tier spins down after inactivity; initial requests may take ~30–60 seconds to wake the server.
- Vehicle motion and traffic stops are synthetically generated rather than driven by live GPS/traffic feeds.
