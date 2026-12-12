import { useEffect, useRef, useState } from "react";
import { playSound, stopSound, unlockSound } from "./sound";
import {
  describeDuration,
  nextDeadline,
  parseTimerSettings,
  TIMER_STORAGE_KEY,
} from "./timer";
import type { TimerSettings } from "./timer";

export type TimerStatus = "idle" | "running" | "paused" | "done";

function loadSettings(): TimerSettings {
  try {
    return parseTimerSettings(localStorage.getItem(TIMER_STORAGE_KEY));
  } catch {
    return parseTimerSettings(null);
  }
}

// Lives in App so the timer keeps running while other pages are open.
export function useTimer(onDone: (message: string) => void) {
  const [settings, setSettings] = useState(loadSettings);
  const [status, setStatus] = useState<TimerStatus>("idle");
  const [remaining, setRemaining] = useState(settings.duration);
  const [alerts, setAlerts] = useState(0);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const deadline = useRef(0);
  const pausedWith = useRef(0);
  const latest = useRef({ settings, onDone });
  latest.current = { settings, onDone };

  function updateSettings(change: Partial<TimerSettings>) {
    const next = { ...settings, ...change };
    setSettings(next);
    if (change.duration !== undefined) {
      setRemaining(change.duration);
      setStatus("idle");
    }
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The timer still works; its preferences just won't be remembered.
    }
  }

  async function play(times = 1) {
    const { sound, volume } = latest.current.settings;
    setSoundBlocked(!(await playSound(sound, volume, times)));
  }

  useEffect(() => {
    if (status !== "running") return;
    function tick() {
      const now = Date.now();
      const { duration, repeat } = latest.current.settings;
      if (now >= deadline.current) {
        setAlerts((count) => count + 1);
        if (!repeat) {
          ticker.terminate();
          setRemaining(0);
          setStatus("done");
          void play(3);
          latest.current.onDone(
            `Time’s up. Your ${describeDuration(duration)} timer is done.`,
          );
          return;
        }
        void play();
        deadline.current = nextDeadline(deadline.current, duration * 1000, now);
      }
      setRemaining(Math.ceil((deadline.current - now) / 1000));
    }
    const ticker = new Worker(new URL("./ticker.ts", import.meta.url), {
      type: "module",
    });
    ticker.onmessage = tick;
    return () => ticker.terminate();
  }, [status]);

  function run(milliseconds: number) {
    stopSound();
    void unlockSound().then((ready) => setSoundBlocked(!ready));
    deadline.current = Date.now() + milliseconds;
    setRemaining(Math.ceil(milliseconds / 1000));
    setStatus("running");
  }

  return {
    settings,
    updateSettings,
    status,
    remaining,
    alerts,
    soundBlocked,
    preview: () => void play(),
    start() {
      setAlerts(0);
      run(settings.duration * 1000);
    },
    pause() {
      pausedWith.current = Math.max(1, deadline.current - Date.now());
      stopSound();
      setStatus("paused");
    },
    resume: () => run(pausedWith.current),
    reset() {
      stopSound();
      setAlerts(0);
      setRemaining(settings.duration);
      setStatus("idle");
    },
  };
}

export type Timer = ReturnType<typeof useTimer>;
