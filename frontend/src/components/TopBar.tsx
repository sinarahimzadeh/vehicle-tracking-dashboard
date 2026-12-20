import { Pause, Play, RotateCcw, Radio, Timer } from 'lucide-react';
import { ConnectionStatus } from '../types';

interface TopBarProps {
  running: boolean;
  speedMultiplier: number;
  cornerAwareSpeed: boolean;
  simTimeSeconds: number;
  status: ConnectionStatus;
  actionLoading: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onCornerAwareSpeedChange: (enabled: boolean) => void;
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
  cornerAwareSpeed,
  simTimeSeconds,
  status,
  actionLoading,
  onStart,
  onPause,
  onReset,
  onSpeedChange,
  onCornerAwareSpeedChange,
}: TopBarProps) {
  const statusLabel =
    status === 'connected'
      ? running ? 'Live' : 'Paused'
      : status === 'connecting'
      ? 'Waking server...'
      : 'Reconnecting...';

  return (
    <header className="top-bar">
      <div className="brand">
        <img src={import.meta.env.BASE_URL + 'fleet.svg'} width="38" height="38" alt="" />
        <div>
          <h1>Belval Fleet Monitor</h1>
          <p className="brand-sub">Esch-sur-Alzette, Luxembourg</p>
        </div>
      </div>

      <div className="top-controls">
        <div className="clock-box" title="Simulated elapsed time">
          <Timer size={17} />
          <span className="clock-value">{formatClock(simTimeSeconds)}</span>
        </div>

        <div className={`status-pill status-${status}`} data-running={running}>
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
                aria-pressed={speedMultiplier === opt}
                onClick={() => onSpeedChange(opt)}
                disabled={actionLoading}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="corner-switch"
          role="switch"
          aria-checked={cornerAwareSpeed}
          disabled={actionLoading || status !== 'connected'}
          onClick={() => onCornerAwareSpeedChange(!cornerAwareSpeed)}
          title={cornerAwareSpeed
            ? 'Cars slow for bends. Switch off for the original speeds and timed stops.'
            : 'Original speeds and timed stops. Switch on to slow for bends.'}
        >
          Corner-aware speed
          <span className="switch-track" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
