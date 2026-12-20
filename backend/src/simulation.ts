import { ACCELERATION, BRAKING, buildDrivingProfile, DrivingProfile } from './driving.js';
import { ROUTES } from './routes.js';
import { LatLng, RouteDefinition, SimulationSnapshot, TelemetryPoint, VehicleState } from './types.js';

const EARTH_RADIUS_M = 6_371_000;
const MAX_HISTORY_POINTS = 60;

const EXTRA_COLORS = ['#ff914f', '#4ae1fa', '#f593f2'];

interface RouteGeometry {
  definition: RouteDefinition;
  cumulativeMeters: number[];
  totalMeters: number;
}

interface PrecomputedRoute extends RouteGeometry {
  driving: DrivingProfile;
}

type SpeedModel =
  | { kind: 'corner'; cruisingSpeedMs: number; distanceToStopM: number }
  | { kind: 'classic'; cruisingSpeedMs: number; timeUntilNextStopS: number; phaseOffset: number };

interface InternalVehicle {
  id: string;
  number: number;
  name: string;
  routeIndex: number;
  color: string;
  routeProgressM: number;
  totalDistanceM: number;
  model: SpeedModel;
  currentSpeedMs: number;
  stopRemainingS: number;
  history: TelemetryPoint[];
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function speedKmh(metresPerSecond: number): number {
  return Math.round(metresPerSecond * 3.6 * 10) / 10;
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

  const geometry = { definition, cumulativeMeters, totalMeters };
  const driving = buildDrivingProfile(totalMeters, (from, to) =>
    bearingDegrees(sampleRoutePosition(geometry, from), sampleRoutePosition(geometry, to))
  );
  return { ...geometry, driving };
}

function sampleRoutePosition(
  route: RouteGeometry,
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
  private cornerAwareSpeed = true;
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

  setCornerAwareSpeed(enabled: boolean): void {
    if (this.cornerAwareSpeed === enabled) return;
    this.cornerAwareSpeed = enabled;
    for (const v of this.vehicles) {
      // Discard the old model's planned stop without moving or restarting the car.
      v.model = this.createSpeedModel(v.number, this.routes[v.routeIndex], v.routeProgressM);
      v.stopRemainingS = 0;
    }
  }

  private createSpeedModel(num: number, route: PrecomputedRoute, progressM: number): SpeedModel {
    if (this.cornerAwareSpeed) {
      return {
        kind: 'corner',
        cruisingSpeedMs: (38 + ((num * 5) % 13)) / 3.6,
        distanceToStopM: route.driving.nextStopDistanceM(progressM),
      };
    }
    return {
      kind: 'classic',
      cruisingSpeedMs: (34 + ((num * 5) % 18)) / 3.6,
      timeUntilNextStopS: 18 + ((num * 7) % 16),
      phaseOffset: num * 1.3,
    };
  }

  reset(): void {
    this.running = true;
    this.speedMultiplier = 1;
    this.simTimeSeconds = 0;
    this.vehicles = [];
    this.nextVehicleNumber = 1;

    // Initialize 5 vehicles spread across the 5 Belval / Esch-sur-Alzette routes.
    for (let i = 0; i < 5; i++) {
      this.spawnVehicle(i % this.routes.length, (i * 0.18) % 1);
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
    const routeProgressM = route.totalMeters * initialProgressRatio;
    const model = this.createSpeedModel(num, route, routeProgressM);
    const currentSpeedMs = model.kind === 'corner'
      ? Math.min(model.cruisingSpeedMs, route.driving.speedLimitMs(routeProgressM))
      : model.cruisingSpeedMs;

    const vehicle: InternalVehicle = {
      id,
      number: num,
      name: `Vehicle ${String(num).padStart(2, '0')}`,
      routeIndex,
      color: num <= this.routes.length
        ? route.definition.color
        : EXTRA_COLORS[(num - 1 - this.routes.length) % EXTRA_COLORS.length],
      routeProgressM,
      totalDistanceM: 0,
      model,
      currentSpeedMs,
      stopRemainingS: 0,
      history: [
        {
          time: formatSimClock(this.simTimeSeconds),
          speedKmh: speedKmh(currentSpeedMs),
          distanceKm: 0,
        },
      ],
    };

    this.vehicles.push(vehicle);
    return vehicle;
  }

  step(realDeltaSeconds: number): void {
    if (!this.running || !Number.isFinite(realDeltaSeconds) || realDeltaSeconds <= 0) return;

    // Corner-aware driving resolves bends in small steps. Classic driving keeps
    // the original single scaled physics update per 250 ms server tick.
    const tick = this.cornerAwareSpeed ? 0.25 : 0.25 * this.speedMultiplier;
    let remaining = realDeltaSeconds * this.speedMultiplier;
    while (remaining > 0) {
      const dt = Math.min(remaining, tick);
      const before = Math.floor(this.simTimeSeconds);
      this.simTimeSeconds += dt;
      remaining -= dt;
      for (const v of this.vehicles) {
        this.advance(v, dt);
        if (Math.floor(this.simTimeSeconds) !== before) {
          v.history.push({
            time: formatSimClock(this.simTimeSeconds),
            speedKmh: speedKmh(v.currentSpeedMs),
            distanceKm: Math.round(v.totalDistanceM) / 1000,
          });
          if (v.history.length > MAX_HISTORY_POINTS) v.history.shift();
        }
      }
    }
  }

  private advance(v: InternalVehicle, dt: number): void {
    const route = this.routes[v.routeIndex];
    const movedM = v.model.kind === 'classic'
      ? this.driveClassic(v, v.model, dt)
      : this.driveCorners(v, v.model, route, dt);
    v.routeProgressM = (v.routeProgressM + movedM) % route.totalMeters;
    v.totalDistanceM += movedM;
  }

  private driveClassic(v: InternalVehicle, model: Extract<SpeedModel, { kind: 'classic' }>, dt: number) {
    if (v.stopRemainingS > 0) {
      v.stopRemainingS = Math.max(0, v.stopRemainingS - dt);
      v.currentSpeedMs = Math.max(0, v.currentSpeedMs - 9 * dt);
    } else {
      model.timeUntilNextStopS -= dt;
      if (model.timeUntilNextStopS <= 0) {
        v.stopRemainingS = 2.5 + (model.phaseOffset % 2);
        model.timeUntilNextStopS = 22 + ((model.phaseOffset * 5) % 18);
      } else {
        const wave = Math.sin(this.simTimeSeconds * 0.35 + model.phaseOffset) * 2.2;
        const target = Math.max(4.5, model.cruisingSpeedMs + wave);
        const change = target - v.currentSpeedMs;
        v.currentSpeedMs += Math.max(-5.5 * dt, Math.min(change, 4.5 * dt));
      }
    }
    return v.currentSpeedMs * dt;
  }

  private driveCorners(
    v: InternalVehicle, model: Extract<SpeedModel, { kind: 'corner' }>, route: PrecomputedRoute, dt: number
  ) {
    if (v.stopRemainingS > 0) {
      v.stopRemainingS = Math.max(0, v.stopRemainingS - dt);
      return 0;
    }
    const speed = v.currentSpeedMs;
    const bendLimit = route.driving.speedLimitMs(v.routeProgressM + speed * dt);
    const stopLimit = Math.max(0, Math.sqrt(2 * BRAKING * model.distanceToStopM) - BRAKING * dt);
    const target = Math.min(model.cruisingSpeedMs, bendLimit, stopLimit);
    // Ease off the accelerator as the vehicle approaches its own cruising speed.
    const acceleration = ACCELERATION * Math.max(0, 1 - (speed / model.cruisingSpeedMs) ** 4);
    v.currentSpeedMs = Math.max(speed - BRAKING * dt, Math.min(target, speed + acceleration * dt));

    // Integrate using the average speed over the tick, including when braking.
    const movedM = Math.min(model.distanceToStopM, (speed + v.currentSpeedMs) * dt / 2);
    model.distanceToStopM -= movedM;
    if (v.currentSpeedMs === 0) {
      v.stopRemainingS = 2.5;
      model.distanceToStopM = route.driving.nextStopDistanceM(v.routeProgressM + movedM);
    }
    return movedM;
  }

  private toVehicleState(v: InternalVehicle): VehicleState {
    const route = this.routes[v.routeIndex];
    const pos = sampleRoutePosition(route, v.routeProgressM);
    const speed = speedKmh(v.currentSpeedMs);

    return {
      id: v.id,
      name: v.name,
      routeId: route.definition.id,
      routeName: route.definition.name,
      routeProgressM: v.routeProgressM,
      color: v.color,
      lat: Number(pos.lat.toFixed(6)),
      lng: Number(pos.lng.toFixed(6)),
      headingDeg: Math.round(pos.headingDeg),
      speedKmh: speed,
      distanceKm: Math.round((v.totalDistanceM / 1000) * 1000) / 1000,
      status: speed < 1.5 ? 'stopped' : 'moving',
      history: v.history,
    };
  }

  getSnapshot(includeRoutes = true): SimulationSnapshot {
    return {
      running: this.running,
      cornerAwareSpeed: this.cornerAwareSpeed,
      speedMultiplier: this.speedMultiplier,
      simTimeSeconds: Math.floor(this.simTimeSeconds),
      updatedAt: new Date().toISOString(),
      routes: includeRoutes
        ? this.routes.map(({ definition, cumulativeMeters }) => ({ ...definition, cumulativeMeters }))
        : [],
      vehicles: this.vehicles.map((v) => this.toVehicleState(v)),
    };
  }
}
