# Belval Fleet Monitor

**Live Dashboard:** https://sinarahimzadeh.github.io/vehicle-tracking-dashboard/ *(the Render free-tier backend may take ~30–60s to wake after inactivity)*

Five simulated cars drive along real streets around Belval and Esch-sur-Alzette, Luxembourg. Select a car on the map or in the fleet list to see its route, position, speed, and total distance travelled.

![Five cars on the map and two charts showing CAR-01 slowing down and accelerating through its first turn](docs/dashboard.png)

## Tech stack

- **Frontend:** React, TypeScript, Vite, MapLibre GL (OpenStreetMap vector tiles), Recharts — hosted on **GitHub Pages**
- **Backend:** Node.js, Express, TypeScript — hosted on **Render**
- **Communication:** 1-second REST polling (`GET /api/simulation`)

## Project structure

```text
vehicle-tracking-dashboard/
├── .github/workflows/deploy.yml   # Manual GitHub Pages build & deploy workflow
├── render.yaml                    # Render Blueprint for the backend web service
├── docs/dashboard.png             # Dashboard screenshot
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts               # Express server, CORS, 250 ms tick loop, REST endpoints
│       ├── simulation.ts          # SimulationEngine (fleet state, playback, speed, history)
│       ├── driving.ts             # Corner-aware speed limits and pre-turn yield stops
│       ├── routes.ts              # 5 Belval / Esch-sur-Alzette street loops
│       ├── types.ts               # Shared backend state and telemetry interfaces
│       └── simulation.test.ts     # Unit tests (11 tests via node:test)
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── main.tsx               # App entry point
        ├── App.tsx / App.css      # 3-panel dashboard layout and local vehicle selection
        ├── types.ts               # Frontend types matching the API snapshot
        ├── useSimulation.ts       # 1-second REST polling hook and control POST helpers
        ├── vehicleMotion.ts       # Smooth road-following interpolation between polls
        ├── mapStyle.ts            # MapLibre dark map style configuration
        └── components/
            ├── TopBar.tsx         # Clock, connection status, Start/Pause/Reset, speed, mode toggle
            ├── FleetSidebar.tsx   # Fleet stats, Add Vehicle button, clickable vehicle list
            ├── MapView.tsx        # MapLibre map, route polylines, follow/fit-all camera
            ├── VehicleMarker.tsx  # Animated directional car marker
            ├── CarGlyph.tsx       # Car SVG icon
            └── VehiclePanel.tsx   # Selected vehicle metrics + Live Speed & Distance charts
```

## How it works

The **Node.js backend** ticks the [simulation](backend/src/simulation.ts) every 250 ms, moving each vehicle along one of the five [Belval / Esch-sur-Alzette routes](backend/src/routes.ts) and recording per-second speed/distance history. In corner-aware mode, the [driving model](backend/src/driving.ts) looks ahead for bends and slows the car before sharp turns.

The **React frontend** renders the map with MapLibre and plots the [selected vehicle's charts](frontend/src/components/VehiclePanel.tsx) with Recharts.

Clicking **Start**, **Pause**, **Reset**, **Add vehicle**, or changing speed sends a `POST` request to the backend and updates the shared simulation for all connected viewers. Selecting a car stays local to your own browser tab.

### Why REST polling?

The [frontend hook](frontend/src/useSimulation.ts) polls the [Express API](backend/src/index.ts) once per second (`GET /api/simulation` initially to load routes, then `?routes=0` for lightweight updates).

For five vehicles, 1-second REST polling is straightforward to inspect in browser DevTools, easy to retry across Render free-tier sleep/wake cycles, and avoids WebSocket connection management. Between 1-second polls, [vehicleMotion.ts](frontend/src/vehicleMotion.ts) smoothly interpolates each marker along the road.

## Try the first turn

1. Turn on **Corner-aware speed**, click **Reset**, then **Follow CAR-01**.
2. Watch the speed chart: around 19 seconds in, the car takes its first corner at ~15 km/h and accelerates back to ~43 km/h on the next straight, while the distance curve steepens with speed.
3. Switch **Corner-aware speed** off and reset again to switch to repeating speed waves and timer-based stops.

| Control | What it does |
| --- | --- |
| Start / Pause | Resume or freeze the simulation. |
| 1× / 2× / 5× | Change how fast simulated time passes (or drag the 1×–5× slider). |
| Add vehicle | Spawn a new car onto an existing route. |
| Fit all routes | Stop following a car and frame the whole fleet. |

## Run locally (optional)

Use Node.js 22 or 24, npm, and a browser with WebGL 2.

Open two terminals in the project root:

**Terminal 1 — backend**
```sh
cd backend
npm ci
npm run dev
```

**Terminal 2 — frontend**
```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173/` (health check: `http://localhost:4000/api/health`). Set `VITE_API_URL` in `frontend/.env` to point at a different backend URL.

## Tests and builds

```sh
npm --prefix backend test
npm --prefix backend run build
npm --prefix frontend run build
```

## Deployment

1. Deploy `backend/` on Render using [render.yaml](render.yaml).
2. Set the GitHub repository variable `VITE_API_URL` to the Render service URL (without `/api`).
3. In GitHub **Settings → Pages**, choose **GitHub Actions** as the source, then run [Deploy Frontend to GitHub Pages](.github/workflows/deploy.yml) from the **Actions** tab.

## Limitations and map data

- Everyone connected to the same server shares playback controls, the vehicle fleet, and the driving mode (vehicle selection is per browser tab).
- Simulation state and chart history are stored in memory and reset when the server restarts; a sleeping Render free-tier instance may take ~30–60s to respond on first load.
- Speeds and stops are simulated—there is no live GPS or traffic feed.

The map uses [OpenStreetMap vector tiles](https://operations.osmfoundation.org/policies/vector/). Routes were prepared with [OSRM](https://project-osrm.org/) using data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL.
