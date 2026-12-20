import { Pause, Play, RotateCcw, Radio } from 'lucide-react';
import { ConnectionStatus } from '../types';

interface TopBarProps {
  running: boolean;
  speedMultiplier: number;
  simTimeSeconds: number;
  status: ConnectionStatus;
  actionLoading: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [1, 2, 5];

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

export function TopBar({
  running,
  speedMultiplier,
  simTimeSeconds,
  status,
  actionLoading,
  onStart,
  onPause,
  onReset,
  onSpeedChange,
}: TopBarProps) {
  const statusLabel =
    status === 'connected'
      ? 'Live (1s poll)'
      : status === 'connecting'
      ? 'Waking server...'
      : 'Reconnecting...';

  return (
    <header className="top-bar">
      <div className="brand">
        <span className="brand-dot" />
        <div>
          <h1>Belval Fleet Monitor</h1>
          <p className="brand-sub">Esch-sur-Alzette / Belval, Luxembourg</p>
        </div>
      </div>

      <div className="top-controls">
        <div className="clock-box" title="Simulated elapsed time">
          <span className="clock-label">SIM CLOCK</span>
          <span className="clock-value">{formatClock(simTimeSeconds)}</span>
        </div>

        <div className={`status-pill status-${status}`}>
          <Radio size={14} />
          <span>{statusLabel}</span>
        </div>

        <div className="btn-group">
          <button
            type="button"
            className={`btn ${running ? 'btn-active' : 'btn-primary'}`}
            onClick={onStart}
            disabled={actionLoading || running}
            title="Start simulation"
          >
            <Play size={15} />
            Start
          </button>
          <button
            type="button"
            className={`btn ${!running ? 'btn-active-warn' : ''}`}
            onClick={onPause}
            disabled={actionLoading || !running}
            title="Pause simulation"
          >
            <Pause size={15} />
            Pause
          </button>
          <button
            type="button"
            className="btn"
            onClick={onReset}
            disabled={actionLoading}
            title="Reset simulation"
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>

        <div className="speed-group" aria-label="Simulation speed">
          <span className="speed-label">Speed</span>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={speedMultiplier}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="speed-slider"
            aria-label="Playback speed slider"
          />
          <div className="speed-presets">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`chip ${speedMultiplier === opt ? 'chip-active' : ''}`}
                onClick={() => onSpeedChange(opt)}
                disabled={actionLoading}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
