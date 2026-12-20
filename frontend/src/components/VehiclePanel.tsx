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
          <span
            className="vehicle-dot-lg"
            style={{ backgroundColor: vehicle.color }}
          />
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
        <span className="mono muted">Heading {vehicle.headingDeg}°</span>
      </div>

      <div className="metrics-grid">
        <div className="metric-box">
          <span className="metric-label">
            <Gauge size={13} /> Speed
          </span>
          <span className="metric-value">{vehicle.speedKmh.toFixed(1)} km/h</span>
        </div>
        <div className="metric-box">
          <span className="metric-label">
            <Navigation size={13} /> Distance
          </span>
          <span className="metric-value">{vehicle.distanceKm.toFixed(2)} km</span>
        </div>
        <div className="metric-box metric-wide">
          <span className="metric-label">
            <MapPin size={13} /> Position (Lat, Lng)
          </span>
          <span className="metric-value mono">
            {vehicle.lat.toFixed(5)}, {vehicle.lng.toFixed(5)}
          </span>
        </div>
      </div>

      <div className="chart-card">
        <h3>Live Speed Over Time (km/h)</h3>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={175}>
            <LineChart data={vehicle.history}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                stroke="#64748b"
                tick={{ fontSize: 10 }}
                minTickGap={20}
              />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} domain={[0, 65]} width={30} />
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
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-card">
        <h3>Cumulative Distance (km)</h3>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={175}>
            <AreaChart data={vehicle.history}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                stroke="#64748b"
                tick={{ fontSize: 10 }}
                minTickGap={20}
              />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} width={35} />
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
                fill="rgba(52, 211, 153, 0.2)"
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
