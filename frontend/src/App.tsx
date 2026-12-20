import { useEffect, useState } from 'react';
import { FleetSidebar } from './components/FleetSidebar';
import { MapView } from './components/MapView';
import { TopBar } from './components/TopBar';
import { VehiclePanel } from './components/VehiclePanel';
import { useSimulation } from './useSimulation';

export function App() {
  const {
    snapshot,
    status,
    actionLoading,
    errorMessage,
    start,
    pause,
    reset,
    setSpeed,
    addVehicle,
  } = useSimulation();

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const vehicles = snapshot?.vehicles ?? [];
  const routes = snapshot?.routes ?? [];

  // Clear local selection if reset removed a spawned vehicle
  useEffect(() => {
    if (selectedId && vehicles.length > 0 && !vehicles.some((v) => v.id === selectedId)) {
      setSelectedId(null);
    }
  }, [selectedId, vehicles]);

  const selectedVehicle = vehicles.find((v) => v.id === selectedId) ?? null;

  const handleAddVehicle = async () => {
    const newId = await addVehicle();
    if (newId) {
      setSelectedId(newId);
    }
  };

  return (
    <div className="app-shell">
      <TopBar
        running={snapshot?.running ?? false}
        speedMultiplier={snapshot?.speedMultiplier ?? 1}
        simTimeSeconds={snapshot?.simTimeSeconds ?? 0}
        status={status}
        actionLoading={actionLoading}
        onStart={start}
        onPause={pause}
        onReset={reset}
        onSpeedChange={setSpeed}
      />

      {!snapshot && (
        <div className="wake-banner">
          <span>
            Connecting to simulation server... Free Render instances can take up to
            60 seconds to wake from sleep.
          </span>
          {errorMessage && <span className="muted">({errorMessage})</span>}
        </div>
      )}

      <main className="dashboard-grid">
        <FleetSidebar
          vehicles={vehicles}
          selectedId={selectedId}
          actionLoading={actionLoading}
          onSelect={setSelectedId}
          onAddVehicle={handleAddVehicle}
        />

        <section className="map-stage">
          <MapView
            routes={routes}
            vehicles={vehicles}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </section>

        <VehiclePanel
          vehicle={selectedVehicle}
          onClose={() => setSelectedId(null)}
        />
      </main>
    </div>
  );
}

export default App;
