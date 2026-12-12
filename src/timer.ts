export type SoundId = "chime" | "bell" | "beep";
export type TimerSettings = {
  duration: number; // Seconds
  repeat: boolean;
  sound: SoundId;
  volume: number; // Percent
};

export const TIMER_STORAGE_KEY = "quadra.timer.v1";
export const MAX_DURATION = 24 * 60 * 60;
export const MIN_VOLUME = 10;
export const sounds: { id: SoundId; label: string }[] = [
  { id: "chime", label: "Chime" },
  { id: "bell", label: "Bell" },
  { id: "beep", label: "Beep" },
];
export const defaultTimer: TimerSettings = {
  duration: 5 * 60,
  repeat: false,
  sound: "chime",
  volume: 70,
};

export function validDuration(seconds: number): boolean {
  return Number.isInteger(seconds) && seconds >= 1 && seconds <= MAX_DURATION;
}

export function parseTimerSettings(raw: string | null): TimerSettings {
  let saved: Partial<TimerSettings> | null = null;
  try {
    saved = JSON.parse(raw ?? "null");
  } catch {
    // Unreadable preferences fall back to the defaults.
  }
  if (!saved || typeof saved !== "object") return defaultTimer;
  return {
    duration: validDuration(saved.duration as number)
      ? saved.duration!
      : defaultTimer.duration,
    repeat: saved.repeat === true,
    sound: sounds.some((sound) => sound.id === saved.sound)
      ? saved.sound!
      : defaultTimer.sound,
    volume:
      typeof saved.volume === "number" &&
      saved.volume >= MIN_VOLUME &&
      saved.volume <= 100
        ? saved.volume
        : defaultTimer.volume,
  };
}

export function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${String(minutes).padStart(2, "0")}:${seconds}`;
}

export function formatStopwatch(milliseconds: number): string {
  const hundredths = Math.floor(milliseconds / 10);
  return `${formatTime(Math.floor(hundredths / 100))}.${String(hundredths % 100).padStart(2, "0")}`;
}

export function describeDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return [minutes && `${minutes} min`, seconds && `${seconds} sec`]
    .filter(Boolean)
    .join(" ");
}

// Stay on the original rhythm. Intervals missed while asleep are skipped
// rather than sounded all at once.
export function nextDeadline(
  deadline: number,
  interval: number,
  now: number,
): number {
  if (now < deadline) return deadline;
  return deadline + (Math.floor((now - deadline) / interval) + 1) * interval;
}
