import L from 'leaflet';
import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';
import { RouteDefinition, VehicleState } from '../types';

const BELVAL_CENTER: [number, number] = [49.5005, 6.963];
const ANIMATION_DURATION_MS = 950;

interface MapViewProps {
  routes: RouteDefinition[];
  vehicles: VehicleState[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function createCarIcon(color: string, headingDeg: number, id: string, selected: boolean) {
  const ring = selected
    ? 'box-shadow: 0 0 0 3px #ffffff, 0 0 14px rgba(56, 189, 248, 0.9);'
    : 'box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);';

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:auto;">
      <div style="
        width:30px;
        height:30px;
        border-radius:9999px;
        background:${color};
        border:2px solid #0f172a;
        display:flex;
        align-items:center;
        justify-content:center;
        ${ring}
        transform: rotate(${headingDeg}deg);
        transition: transform 0.25s linear;
      ">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#0f172a">
          <path d="M12 2L19 20L12 16L5 20L12 2Z" />
        </svg>
      </div>
      <span style="
        margin-top:3px;
        padding:1px 5px;
        border-radius:4px;
        background:rgba(15,23,42,0.88);
        color:#f8fafc;
        font-size:10px;
        font-weight:700;
        font-family:monospace;
        border:1px solid ${selected ? '#38bdf8' : 'rgba(148,163,184,0.35)'};
        white-space:nowrap;
      ">${id}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'car-div-icon',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

interface AnimatedVehicleMarkerProps {
  vehicle: VehicleState;
  selected: boolean;
  onSelect: (id: string) => void;
}

function AnimatedVehicleMarker({
  vehicle,
  selected,
  onSelect,
}: AnimatedVehicleMarkerProps) {
  const markerRef = useRef<L.Marker | null>(null);
  const currentPosRef = useRef<[number, number]>([vehicle.lat, vehicle.lng]);

  const icon = useMemo(
    () => createCarIcon(vehicle.color, vehicle.headingDeg, vehicle.id, selected),
    [vehicle.color, vehicle.headingDeg, vehicle.id, selected]
  );

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const from = currentPosRef.current;
    const to: [number, number] = [vehicle.lat, vehicle.lng];
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);

    // Snap immediately on reset or large jump
    if (dist === 0 || dist > 0.006) {
      currentPosRef.current = to;
      marker.setLatLng(to);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / ANIMATION_DURATION_MS, 1);
      const lat = from[0] + (to[0] - from[0]) * progress;
      const lng = from[1] + (to[1] - from[1]) * progress;
      currentPosRef.current = [lat, lng];
      marker.setLatLng([lat, lng]);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [vehicle.lat, vehicle.lng]);

  return (
    <Marker
      ref={markerRef}
      position={currentPosRef.current}
      icon={icon}
      zIndexOffset={selected ? 500 : 100}
      eventHandlers={{
        click: () => onSelect(vehicle.id),
      }}
    />
  );
}

export function MapView({ routes, vehicles, selectedId, onSelect }: MapViewProps) {
  const selectedVehicle = vehicles.find((v) => v.id === selectedId);

  return (
    <div className="map-wrapper">
      <MapContainer
        center={BELVAL_CENTER}
        zoom={14}
        className="leaflet-map"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {routes.map((route) => {
          const isHighlighted = selectedVehicle?.routeId === route.id;
          return (
            <Polyline
              key={route.id}
              positions={route.waypoints.map((p) => [p.lat, p.lng])}
              pathOptions={{
                color: route.color,
                weight: isHighlighted ? 5 : 2.5,
                opacity: isHighlighted ? 0.9 : 0.35,
                dashArray: isHighlighted ? undefined : '6 6',
              }}
            />
          );
        })}

        {vehicles.map((vehicle) => (
          <AnimatedVehicleMarker
            key={vehicle.id}
            vehicle={vehicle}
            selected={vehicle.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </MapContainer>
    </div>
  );
}
