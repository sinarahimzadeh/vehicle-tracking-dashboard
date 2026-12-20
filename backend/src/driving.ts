// Simulation parameters in metres and seconds. These are tuning values, not posted limits.
export const ACCELERATION = 1.7;
export const BRAKING = 2.4;
const LATERAL_ACCELERATION = 2.2;
const HEADING_SPAN_M = 12;
const TURN_MARGIN_M = 6;
const MAX_CRUISE_MS = 50 / 3.6;
const MIN_TURN_MS = 12 / 3.6;
const LOOKAHEAD_M = MAX_CRUISE_MS ** 2 / (2 * BRAKING) + TURN_MARGIN_M;

export interface DrivingProfile {
  speedLimitMs: (progressM: number) => number;
  nextStopDistanceM: (progressM: number) => number;
}

/** Sample at uniform distances. A roundabout may have far more waypoints than a long street. */
export function buildDrivingProfile(
  lengthM: number,
  bearingBetween: (fromM: number, toM: number) => number
): DrivingProfile {
  const count = Math.ceil(lengthM / 2);
  const spacing = lengthM / count;
  const span = Math.min(HEADING_SPAN_M, lengthM / 8);
  const turns = Array.from({ length: count }, (_, i) => {
    const d = i * spacing;
    const incoming = bearingBetween(d - span, d);
    const outgoing = bearingBetween(d, d + span);
    // Shortest angular difference, including turns across compass north.
    return Math.abs(((outgoing - incoming + 540) % 360) - 180);
  });

  // Radius ≈ arc length / angle in radians. A smaller radius lowers the corner speed.
  const limitsSquared = turns.map(degrees => {
    if (degrees === 0) return MAX_CRUISE_MS ** 2;
    const radiusM = span / (degrees * Math.PI / 180);
    return Math.max(MIN_TURN_MS ** 2, LATERAL_ACCELERATION * radiusM);
  });

  // Occasional simulated yields just before distinct sharp turns.
  const stops: number[] = [];
  turns.forEach((angle, i) => {
    if (angle >= 65 && angle > turns[(i + count - 1) % count] && angle >= turns[(i + 1) % count]) {
      stops.push(i * spacing - 8);
    }
  });

  return {
    speedLimitMs(progressM) {
      // v² = v_corner² + 2 * braking * distance. Check all bends in braking range,
      // including the start of the next lap, and hold the limit through each bend.
      let squared = MAX_CRUISE_MS ** 2;
      const first = Math.ceil((progressM - TURN_MARGIN_M) / spacing);
      const last = Math.floor((progressM + LOOKAHEAD_M) / spacing);
      for (let i = first; i <= last; i++) {
        const d = Math.max(0, i * spacing - progressM - TURN_MARGIN_M);
        const limit = limitsSquared[((i % count) + count) % count];
        squared = Math.min(squared, limit + 2 * BRAKING * d);
      }
      return Math.sqrt(squared);
    },

    nextStopDistanceM(progressM) {
      // Leave at least 600 m of uninterrupted driving between simulated stops.
      let nearest = Infinity;
      for (const stop of stops) {
        const delta = stop - progressM;
        nearest = Math.min(nearest, delta + Math.ceil((600 - delta) / lengthM) * lengthM);
      }
      return nearest;
    },
  };
}
