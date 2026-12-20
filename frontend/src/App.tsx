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
    setCornerAwareSpeed,
    addVehicle,
  } = useSimulation();

  const [selectedId, setSelectedId] = useState<string | null>('CAR-01');

  const vehicles = snapshot?.vehicles ?? [];
  const routes = snapshot?.routes ?? [];

  // Return to the campus car if a reset removed the selected vehicle.
  useEffect(() => {
    if (selectedId && vehicles.length > 0 && !vehicles.some((v) => v.id === selectedId)) {
      setSelectedId(vehicles[0].id);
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
        cornerAwareSpeed={snapshot?.cornerAwareSpeed ?? true}
        simTimeSeconds={snapshot?.simTimeSeconds ?? 0}
        status={status}
        actionLoading={actionLoading}
        onStart={start}
        onPause={pause}
        onReset={reset}
        onSpeedChange={setSpeed}
        onCornerAwareSpeedChange={setCornerAwareSpeed}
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
            running={snapshot?.running ?? false}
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
