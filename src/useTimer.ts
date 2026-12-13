import { useEffect, useRef, useState } from "react";
import { playSound, stopSound, unlockSound } from "./sound";
import {
  describeDuration,
  MAX_TIMERS,
  newTimerId,
  nextDeadline,
  parseTimers,
  TIMER_STORAGE_KEY,
  TIMERS_STORAGE_KEY,
} from "./timer";
import type { TimerItem, TimerSettings } from "./timer";

export type TimerStatus = "idle" | "running" | "paused" | "done";
export type TimerRun = {
  status: TimerStatus;
  remaining: number;
  alerts: number;
};

function loadTimers(): TimerItem[] {
  try {
    return parseTimers(
      localStorage.getItem(TIMERS_STORAGE_KEY),
      localStorage.getItem(TIMER_STORAGE_KEY),
    );
  } catch {
    return parseTimers(null, null);
  }
}

const idleRun = (settings: TimerSettings): TimerRun => ({
  status: "idle",
  remaining: settings.duration,
  alerts: 0,
});

// Lives in App so the timers keep running while other pages are open.
export function useTimers(onDone: (message: string) => void) {
  const [items, setItems] = useState(loadTimers);
  const [runs, setRuns] = useState<Record<string, TimerRun>>(() =>
    Object.fromEntries(items.map((item) => [item.id, idleRun(item.settings)])),
  );
  const [soundBlocked, setSoundBlocked] = useState(false);
  const runsRef = useRef(runs);
  const deadlines = useRef<Record<string, number>>({});
  const pausedWith = useRef<Record<string, number>>({});
  const latest = useRef({ items, onDone });
  latest.current = { items, onDone };

  function patch(id: string, change: Partial<TimerRun>) {
    const run = runsRef.current[id];
    if (!run) return;
    runsRef.current = { ...runsRef.current, [id]: { ...run, ...change } };
    setRuns(runsRef.current);
  }

  function save(next: TimerItem[]) {
    setItems(next);
    try {
      localStorage.setItem(TIMERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The timers still work; they just won't be remembered.
    }
  }

  async function play(id: string, times = 1) {
    const item = latest.current.items.find((i) => i.id === id);
    if (!item) return;
    const { sound, volume } = item.settings;
    setSoundBlocked(!(await playSound(sound, volume, times)));
  }

  const anyRunning = items.some((item) => runs[item.id]?.status === "running");
  useEffect(() => {
    if (!anyRunning) return;
    function tick() {
      const now = Date.now();
      for (const item of latest.current.items) {
        const run = runsRef.current[item.id];
        if (run?.status !== "running") continue;
        const { duration, repeat } = item.settings;
        if (now >= deadlines.current[item.id]) {
          const alerts = run.alerts + 1;
          if (!repeat) {
            patch(item.id, { remaining: 0, status: "done", alerts });
            void play(item.id, 3);
            const name = item.name.trim();
            latest.current.onDone(
              name
                ? `Time’s up. “${name}” (${describeDuration(duration)}) is done.`
                : `Time’s up. Your ${describeDuration(duration)} timer is done.`,
            );
            continue;
          }
          patch(item.id, { alerts });
          void play(item.id);
          deadlines.current[item.id] = nextDeadline(
            deadlines.current[item.id],
            duration * 1000,
            now,
          );
        }
        patch(item.id, {
          remaining: Math.ceil((deadlines.current[item.id] - now) / 1000),
        });
      }
    }
    const ticker = new Worker(new URL("./ticker.ts", import.meta.url), {
      type: "module",
    });
    ticker.onmessage = tick;
    return () => ticker.terminate();
  }, [anyRunning]);

  function run(id: string, milliseconds: number) {
    stopSound();
    void unlockSound().then((ready) => setSoundBlocked(!ready));
    deadlines.current[id] = Date.now() + milliseconds;
    patch(id, {
      remaining: Math.ceil(milliseconds / 1000),
      status: "running",
    });
  }

  function find(id: string) {
    return items.find((item) => item.id === id)!;
  }

  return {
    items,
    runs,
    soundBlocked,
    canAdd: items.length < MAX_TIMERS,
    add() {
      if (items.length >= MAX_TIMERS) return;
      const item: TimerItem = {
        id: newTimerId(),
        name: "",
        settings: { ...items[items.length - 1].settings, repeat: false },
      };
      runsRef.current = { ...runsRef.current, [item.id]: idleRun(item.settings) };
      setRuns(runsRef.current);
      save([...items, item]);
    },
    remove(id: string) {
      if (items.length < 2) return;
      stopSound();
      const { [id]: _gone, ...rest } = runsRef.current;
      runsRef.current = rest;
      setRuns(rest);
      save(items.filter((item) => item.id !== id));
    },
    rename(id: string, name: string) {
      save(items.map((item) => (item.id === id ? { ...item, name } : item)));
    },
    updateSettings(id: string, change: Partial<TimerSettings>) {
      save(
        items.map((item) =>
          item.id === id
            ? { ...item, settings: { ...item.settings, ...change } }
            : item,
        ),
      );
      if (change.duration !== undefined)
        patch(id, { remaining: change.duration, status: "idle" });
    },
    preview: (id: string) => void play(id),
    start(id: string) {
      patch(id, { alerts: 0 });
      run(id, find(id).settings.duration * 1000);
    },
    pause(id: string) {
      pausedWith.current[id] = Math.max(1, deadlines.current[id] - Date.now());
      stopSound();
      patch(id, { status: "paused" });
    },
    resume: (id: string) => run(id, pausedWith.current[id]),
    reset(id: string) {
      stopSound();
      patch(id, {
        alerts: 0,
        remaining: find(id).settings.duration,
        status: "idle",
      });
    },
  };
}

export type Timers = ReturnType<typeof useTimers>;
