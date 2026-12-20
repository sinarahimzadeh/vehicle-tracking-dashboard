export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteDefinition {
  id: string;
  name: string;
  color: string;
  waypoints: LatLng[];
}

export interface TelemetryPoint {
  time: string;
  speedKmh: number;
  distanceKm: number;
}

export interface VehicleState {
  id: string;
  name: string;
  routeId: string;
  routeName: string;
  color: string;
  lat: number;
  lng: number;
  headingDeg: number;
  speedKmh: number;
  distanceKm: number;
  status: 'moving' | 'stopped';
  history: TelemetryPoint[];
}

export interface SimulationSnapshot {
  running: boolean;
  speedMultiplier: number;
  simTimeSeconds: number;
  updatedAt: string;
  routes: RouteDefinition[];
  vehicles: VehicleState[];
}

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting';
