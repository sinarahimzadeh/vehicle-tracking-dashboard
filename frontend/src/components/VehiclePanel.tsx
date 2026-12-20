import { X, Navigation, Gauge, MapPin } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { VehicleState } from '../types';
import { CarGlyph } from './CarGlyph';

interface VehiclePanelProps {
  vehicle: VehicleState | null;
  onClose: () => void;
}

export function VehiclePanel({ vehicle, onClose }: VehiclePanelProps) {
  if (!vehicle) {
    return (
      <aside className="sidebar-right sidebar-empty">
        <div className="empty-state">
          <Navigation size={28} />
          <h3>Select a Vehicle</h3>
          <p>
            Click any car on the map or in the fleet list to inspect its live
            speed, position, and telemetry charts.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="sidebar-right">
      <div className="panel-header">
        <div className="panel-title-wrap">
          <CarGlyph color={vehicle.color} />
          <div>
            <h2>{vehicle.id}</h2>
            <p className="panel-sub">{vehicle.routeName}</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          title="Close details"
          aria-label="Close vehicle details"
        >
          <X size={16} />
        </button>
      </div>

      <div className="detail-meta">
        <span className={`badge badge-${vehicle.status}`}>
          {vehicle.status === 'moving' ? 'Moving' : 'Stopped'}
        </span>
        <span className="heading">
          <Navigation size={14} style={{ transform: `rotate(${vehicle.headingDeg - 45}deg)` }} />
          Heading {vehicle.headingDeg}°
        </span>
      </div>

      <div className="metrics-grid">
        <div className="metric-box">
          <span className="metric-label">
            <Gauge size={13} /> Speed
          </span>
          <span className="metric-value">{vehicle.speedKmh.toFixed(1)} <small>km/h</small></span>
        </div>
        <div className="metric-box">
          <span className="metric-label">
            <Navigation size={13} /> Distance
          </span>
          <span className="metric-value">{vehicle.distanceKm.toFixed(2)} <small>km</small></span>
        </div>
        <div className="metric-box metric-wide">
          <span className="metric-label">
            <MapPin size={13} /> Position (lat, lng)
          </span>
          <span className="metric-value mono">
            {vehicle.lat.toFixed(5)}, {vehicle.lng.toFixed(5)}
          </span>
        </div>
      </div>

      <div className="chart-card">
        <h3>Live speed <small>km/h</small></h3>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={vehicle.history}>
              <CartesianGrid vertical={false} stroke="#2d4056" strokeDasharray="3 4" />
              <XAxis
                dataKey="time"
                stroke="#90a5bb"
                axisLine={false} tickLine={false} tickMargin={10}
                tick={{ fontSize: 10 }}
                minTickGap={20}
              />
              <YAxis stroke="#90a5bb" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} domain={[0, 60]} width={26} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="speedKmh"
                name="Speed (km/h)"
                stroke={vehicle.color}
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-card">
        <h3>Cumulative distance <small>km</small></h3>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={vehicle.history}>
              <defs>
                <linearGradient id="distance-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#34d399" stopOpacity=".36" />
                  <stop offset="1" stopColor="#34d399" stopOpacity=".02" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#2d4056" strokeDasharray="3 4" />
              <XAxis
                dataKey="time"
                stroke="#90a5bb"
                axisLine={false} tickLine={false} tickMargin={10}
                tick={{ fontSize: 10 }}
                minTickGap={20}
              />
              <YAxis stroke="#90a5bb" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={42} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="distanceKm"
                name="Distance (km)"
                stroke="#34d399"
                fill="url(#distance-fill)"
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </aside>
  );
}
