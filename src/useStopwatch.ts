import { useEffect, useState } from "react";

// Time comes from timestamps rather than counted ticks, so it stays right
// when the page is hidden or the computer sleeps.
export function useStopwatch() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [banked, setBanked] = useState(0); // Milliseconds before the last pause
  const [laps, setLaps] = useState<number[]>([]); // Total time at each lap

  const elapsed = () =>
    banked + (startedAt === null ? 0 : Math.max(0, Date.now() - startedAt));

  return {
    running: startedAt !== null,
    started: startedAt !== null || banked > 0,
    laps,
    elapsed,
    start: () => setStartedAt(Date.now()),
    pause() {
      setBanked(elapsed());
      setStartedAt(null);
    },
    lap() {
      const total = elapsed();
      setLaps((current) => [...current, total]);
    },
    reset() {
      setStartedAt(null);
      setBanked(0);
      setLaps([]);
    },
  };
}

export type Stopwatch = ReturnType<typeof useStopwatch>;

// Re-render only the component showing the time, at the pace it needs.
export function useElapsed(stopwatch: Stopwatch, interval: number): number {
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!stopwatch.running) return;
    const ticker = window.setInterval(
      () => refresh((count) => count + 1),
      interval,
    );
    return () => window.clearInterval(ticker);
  }, [stopwatch.running, interval]);
  return stopwatch.elapsed();
}
