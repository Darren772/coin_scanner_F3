import { useCallback, useEffect, useRef } from 'react';
import { useScannerStore } from '../store/scannerStore';
import { useSettingsStore } from '../store/settingsStore';
import { runFullScan } from '../lib/scanner';
import type { ScanProgress } from '../lib/scanner';

export function useScanner() {
  const store = useScannerStore();
  const { settings } = useSettingsStore();
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scan = useCallback(async () => {
    // Cancel any in-progress scan
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    store.startScan(0);

    try {
      await runFullScan(
        settings,
        (progress: ScanProgress) => {
          if (ctrl.signal.aborted) return;
          if (progress.total > 0 && store.totalPairs === 0) {
            store.startScan(progress.total);
          }
          store.updateProgress(
            progress.scanned,
            progress.phase1Passes,
            progress.phase2Passes,
            progress.results
          );
        },
        ctrl.signal
      );

      if (!ctrl.signal.aborted) {
        store.finishScan();
        // Schedule next auto-refresh
        scheduleRefresh();
      }
    } catch (e: unknown) {
      if (!ctrl.signal.aborted) {
        store.setError(e instanceof Error ? e.message : 'Scan failed');
      }
    }
  }, [settings, store]); // eslint-disable-line react-hooks/exhaustive-deps

  // BUG-04 FIX: Keep a ref to the latest scan function so the timer always
  // calls the newest version (with the latest settings), not a stale closure.
  const scanRef = useRef(scan);
  useEffect(() => {
    scanRef.current = scan;
  }, [scan]);

  const scheduleRefresh = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      // BUG-04 FIX: Call scanRef.current() so settings changes are picked up
      scanRef.current();
    }, settings.autoRefreshMin * 60 * 1000);
  }, [settings.autoRefreshMin]); // removed `scan` dep — scanRef handles freshness

  const stop = useCallback(() => {
    abortRef.current?.abort();
    if (timerRef.current) clearTimeout(timerRef.current);
    store.reset();
  }, [store]);

  // Kick off initial scan on mount
  useEffect(() => {
    scan();
    return () => {
      abortRef.current?.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { scan, stop, store };
}
