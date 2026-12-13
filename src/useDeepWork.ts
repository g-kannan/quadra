import { useEffect, useRef, useState } from "react";
import { playSound, stopSound, unlockSound } from "./sound";
import { MIN_VOLUME, sounds, validDuration } from "./timer";
import type { SoundId } from "./timer";

export type Phase = "focus" | "break";
export type DeepWorkSettings = {
  focus: number; // Seconds
  rest: number; // Seconds
  sound: SoundId;
  volume: number;
};

const KEY = "quadra.deepwork.v1";
const defaults: DeepWorkSettings = {
  focus: 25 * 60,
  rest: 5 * 60,
  sound: "chime",
  volume: 70,
};

function load(): DeepWorkSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!saved || typeof saved !== "object") return defaults;
    return {
      focus: validDuration(saved.focus) ? saved.focus : defaults.focus,
      rest: validDuration(saved.rest) ? saved.rest : defaults.rest,
      sound: sounds.some((s) => s.id === saved.sound)
        ? saved.sound
        : defaults.sound,
      volume:
        typeof saved.volume === "number" &&
        saved.volume >= MIN_VOLUME &&
        saved.volume <= 100
          ? saved.volume
          : defaults.volume,
    };
  } catch {
    return defaults;
  }
}

// Alternates focus and break until stopped. Lives in App so it keeps going
// while other pages are open.
export function useDeepWork(onChange: (message: string) => void) {
  const [settings, setSettings] = useState(load);
  const [status, setStatus] = useState<"idle" | "running" | "paused">("idle");
  const [phase, setPhase] = useState<Phase>("focus");
  const [remaining, setRemaining] = useState(settings.focus);
  const [sessions, setSessions] = useState(0);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const deadline = useRef(0);
  const pausedWith = useRef(0);
  const current = useRef({ settings, phase, sessions, onChange });
  current.current = { settings, phase, sessions, onChange };

  function updateSettings(change: Partial<DeepWorkSettings>) {
    const next = { ...settings, ...change };
    setSettings(next);
    if (status === "idle") {
      setPhase("focus");
      setRemaining(next.focus);
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // It still works; the settings just won't be remembered.
    }
  }

  async function play(times = 1) {
    const { sound, volume } = current.current.settings;
    setSoundBlocked(!(await playSound(sound, volume, times)));
  }

  useEffect(() => {
    if (status !== "running") return;
    function tick() {
      const now = Date.now();
      if (now >= deadline.current) {
        const { settings, phase, sessions, onChange } = current.current;
        const toBreak = phase === "focus";
        const next: Phase = toBreak ? "break" : "focus";
        const length = toBreak ? settings.rest : settings.focus;
        if (toBreak) setSessions(sessions + 1);
        setPhase(next);
        current.current.phase = next;
        deadline.current = now + length * 1000;
        void play(toBreak ? 2 : 3);
        onChange(
          toBreak
            ? `Focus session done. Take a ${Math.round(length / 60) || 1} min break.`
            : "Break over. Time to focus.",
        );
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
    phase,
    remaining,
    sessions,
    soundBlocked,
    preview: () => void play(),
    start: () => run((phase === "focus" ? settings.focus : settings.rest) * 1000),
    pause() {
      pausedWith.current = Math.max(1, deadline.current - Date.now());
      stopSound();
      setStatus("paused");
    },
    resume: () => run(pausedWith.current),
    reset() {
      stopSound();
      setStatus("idle");
      setPhase("focus");
      setSessions(0);
      setRemaining(settings.focus);
    },
    skip() {
      const next: Phase = phase === "focus" ? "break" : "focus";
      setPhase(next);
      run((next === "focus" ? settings.focus : settings.rest) * 1000);
    },
  };
}

export type DeepWork = ReturnType<typeof useDeepWork>;
