import assert from 'node:assert/strict';
import test from 'node:test';
import { SimulationEngine } from './simulation.js';

test('initializes with 5 vehicles in running state at 1x speed', () => {
  const engine = new SimulationEngine();
  const snap = engine.getSnapshot();

  assert.equal(snap.running, true);
  assert.equal(snap.speedMultiplier, 1);
  assert.equal(snap.vehicles.length, 5);
  assert.equal(snap.routes.length, 5);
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
