import assert from 'node:assert/strict';
import test from 'node:test';
import { ACCELERATION, BRAKING, buildDrivingProfile } from './driving.js';
import { SimulationEngine } from './simulation.js';

test('all five loops stay in the Belval / Esch area and close without a jump', () => {
  const engine = new SimulationEngine();
  const { routes, vehicles } = engine.getSnapshot();
  for (const { id, waypoints, cumulativeMeters } of routes) {
    assert.deepEqual(waypoints[0], waypoints.at(-1), id);
    assert.equal(cumulativeMeters.length, waypoints.length);
    for (const [i, { lat, lng }] of waypoints.entries()) {
      assert.ok(lat >= 49.48 && lat <= 49.52 && lng >= 5.93 && lng <= 6.00, id);
      if (i) assert.ok(cumulativeMeters[i] > cumulativeMeters[i - 1], id);
    }
  }
  assert.ok(routes.some(r => r.waypoints.some(p =>
    Math.abs(p.lat - 49.50484) < 0.002 && Math.abs(p.lng - 5.94821) < 0.003
  )), 'a loop should reach the university campus');
  assert.deepEqual(engine.getSnapshot(false).routes, []);
  assert.deepEqual(engine.getSnapshot(false).vehicles, vehicles);
});

test('initializes with 5 vehicles in running state at 1x speed', () => {
  const engine = new SimulationEngine();
  const snap = engine.getSnapshot();

  assert.equal(snap.running, true);
  assert.equal(snap.cornerAwareSpeed, true);
  assert.equal(snap.speedMultiplier, 1);
  assert.equal(snap.vehicles.length, 5);
  assert.equal(snap.routes.length, 5);
});

test('switching speed models preserves the fleet, pause state, history, clock and playback speed', () => {
  const engine = new SimulationEngine();
  engine.step(19);
  engine.addVehicle();
  engine.setSpeedMultiplier(2);
  engine.pause();
  const before = structuredClone(engine.getSnapshot(false));
  engine.setCornerAwareSpeed(false);
  engine.step(1);
  const off = engine.getSnapshot(false);
  assert.equal(off.cornerAwareSpeed, false);
  assert.equal(off.running, false);
  assert.equal(off.speedMultiplier, 2);
  assert.equal(off.simTimeSeconds, before.simTimeSeconds);
  assert.deepEqual(off.vehicles, before.vehicles);

  engine.start();
  engine.step(1);
  const moving = structuredClone(engine.getSnapshot(false));
  assert.ok(moving.vehicles[0].speedKmh > before.vehicles[0].speedKmh);
  engine.setCornerAwareSpeed(true);
  assert.deepEqual(engine.getSnapshot(false).vehicles, moving.vehicles);
  assert.equal(engine.getSnapshot(false).cornerAwareSpeed, true);
});

test('classic mode survives reset and restores the original speed wave and timed stops', () => {
  const engine = new SimulationEngine();
  engine.setCornerAwareSpeed(false);
  engine.reset();
  const car = () => engine.getSnapshot(false).vehicles[0];
  assert.equal(engine.getSnapshot(false).cornerAwareSpeed, false);
  assert.equal(car().speedKmh, 39);
  assert.equal(engine.addVehicle().speedKmh, 46);
  engine.step(19);
  assert.equal(car().speedKmh, 46.9);
  engine.step(8);
  assert.equal(car().speedKmh, 0);
  engine.step(5);
  assert.equal(car().speedKmh, 38.5);

  engine.setCornerAwareSpeed(true);
  engine.reset();
  engine.step(19);
  assert.ok(car().speedKmh < 20);
});

test('advances vehicles when running and freezes when paused', () => {
  const engine = new SimulationEngine();
  const before = engine.getSnapshot().vehicles[0];

  engine.step(2);
  const afterRun = engine.getSnapshot().vehicles[0];
  assert.ok(afterRun.distanceKm > before.distanceKm);

  engine.pause();
  engine.step(2);
  const afterPause = engine.getSnapshot().vehicles[0];
  assert.equal(afterPause.distanceKm, afterRun.distanceKm);
  assert.equal(afterPause.lat, afterRun.lat);
  assert.equal(afterPause.lng, afterRun.lng);
});

