import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import Digits from "./Digits";
import { formatStopwatch } from "./timer";
import { useElapsed } from "./useStopwatch";
import type { Stopwatch } from "./useStopwatch";

export default function StopwatchView({ stopwatch }: { stopwatch: Stopwatch }) {
  const { running, started, laps } = stopwatch;
  const elapsed = useElapsed(stopwatch, 33);

  return (
    <div className="timer-layout">
      <section className="timer-panel timer-clock" aria-label="Stopwatch">
        <div className="timer-time" role="timer" aria-label="Elapsed time">
          <Digits value={formatStopwatch(elapsed)} />
        </div>
        <p className="timer-status stopwatch-status" role="status">
          {running ? "Running" : started ? "Paused" : "Ready when you are"}
        </p>
        <div className="timer-actions">
          <button
            className="button primary"
            onClick={running ? stopwatch.pause : stopwatch.start}
          >
            {running ? <Pause size={16} /> : <Play size={16} />}
            {running ? "Pause" : started ? "Resume" : "Start"}
          </button>
          {running ? (
            <button className="button secondary" onClick={stopwatch.lap}>
              <Flag size={15} />
              Lap
            </button>
          ) : (
            <button
              className="button secondary"
              disabled={!started}
              onClick={stopwatch.reset}
            >
              <RotateCcw size={15} />
              Reset
            </button>
          )}
        </div>
      </section>
      <section className="timer-panel stopwatch-laps" aria-label="Laps">
        <h2>Laps</h2>
        {laps.length ? (
          <div
            className="lap-scroll"
            tabIndex={0}
            role="group"
            aria-label="Lap times"
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Lap</th>
                  <th scope="col">Lap time</th>
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {laps
                  .map((total, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{formatStopwatch(total - (laps[index - 1] ?? 0))}</td>
                      <td>{formatStopwatch(total)}</td>
                    </tr>
                  ))
                  .reverse()}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="timer-hint">
            Choose Lap while the stopwatch runs to mark a time here.
          </p>
        )}
      </section>
    </div>
  );
}
