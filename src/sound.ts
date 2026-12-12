import type { SoundId } from "./timer";

type Tone = {
  type: OscillatorType;
  notes: { frequency: number; at: number; level: number }[];
  decay: number;
};

// Sounds are synthesized, so there are no audio files to download.
const tones: Record<SoundId, Tone> = {
  chime: {
    type: "sine",
    notes: [
      { frequency: 659.25, at: 0, level: 0.5 },
      { frequency: 880, at: 0.16, level: 0.5 },
    ],
    decay: 0.65,
  },
  bell: {
    type: "sine",
    notes: [
      { frequency: 523.25, at: 0, level: 0.45 },
      { frequency: 1046.5, at: 0, level: 0.25 },
      { frequency: 1569.75, at: 0, level: 0.15 },
    ],
    decay: 0.95,
  },
  beep: {
    type: "square",
    notes: [
      { frequency: 880, at: 0, level: 0.2 },
      { frequency: 880, at: 0.2, level: 0.2 },
    ],
    decay: 0.13,
  },
};

let context: AudioContext | undefined;
let current: GainNode | undefined;

// Browsers allow audio only after a click or key press, so call this from one.
export async function unlockSound(): Promise<boolean> {
  try {
    context ??= new AudioContext();
    // When audio is blocked, resume() can stay pending instead of failing.
    if (context.state !== "running")
      await Promise.race([
        context.resume(),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);
    return context.state === "running";
  } catch {
    return false;
  }
}

export function stopSound() {
  current?.disconnect();
  current = undefined;
}

export async function playSound(
  id: SoundId,
  volume: number,
  times = 1,
): Promise<boolean> {
  if (!(await unlockSound()) || !context) return false;
  stopSound();
  const output = context.createGain();
  output.gain.value = volume / 100;
  output.connect(context.destination);
  current = output;
  const { type, notes, decay } = tones[id];
  for (let repeat = 0; repeat < times; repeat++) {
    for (const note of notes) {
      const start = context.currentTime + 0.02 + repeat + note.at;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = note.frequency;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(note.level, start + 0.01);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + decay);
      oscillator.connect(envelope).connect(output);
      oscillator.start(start);
      oscillator.stop(start + decay);
    }
  }
  return true;
}
