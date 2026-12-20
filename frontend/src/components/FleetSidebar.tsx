import { Plus } from 'lucide-react';
import { CarGlyph } from './CarGlyph';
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
        <h2>Fleet overview</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onAddVehicle}
          disabled={actionLoading}
        >
          <Plus size={15} />
          Add vehicle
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
            <span className="stat-label">Avg. speed</span>
            <span className="stat-value">{avgSpeed.toFixed(1)} <small>km/h</small></span>
        </div>
      </div>

      <div className="section-title">Vehicles</div>

      <div className="vehicle-list">
        {vehicles.map((v) => {
          const isSelected = v.id === selectedId;
          return (
            <button
              key={v.id}
              type="button"
              className={`vehicle-item ${isSelected ? 'vehicle-item-selected' : ''}`}
              aria-pressed={isSelected}
              style={{ borderColor: isSelected ? v.color : undefined }}
              onClick={() => onSelect(v.id)}
            >
              <CarGlyph color={v.color} />
              <span className="vehicle-info">
                <strong>{v.id}</strong>
                <span>{v.routeName}</span>
              </span>
              <span className="vehicle-speed">
                <strong>{v.speedKmh.toFixed(1)} <small>km/h</small></strong>
                <span className={`badge badge-${v.status}`}>{v.status}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
