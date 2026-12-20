# Belval Fleet Monitor

Five simulated cars drive along real streets around Belval and Esch-sur-Alzette, Luxembourg. Select a car on the map or in the fleet list to see its route, position, speed and total distance travelled.

![Five cars on the map and two charts showing CAR-01 slowing down and accelerating through its first turn](docs/dashboard.png)

## Run locally

Use Node.js 22 or 24, npm and a browser with WebGL 2. The map needs internet access. No API key or database is required.

Open two terminals in the project root and leave both running.

**Terminal 1 — simulation server**

```sh
cd backend
npm ci
npm run dev
```

**Terminal 2 — dashboard**

```sh
cd frontend
npm ci
npm run dev
```

Open [the dashboard](http://localhost:5173/). If it stays on “Connecting”, check [the server status](http://localhost:4000/api/health).

## Try the first turn

1. Turn on **Corner-aware speed**, click **Reset**, then **Follow CAR-01**.
2. Watch the speed chart. Around 19 seconds in, the car takes its first corner at about 15 km/h. It returns to 43 km/h on the next straight. The distance line gets steeper as the car speeds up.
3. Switch **Corner-aware speed** off and reset again. The car now varies its speed in a repeating pattern and stops on a timer.

Switching modes preserves the trip history. **Reset** clears it and restarts the five original cars at 1× in the selected mode.

| Control | What it does |
| --- | --- |
| Start / Pause | Resume or freeze the simulation. |
| 1× / 2× / 5× | Change how fast simulated time passes. |
| Add vehicle | Put another car on an existing route. |
| Fit all routes | Stop following a car and show the whole fleet. |

## How it works

The **Node.js backend** runs the [simulation](backend/src/simulation.ts) every 250 milliseconds. It calculates how far each car has moved along a [saved route](backend/src/routes.ts). In corner-aware mode, the [driving model](backend/src/driving.ts) looks ahead for bends and slows the car before it turns.

The **React frontend** uses MapLibre to display the cars and Recharts to plot the [selected car’s speed and distance](frontend/src/components/VehiclePanel.tsx). Both the frontend and backend use TypeScript.

Clicking **Pause** sends `POST /api/simulation/pause` to the server. It freezes the clock for everyone. Selecting a car only changes your own view.

### Why REST polling?

The [browser](frontend/src/useSimulation.ts) calls the [Express API](backend/src/index.ts) once a second. The first request, `GET /api/simulation`, includes the routes. Later polls use `?routes=0` to skip that data.

For five cars, polling is easy to debug and retry. One update per second is enough because the [animation](frontend/src/vehicleMotion.ts) uses the recorded speeds to move each car smoothly along the road between updates.

## Tests and builds

After installing dependencies, run these from the project root.

```sh
npm --prefix backend test
npm --prefix backend run build
npm --prefix frontend run build
```

## Deployment

1. Deploy the backend on Render using [render.yaml](render.yaml).
2. Set the GitHub repository variable `VITE_API_URL` to the Render service URL without `/api`.
3. Choose GitHub Actions as the Pages source. In the Actions tab, manually run [Deploy Frontend to GitHub Pages](.github/workflows/deploy.yml).

For a different local server, set `VITE_API_URL` in `frontend/.env` and restart Vite.

## Limitations and map data

- Everyone connected to the same server shares the playback controls, fleet and driving mode.
- The server keeps trips in memory. Restarting it clears the history. A sleeping Render service may take a moment to respond.
- Speeds and stops are simulated. The dashboard has no live GPS or traffic feed.

The map uses [OpenStreetMap vector tiles](https://operations.osmfoundation.org/policies/vector/). The routes were prepared with [OSRM](https://project-osrm.org/) using data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL.
