import { useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, Volume2 } from "lucide-react";
import Digits from "./Digits";
import { formatTime, MIN_VOLUME, sounds, validDuration } from "./timer";
import type { SoundId } from "./timer";
import type { DeepWork } from "./useDeepWork";

const minutes = (seconds: number) => String(Math.round(seconds / 60));
const readMinutes = (value: string) => {
  const seconds = Number(value) * 60;
  return validDuration(seconds) ? seconds : 0;
};

export default function DeepWorkView({ deepWork }: { deepWork: DeepWork }) {
  const { settings, status, phase, remaining, sessions } = deepWork;
  const [focus, setFocus] = useState(minutes(settings.focus));
  const [rest, setRest] = useState(minutes(settings.rest));
  const valid = readMinutes(focus) > 0 && readMinutes(rest) > 0;
  const idle = status === "idle";
  const total = phase === "focus" ? settings.focus : settings.rest;

  return (
    <div className="timer-layout">
      <section
        className={`timer-panel timer-clock ${status} phase-${phase}`}
        aria-label="Deep work"
      >
        <p className="timer-phase">
          {phase === "focus" ? "Deep work" : "Break"}
        </p>
        <div
          className="timer-time"
          role="timer"
          aria-label={`${formatTime(remaining)} remaining`}
        >
          <Digits value={formatTime(remaining)} />
        </div>
        <div
          className="timer-progress"
          role="progressbar"
          aria-label="Time elapsed"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={total - remaining}
        >
          <span style={{ width: `${100 - (remaining / total) * 100}%` }} />
        </div>
        <p className="timer-status" role="status">
          {status === "running"
            ? phase === "focus"
              ? "Focus. A break follows automatically"
              : "Rest. Focus restarts automatically"
            : status === "paused"
              ? "Paused"
              : "Ready when you are"}
        </p>
        <p className="timer-alerts">
          {sessions > 0
            ? `${sessions} ${sessions === 1 ? "session" : "sessions"} completed`
            : " "}
        </p>
        <div className="timer-actions">
          {status === "running" ? (
            <button className="button primary" onClick={deepWork.pause}>
              <Pause size={16} />
              Pause
            </button>
          ) : (
            <button
              className="button primary"
              disabled={!valid}
              onClick={status === "paused" ? deepWork.resume : deepWork.start}
            >
              <Play size={16} />
              {status === "paused" ? "Resume" : "Start"}
            </button>
          )}
          <button
            className="button secondary"
            disabled={idle}
            onClick={deepWork.skip}
          >
            <SkipForward size={15} />
            Skip
          </button>
          <button
            className="button secondary"
            disabled={idle}
            onClick={deepWork.reset}
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
        {deepWork.soundBlocked && (
          <p className="timer-error" role="alert">
            This browser is blocking sound. Allow audio for this site, then
            choose Test sound.
          </p>
        )}
      </section>
      <section className="timer-panel task-form" aria-label="Deep work settings">
        <fieldset disabled={!idle}>
          <legend>Cycle</legend>
          <div className="timer-duration">
            <label>
              Focus (minutes)
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={focus}
                aria-invalid={!readMinutes(focus)}
                onChange={(e) => {
                  setFocus(e.target.value);
                  const s = readMinutes(e.target.value);
                  if (s) deepWork.updateSettings({ focus: s });
                }}
              />
            </label>
            <label>
              Break (minutes)
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={rest}
                aria-invalid={!readMinutes(rest)}
                onChange={(e) => {
                  setRest(e.target.value);
                  const s = readMinutes(e.target.value);
                  if (s) deepWork.updateSettings({ rest: s });
                }}
              />
            </label>
          </div>
          <p className={valid ? "timer-hint" : "timer-error"}>
            {valid
              ? idle
                ? "Repeats until you reset it."
                : "Reset to change the cycle."
              : "Use whole minutes, up to 24 hours."}
          </p>
        </fieldset>
        <label>
          Sound
          <select
            aria-label="Sound"
            value={settings.sound}
            onChange={(e) =>
              deepWork.updateSettings({ sound: e.target.value as SoundId })
            }
          >
            {sounds.map((sound) => (
              <option key={sound.id} value={sound.id}>
                {sound.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Volume
          <input
            type="range"
            min={MIN_VOLUME}
            max={100}
            step={5}
            value={settings.volume}
            aria-valuetext={`${settings.volume}%`}
            onChange={(e) =>
              deepWork.updateSettings({ volume: Number(e.target.value) })
            }
          />
        </label>
        <button className="button secondary" onClick={deepWork.preview}>
          <Volume2 size={16} />
          Test sound
        </button>
      </section>
    </div>
  );
}
