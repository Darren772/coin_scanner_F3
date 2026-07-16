import { create } from 'zustand';
import type { ScannerState, ScenarioFilter } from '../types';

interface ScannerStore extends ScannerState {
  scenarioFilter: ScenarioFilter;
  setFilter: (f: ScenarioFilter) => void;
  startScan: (total: number) => void;
  updateProgress: (scanned: number, phase1: number, phase2: number, results: ScannerState['results']) => void;
  finishScan: () => void;
  setError: (msg: string) => void;
  reset: () => void;
}

const initial: ScannerState = {
  status: 'idle',
  progress: 0,
  totalPairs: 0,
  scannedPairs: 0,
  phase1Passes: 0,
  phase2Passes: 0,
  results: [],
  lastScanAt: null,
  error: null,
};

export const useScannerStore = create<ScannerStore>()(set => ({
  ...initial,
  scenarioFilter: 'all',

  setFilter: f => set({ scenarioFilter: f }),

  startScan: total =>
    set({
      status: 'scanning',
      progress: 0,
      totalPairs: total,
      scannedPairs: 0,
      phase1Passes: 0,
      phase2Passes: 0,
      results: [],
      error: null,
    }),

  updateProgress: (scanned, phase1, phase2, results) =>
    set(s => ({
      scannedPairs: scanned,
      phase1Passes: phase1,
      phase2Passes: phase2,
      results,
      progress: s.totalPairs > 0 ? Math.round((scanned / s.totalPairs) * 100) : 0,
    })),

  finishScan: () =>
    set({ status: 'done', progress: 100, lastScanAt: Date.now() }),

  setError: msg => set({ status: 'error', error: msg }),

  reset: () => set({ ...initial }),
}));
