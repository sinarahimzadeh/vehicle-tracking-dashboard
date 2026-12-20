import { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectionStatus, SimulationSnapshot } from './types';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const POLL_INTERVAL_MS = 1000;

export function useSimulation() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  const routes = useRef<SimulationSnapshot['routes']>([]);

  const request = useCallback(async (action?: string, body?: Record<string, unknown>) => {
    // A user action supersedes a pending poll. Never let a late response rewind the cars.
    if (!action && pending.current) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    if (action) setActionLoading(true);

    try {
      const suffix = action ? '/' + action : routes.current.length ? '?routes=0' : '';
      const res = await fetch(API_BASE + '/api/simulation' + suffix, {
        method: action ? 'POST' : 'GET',
        cache: 'no-store',
        signal: controller.signal,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body && JSON.stringify(body),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (controller.signal.aborted) return;
      const next: SimulationSnapshot = data.snapshot ?? data;
      if (!routes.current.length) routes.current = next.routes;
      setSnapshot({ ...next, routes: routes.current });
      setStatus('connected');
      setErrorMessage(null);
      return data.vehicle?.id as string | undefined;
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus(routes.current.length ? 'reconnecting' : 'connecting');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reach simulation server');
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (action) setActionLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void request();
    const timer = window.setInterval(() => void request(), POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      pending.current?.abort();
      pending.current = null;
    };
  }, [request]);

  return {
    snapshot, status, actionLoading, errorMessage,
    start: () => request('start'),
    pause: () => request('pause'),
    reset: () => request('reset'),
    setSpeed: (speedMultiplier: number) => request('speed', { speedMultiplier }),
    setCornerAwareSpeed: (enabled: boolean) => request('corner-aware-speed', { enabled }),
    addVehicle: () => request('vehicles'),
  };
}
