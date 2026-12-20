import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Maximize, Minus, Plus } from 'lucide-react';
import { AttributionControl, LngLatBounds, Map, ScaleControl } from 'maplibre-gl';
import { mapStyle } from '../mapStyle';
import type { RouteDefinition, VehicleState } from '../types';
import { VehicleMarker } from './VehicleMarker';
import './MapView.css';

interface MapViewProps {
  routes: RouteDefinition[];
  vehicles: VehicleState[];
  selectedId: string | null;
  running: boolean;
  onSelect: (id: string) => void;
}

function fitFleet(map: Map, routes: RouteDefinition[], duration = 0) {
  if (!routes.length) return;
  const bounds = new LngLatBounds();
  for (const route of routes) {
    for (const point of route.waypoints) bounds.extend(point);
  }
  const compact = map.getContainer().clientWidth < 560;
  map.fitBounds(bounds, {
    duration, maxZoom: 15,
    padding: { left: compact ? 35 : 62, right: compact ? 35 : 62, top: 60, bottom: 86 },
  });
}

function drawRoutes(map: Map, routes: RouteDefinition[]) {
  map.addSource('loops', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: routes.map(route => ({
        type: 'Feature',
        properties: { id: route.id, color: route.color },
        geometry: { type: 'LineString', coordinates: route.waypoints.map(p => [p.lng, p.lat]) },
      })),
    },
  });
  const line = {
    type: 'line', source: 'loops',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
  } as const;
  map.addLayer({
    ...line, id: 'loop-lines',
    paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-opacity': 0.65 },
  }, 'road-names');
  map.addLayer({
    ...line, id: 'route-halo',
    paint: { 'line-width': 13, 'line-blur': 7, 'line-opacity': 0.48 },
  }, 'road-names');
  map.addLayer({ ...line, id: 'route-active', paint: { 'line-width': 4.5 } }, 'road-names');
}

// Keep the cars on their coordinates. Only move their tags when two routes meet.
function placeLabels(map: Map) {
  const container = map.getContainer();
  const frame = container.getBoundingClientRect();
  const cars = Array.from(container.querySelectorAll<HTMLElement>('.map-car'), button => {
    const box = button.getBoundingClientRect();
    const selected = button.getAttribute('aria-pressed') === 'true';
    return { button, selected, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  const tags: { x: number; y: number }[] = [];
  for (const car of cars.sort((a, b) => Number(b.selected) - Number(a.selected))) {
    if (!car.selected && map.getZoom() < 12.5) continue;
    const gap = car.selected ? 42 : 35;
    const choices = [
      { side: 'below', x: car.x, y: car.y + gap },
      { side: 'above', x: car.x, y: car.y - gap },
      { side: 'right', x: car.x + 65, y: car.y },
      { side: 'left', x: car.x - 65, y: car.y },
    ];
    const tag = choices.find(({ x, y }) =>
      x > frame.left + 34 && x < frame.right - 34 && y > frame.top + 13 && y < frame.bottom - 13 &&
      !cars.some(c => c !== car && Math.abs(c.x - x) < 58 && Math.abs(c.y - y) < 38) &&
      !tags.some(t => Math.abs(t.x - x) < 72 && Math.abs(t.y - y) < 26)
    );
    car.button.dataset.label = tag?.side ?? (car.selected ? 'below' : 'hidden');
    if (tag) tags.push(tag);
  }
}

export function MapView({ routes, vehicles, selectedId, running, onSelect }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map | null>(null);
  const [following, setFollowing] = useState(false);
  const selected = vehicles.find(v => v.id === selectedId);
  const active = selected?.routeId;
  const color = selected?.color;

  useEffect(() => {
    const view = new Map({
      container: container.current!, style: mapStyle, center: [5.963, 49.501], zoom: 13,
      minZoom: 10, maxZoom: 18, dragRotate: false, touchPitch: false, maxPitch: 0,
      attributionControl: false, renderWorldCopies: false, canvasContextAttributes: { antialias: true },
    });
    view.touchZoomRotate.disableRotation();
    view.keyboard.disableRotation();
    view.addControl(new AttributionControl({ compact: false }), 'bottom-right');
    view.addControl(new ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');
    view.on('style.load', () => setMap(view));
    view.on('dragstart', () => setFollowing(false));
    view.on('zoom', () => view.getContainer().classList.toggle('zoomed-out', view.getZoom() < 12.5));
    view.on('zoomend', () => placeLabels(view));
    view.on('dragend', () => placeLabels(view));
    const observer = new ResizeObserver(() => view.resize());
    observer.observe(view.getContainer());
    return () => {
      observer.disconnect();
      view.remove();
    };
  }, []);

  useEffect(() => {
    if (!map || !routes.length) return;
    if (!map.getSource('loops')) drawRoutes(map, routes);
    fitFleet(map, routes);
    const onResize = () => {
      setFollowing(false);
      fitFleet(map, routes);
    };
    map.on('resize', onResize);
    return () => {
      map.off('resize', onResize);
    };
  }, [map, routes]);

  useEffect(() => {
    if (!map || !routes.length) return;
    for (const id of ['route-active', 'route-halo']) {
      map.setFilter(id, ['==', 'id', active ?? '']);
      map.setPaintProperty(id, 'line-color', color ?? '#38c5ff');
    }
    map.setPaintProperty('loop-lines', 'line-opacity', active ? 0.55 : 0.85);
  }, [map, routes, active, color]);

  useEffect(() => {
    if (map) placeLabels(map);
  }, [map, vehicles, selectedId]);

  // Keep the new selection in view, but respect manual panning after selection.
  const selectedPosition = useRef(selected);
  selectedPosition.current = selected;
  useEffect(() => {
    const vehicle = selectedPosition.current;
    if (!map || !vehicle) {
      setFollowing(false);
      return;
    }
    const center: [number, number] = [vehicle.lng, vehicle.lat];
    const { x, y } = map.project(center);
    const { clientWidth, clientHeight } = map.getContainer();
    if (following) {
      map.easeTo({ center, zoom: Math.max(map.getZoom(), 15), duration: 450 });
    } else if (x < 32 || x > clientWidth - 32 || y < 32 || y > clientHeight - 60) {
      map.panTo(center, { duration: 350 });
    }
  }, [map, selected?.id, following]);

  return (
    <div className="map-wrapper">
      <div ref={container} className="fleet-map" aria-label="Vehicle map of Belval and Esch-sur-Alzette" />
      {map && (
        <>
          <div className="map-actions">
            <button type="button" title="Zoom in" onClick={() => map.zoomIn()}><Plus /></button>
            <button type="button" title="Zoom out" onClick={() => map.zoomOut()}><Minus /></button>
            <button type="button" title="Fit all routes" onClick={() => {
              setFollowing(false);
              fitFleet(map, routes, 450);
            }}><Maximize /></button>
          </div>
          {selected && (
            <button type="button" className="follow-car" aria-pressed={following}
              onClick={() => setFollowing(!following)}>
              <LocateFixed size={16} /> {following ? 'Following' : 'Follow'} {selected.id}
            </button>
          )}
          {vehicles.map(vehicle => {
            const route = routes.find(r => r.id === vehicle.routeId);
            return route && (
              <VehicleMarker key={vehicle.id} map={map} vehicle={vehicle} route={route} running={running}
                selected={vehicle.id === selectedId} following={following && selectedId === vehicle.id}
                onSelect={onSelect} />
            );
          })}
        </>
      )}
    </div>
  );
}