test('speedMultiplier scales simulated distance covered', () => {
  const slow = new SimulationEngine();
  const fast = new SimulationEngine();

  fast.setSpeedMultiplier(5);
  slow.step(1);
  fast.step(1);

  const slowDist = slow.getSnapshot().vehicles[0].distanceKm;
  const fastDist = fast.getSnapshot().vehicles[0].distanceKm;
  assert.ok(fastDist > slowDist * 3);
});

test('addVehicle spawns a new vehicle and reset restores initial 5', () => {
  const engine = new SimulationEngine();
  const added = engine.addVehicle();

  assert.equal(added.id, 'CAR-06');
  assert.equal(engine.getSnapshot().vehicles.length, 6);

  engine.step(3);
  engine.reset();

  const resetSnap = engine.getSnapshot();
  assert.equal(resetSnap.vehicles.length, 5);
  assert.equal(resetSnap.simTimeSeconds, 0);
  assert.equal(resetSnap.speedMultiplier, 1);
});

test('sharper bends have lower limits and braking works across the loop boundary', () => {
  const profile = (angle: number) => buildDrivingProfile(400, (from, to) => {
    const midpoint = ((from + to) / 2 + 400) % 400;
    return midpoint < 200 ? 1 : (1 + angle + 360) % 360;
  });
  const sharp = profile(90);
  assert.ok(sharp.speedLimitMs(0) < profile(30).speedLimitMs(0));
  assert.ok(sharp.speedLimitMs(0) < sharp.speedLimitMs(380));
  assert.ok(sharp.speedLimitMs(380) < sharp.speedLimitMs(300));
  assert.equal(profile(-2).speedLimitMs(0), profile(0).speedLimitMs(0), '359 to 1 degrees stays gentle');
});

test('CAR-01 brakes before the first campus corner and recovers on the straight', () => {
  const engine = new SimulationEngine();
  const car = () => engine.getSnapshot(false).vehicles[0];
  const cruise = car();
  engine.step(15);
  const approach = car();
  engine.step(4);
  const turn = car();
  engine.step(5);
  const exit = car();
  engine.step(12);
  const straight = car();
  assert.equal(approach.headingDeg, cruise.headingDeg);
  assert.notEqual(turn.headingDeg, approach.headingDeg);
  assert.ok(cruise.speedKmh > approach.speedKmh && approach.speedKmh > turn.speedKmh);
  assert.ok(turn.speedKmh > 0 && turn.speedKmh < 20);
  assert.ok(turn.speedKmh < exit.speedKmh && exit.speedKmh < straight.speedKmh);
  assert.ok(Math.abs(straight.speedKmh - cruise.speedKmh) < 0.5);
});

test('braking and acceleration stay bounded, with a brief stop before a later turn', () => {
  const engine = new SimulationEngine();
  let previous = engine.getSnapshot(false).vehicles;
  let stoppedTicks = 0;
  for (let i = 0; i < 360; i++) {
    engine.step(0.25);
    const cars = engine.getSnapshot(false).vehicles;
    cars.forEach((v, j) => {
      const change = v.speedKmh - previous[j].speedKmh;
      // Allow for rounding to 0.1 km/h in the response.
      assert.ok(change <= ACCELERATION * 3.6 * 0.25 + 0.1);
      assert.ok(change >= -BRAKING * 3.6 * 0.25 - 0.1);
      assert.ok(v.distanceKm >= previous[j].distanceKm);
    });
    if (cars[0].speedKmh === 0) {
      stoppedTicks++;
      assert.ok(Math.abs(cars[0].routeProgressM - 740) < 2);
    }
    previous = cars;
  }
  assert.ok(stoppedTicks >= 10 && stoppedTicks <= 12);
  assert.ok(previous[0].speedKmh > 30);
});

test('5x reproduces the same positions, speeds and per-second charts as 1x', () => {
  const normal = new SimulationEngine();
  const fast = new SimulationEngine();
  fast.setSpeedMultiplier(5);
  for (let i = 0; i < 400; i++) {
    normal.step(0.25);
    if (i % 5 === 0) fast.step(0.25);
  }
  const result = fast.getSnapshot(false);
  assert.deepEqual(result.vehicles, normal.getSnapshot(false).vehicles);
  assert.equal(result.vehicles[0].history.length, 60);
  assert.equal(result.vehicles[0].history[0].time, '00:00:41');
});
