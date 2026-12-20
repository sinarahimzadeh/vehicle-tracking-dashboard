import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Map, Marker } from 'maplibre-gl';
import { motionCurve, poseOnLoop } from '../vehicleMotion';
import type { RouteDefinition, VehicleState } from '../types';
import { CarGlyph } from './CarGlyph';

interface Props {
  map: Map;
  vehicle: VehicleState;
  route: RouteDefinition;
  selected: boolean;
  running: boolean;
  following: boolean;
  onSelect: (id: string) => void;
}

export function VehicleMarker({ map, vehicle, route, selected, running, following, onSelect }: Props) {
  const [marker] = useState(() => new Marker({
    element: document.createElement('div'), subpixelPositioning: true,
  }).setLngLat([vehicle.lng, vehicle.lat]));
  const element = marker.getElement();
  const current = useRef(vehicle.routeProgressM);
  const previous = useRef(vehicle);
  const follow = useRef(following);

  useLayoutEffect(() => {
    marker.addTo(map);
    return () => { marker.remove(); };
  }, [marker, map]);

  useLayoutEffect(() => {
    element.classList.toggle('is-selected', selected);
    element.style.setProperty('--car-color', vehicle.color);
    follow.current = following;
  }, [element, selected, vehicle.color, following]);

  useLayoutEffect(() => {
    const length = route.cumulativeMeters[route.cumulativeMeters.length - 1];
    const start = current.current;
    const advance = (vehicle.routeProgressM - start + length) % length;
    const last = previous.current;
    const reset = vehicle.distanceKm < last.distanceKm;
    previous.current = vehicle;

    function draw(meters: number) {
      current.current = meters % length;
      const { position, angle } = poseOnLoop(route, meters);
      marker.setLngLat(position);
      element.style.setProperty('--heading', angle + 'deg');
      if (follow.current && !map.isMoving()) map.setCenter(position);
    }

    // Pause, reset and recovery from a long gap should show the reported location immediately.
    if (!running || reset || advance < 0.001 || advance > 200) {
      draw(vehicle.routeProgressM);
      return;
    }
    const progress = motionCurve(last, vehicle);
    const startTime = performance.now();
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, now - startTime) / 1000);
      draw(start + advance * progress(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [map, marker, element, route, running, vehicle]);

  return createPortal(
    <button className="map-car" type="button" aria-label={'Inspect ' + vehicle.id}
      aria-pressed={selected} onClick={() => onSelect(vehicle.id)}>
      <CarGlyph color={vehicle.color} />
      <span className="car-label">{vehicle.id}</span>
    </button>,
    element
  );
}
