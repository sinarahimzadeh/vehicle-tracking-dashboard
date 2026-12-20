import { ROUTES } from './routes.js';
import { LatLng, RouteDefinition, SimulationSnapshot, TelemetryPoint, VehicleState } from './types.js';

const EARTH_RADIUS_M = 6_371_000;
const MAX_HISTORY_POINTS = 60;

const VEHICLE_COLORS = [
  '#38bdf8',
  '#a78bfa',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#f97316',
  '#22d3ee',
  '#e879f9',
];

interface PrecomputedRoute {
  definition: RouteDefinition;
  cumulativeMeters: number[];
  totalMeters: number;
}

interface InternalVehicle {
  id: string;
  name: string;
  routeIndex: number;
  color: string;
  routeProgressM: number;
  totalDistanceM: number;
  cruisingSpeedMs: number;
  currentSpeedMs: number;
  stopRemainingS: number;
  timeUntilNextStopS: number;
  phaseOffset: number;
  history: TelemetryPoint[];
  lastSampleSimTimeS: number;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingDegrees(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function precomputeRoute(definition: RouteDefinition): PrecomputedRoute {
  const cumulativeMeters: number[] = [0];
  let totalMeters = 0;

  for (let i = 1; i < definition.waypoints.length; i++) {
    totalMeters += haversineMeters(definition.waypoints[i - 1], definition.waypoints[i]);
    cumulativeMeters.push(totalMeters);
  }

  return { definition, cumulativeMeters, totalMeters };
}

function sampleRoutePosition(
  route: PrecomputedRoute,
  distanceM: number
): { lat: number; lng: number; headingDeg: number } {
  const { waypoints } = route.definition;
  const wrapped = ((distanceM % route.totalMeters) + route.totalMeters) % route.totalMeters;

  for (let i = 1; i < route.cumulativeMeters.length; i++) {
    const segStart = route.cumulativeMeters[i - 1];
    const segEnd = route.cumulativeMeters[i];
    if (wrapped <= segEnd || i === route.cumulativeMeters.length - 1) {
      const segLen = Math.max(segEnd - segStart, 0.001);
      const t = Math.min(Math.max((wrapped - segStart) / segLen, 0), 1);
      const p1 = waypoints[i - 1];
      const p2 = waypoints[i];
      return {
        lat: p1.lat + (p2.lat - p1.lat) * t,
        lng: p1.lng + (p2.lng - p1.lng) * t,
        headingDeg: bearingDegrees(p1, p2),
      };
    }
  }

  return {
    lat: waypoints[0].lat,
    lng: waypoints[0].lng,
    headingDeg: bearingDegrees(waypoints[0], waypoints[1]),
  };
}

export function formatSimClock(totalSeconds: number): string {
  const secs = Math.floor(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export class SimulationEngine {
  private readonly routes: PrecomputedRoute[];
  private vehicles: InternalVehicle[] = [];
  private running = true;
  private speedMultiplier = 1;
  private simTimeSeconds = 0;
  private nextVehicleNumber = 1;

  constructor(routeDefs: RouteDefinition[] = ROUTES) {
    this.routes = routeDefs.map(precomputeRoute);
    this.reset();
  }

  start(): void {
    this.running = true;
  }

  pause(): void {
    this.running = false;
  }

  setSpeedMultiplier(multiplier: number): void {
    if (!Number.isFinite(multiplier)) return;
    this.speedMultiplier = Math.min(Math.max(multiplier, 0.5), 10);
  }

  reset(): void {
    this.running = true;
    this.speedMultiplier = 1;
    this.simTimeSeconds = 0;
    this.vehicles = [];
    this.nextVehicleNumber = 1;

    // Initialize 5 vehicles spread across the 5 Belval / Esch-sur-Alzette routes.
    for (let i = 0; i < 5; i++) {
      this.spawnVehicle(i, (i * 0.18) % 1);
    }
  }

  addVehicle(): VehicleState {
    const routeIndex = (this.nextVehicleNumber - 1) % this.routes.length;
    const progressRatio = ((this.nextVehicleNumber - 1) * 0.23) % 1;
    const vehicle = this.spawnVehicle(routeIndex, progressRatio);
    return this.toVehicleState(vehicle);
  }

  private spawnVehicle(routeIndex: number, initialProgressRatio: number): InternalVehicle {
    const num = this.nextVehicleNumber++;
    const id = `CAR-${String(num).padStart(2, '0')}`;
    const route = this.routes[routeIndex];
    const cruisingSpeedKmh = 34 + ((num * 5) % 18); // 34..51 km/h urban speed
    const cruisingSpeedMs = cruisingSpeedKmh / 3.6;

    const vehicle: InternalVehicle = {
      id,
      name: `Vehicle ${String(num).padStart(2, '0')}`,
      routeIndex,
      color: VEHICLE_COLORS[(num - 1) % VEHICLE_COLORS.length],
      routeProgressM: route.totalMeters * initialProgressRatio,
      totalDistanceM: 0,
      cruisingSpeedMs,
      currentSpeedMs: cruisingSpeedMs,
      stopRemainingS: 0,
      timeUntilNextStopS: 18 + ((num * 7) % 16),
      phaseOffset: num * 1.3,
      history: [
        {
          time: formatSimClock(this.simTimeSeconds),
          speedKmh: Math.round(cruisingSpeedKmh * 10) / 10,
          distanceKm: 0,
        },
      ],
      lastSampleSimTimeS: this.simTimeSeconds,
    };

    this.vehicles.push(vehicle);
    return vehicle;
  }

  step(realDeltaSeconds: number): void {
    if (!this.running || realDeltaSeconds <= 0) return;

    const dt = realDeltaSeconds * this.speedMultiplier;
    this.simTimeSeconds += dt;

    for (const v of this.vehicles) {
      const route = this.routes[v.routeIndex];

      if (v.stopRemainingS > 0) {
        v.stopRemainingS = Math.max(0, v.stopRemainingS - dt);
        v.currentSpeedMs = Math.max(0, v.currentSpeedMs - 9 * dt);
      } else {
        v.timeUntilNextStopS -= dt;
        if (v.timeUntilNextStopS <= 0) {
          v.stopRemainingS = 2.5 + (v.phaseOffset % 2);
          v.timeUntilNextStopS = 22 + ((v.phaseOffset * 5) % 18);
        } else {
          // Gentle urban speed variation around cruising speed
          const wave = Math.sin(this.simTimeSeconds * 0.35 + v.phaseOffset) * 2.2;
          const targetSpeedMs = Math.max(4.5, v.cruisingSpeedMs + wave);
          const accel = targetSpeedMs > v.currentSpeedMs ? 4.5 : 5.5;
          const diff = targetSpeedMs - v.currentSpeedMs;
          const deltaV = Math.sign(diff) * Math.min(Math.abs(diff), accel * dt);
          v.currentSpeedMs += deltaV;
        }
      }

      const movedM = v.currentSpeedMs * dt;
      v.routeProgressM = (v.routeProgressM + movedM) % route.totalMeters;
      v.totalDistanceM += movedM;

      // Record one telemetry sample per simulated second (or at least every 1s)
      if (this.simTimeSeconds - v.lastSampleSimTimeS >= 1) {
        v.lastSampleSimTimeS = this.simTimeSeconds;
        v.history.push({
          time: formatSimClock(this.simTimeSeconds),
          speedKmh: Math.round(v.currentSpeedMs * 3.6 * 10) / 10,
          distanceKm: Math.round((v.totalDistanceM / 1000) * 1000) / 1000,
        });
        if (v.history.length > MAX_HISTORY_POINTS) {
          v.history.shift();
        }
      }
    }
  }

  private toVehicleState(v: InternalVehicle): VehicleState {
    const route = this.routes[v.routeIndex];
    const pos = sampleRoutePosition(route, v.routeProgressM);
    const speedKmh = Math.round(v.currentSpeedMs * 3.6 * 10) / 10;

    return {
      id: v.id,
      name: v.name,
      routeId: route.definition.id,
      routeName: route.definition.name,
      color: v.color,
      lat: Number(pos.lat.toFixed(6)),
      lng: Number(pos.lng.toFixed(6)),
      headingDeg: Math.round(pos.headingDeg),
      speedKmh,
      distanceKm: Math.round((v.totalDistanceM / 1000) * 1000) / 1000,
      status: speedKmh < 1.5 ? 'stopped' : 'moving',
      history: v.history,
    };
  }

  getSnapshot(): SimulationSnapshot {
    return {
      running: this.running,
      speedMultiplier: this.speedMultiplier,
      simTimeSeconds: Math.floor(this.simTimeSeconds),
      updatedAt: new Date().toISOString(),
      routes: this.routes.map((r) => r.definition),
      vehicles: this.vehicles.map((v) => this.toVehicleState(v)),
    };
  }
}
