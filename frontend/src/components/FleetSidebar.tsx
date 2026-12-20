import { Plus, Car } from 'lucide-react';
import { VehicleState } from '../types';

interface FleetSidebarProps {
  vehicles: VehicleState[];
  selectedId: string | null;
  actionLoading: boolean;
  onSelect: (id: string) => void;
  onAddVehicle: () => void;
}

export function FleetSidebar({
  vehicles,
  selectedId,
  actionLoading,
  onSelect,
  onAddVehicle,
}: FleetSidebarProps) {
  const movingCount = vehicles.filter((v) => v.status === 'moving').length;
  const stoppedCount = vehicles.length - movingCount;
  const avgSpeed =
    vehicles.length > 0
      ? Math.round(
          (vehicles.reduce((sum, v) => sum + v.speedKmh, 0) / vehicles.length) * 10
        ) / 10
      : 0;

  return (
    <aside className="sidebar-left">
      <div className="panel-header">
        <h2>Fleet Overview</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onAddVehicle}
          disabled={actionLoading}
        >
          <Plus size={15} />
          Add Vehicle
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Vehicles</span>
          <span className="stat-value">{vehicles.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Moving</span>
          <span className="stat-value text-green">{movingCount}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Stopped</span>
          <span className="stat-value text-amber">{stoppedCount}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Avg Speed</span>
          <span className="stat-value">{avgSpeed} km/h</span>
        </div>
      </div>

      <div className="section-title">Active Vehicles</div>

      <div className="vehicle-list">
        {vehicles.map((v) => {
          const isSelected = v.id === selectedId;
          return (
            <button
              key={v.id}
              type="button"
              className={`vehicle-item ${isSelected ? 'vehicle-item-selected' : ''}`}
              onClick={() => onSelect(v.id)}
            >
              <div className="vehicle-item-top">
                <span className="vehicle-badge">
                  <span
                    className="vehicle-dot"
                    style={{ backgroundColor: v.color }}
                  />
                  <Car size={14} />
                  <strong>{v.id}</strong>
                </span>
                <span className={`badge badge-${v.status}`}>
                  {v.status === 'moving' ? 'Moving' : 'Stopped'}
                </span>
              </div>
              <div className="vehicle-item-sub">
                <span>{v.routeName}</span>
                <span className="mono">{v.speedKmh.toFixed(1)} km/h</span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
