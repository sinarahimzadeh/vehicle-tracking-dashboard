import type { RouteDefinition, VehicleState } from './types';

// Each poll can span several simulated seconds. Integrate their speeds to determine
// how much of the reported distance to travel at each animation frame.
export function motionCurve(previous: VehicleState, next: VehicleState) {
  const lastTime = previous.history.at(-1)?.time;
  const index = next.history.findIndex(sample => sample.time === lastTime);
  const middle = index < 0 ? [] : next.history.slice(index + 1, -1);
  const speeds = [previous.speedKmh, ...middle.map(sample => sample.speedKmh), next.speedKmh];
  const distance = [0];
  for (let i = 1; i < speeds.length; i++) {
    distance.push(distance[i - 1] + (speeds[i - 1] + speeds[i]) / 2);
  }

  return (t: number) => {
    const total = distance[distance.length - 1];
    if (total === 0 || t >= 1) return t;
    const frame = t * (speeds.length - 1);
    const i = Math.floor(frame);
    const fraction = frame - i;
    const speed = speeds[i] + (speeds[i + 1] - speeds[i]) * fraction;
    return (distance[i] + fraction * (speeds[i] + speed) / 2) / total;
  };
}

function pointOnLoop(route: RouteDefinition, distance: number): [number, number] {
  const { waypoints, cumulativeMeters } = route;
  const length = cumulativeMeters[cumulativeMeters.length - 1];
  const meters = ((distance % length) + length) % length;

  // Locate the segment using the exact same distances as the simulator.
  let low = 0;
  let high = waypoints.length - 1;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (cumulativeMeters[mid] <= meters) low = mid;
    else high = mid;
  }
  const fraction = (meters - cumulativeMeters[low]) / (cumulativeMeters[high] - cumulativeMeters[low]);
  const a = waypoints[low];
  const b = waypoints[high];
  return [a.lng + (b.lng - a.lng) * fraction, a.lat + (b.lat - a.lat) * fraction];
}

export function poseOnLoop(route: RouteDefinition, meters: number) {
  const position = pointOnLoop(route, meters);
  // A short chord smooths steering through tight bends and across the loop boundary.
  const before = pointOnLoop(route, meters - 4);
  const after = pointOnLoop(route, meters + 4);
  const east = (after[0] - before[0]) * Math.cos(position[1] * Math.PI / 180);
  const north = after[1] - before[1];
  return { position, angle: Math.atan2(east, north) * 180 / Math.PI };
}
