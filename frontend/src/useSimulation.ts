import { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectionStatus, SimulationSnapshot } from './types';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const POLL_INTERVAL_MS = 1000;

export function useSimulation() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasConnectedOnce = useRef(false);

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/simulation`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: SimulationSnapshot = await res.json();
      setSnapshot(data);
      setStatus('connected');
      setErrorMessage(null);
      hasConnectedOnce.current = true;
    } catch (err) {
      setStatus(hasConnectedOnce.current ? 'reconnecting' : 'connecting');
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to reach simulation server'
      );
    }
  }, []);

  useEffect(() => {
    void fetchSnapshot();
    const timer = window.setInterval(() => {
      void fetchSnapshot();
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [fetchSnapshot]);

  const sendAction = useCallback(async (path: string, body?: Record<string, unknown>) => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const payload = await res.json();
      const nextSnapshot: SimulationSnapshot = payload.snapshot ?? payload;
      setSnapshot(nextSnapshot);
      setStatus('connected');
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(false);
    }
  }, []);

  const start = useCallback(() => sendAction('/api/simulation/start'), [sendAction]);
  const pause = useCallback(() => sendAction('/api/simulation/pause'), [sendAction]);
  const reset = useCallback(() => sendAction('/api/simulation/reset'), [sendAction]);
  const setSpeed = useCallback(
    (speedMultiplier: number) => sendAction('/api/simulation/speed', { speedMultiplier }),
    [sendAction]
  );
  const addVehicle = useCallback(async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/simulation/vehicles`, { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      setSnapshot(payload.snapshot);
      return payload.vehicle?.id as string | undefined;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to add vehicle');
      return undefined;
    } finally {
      setActionLoading(false);
    }
  }, []);

  return {
    snapshot,
    status,
    actionLoading,
    errorMessage,
    start,
    pause,
    reset,
    setSpeed,
    addVehicle,
  };
}
