import { useState } from "react";
import { Pause, Play, Plus, RotateCcw, Trash2, Volume2 } from "lucide-react";
import Digits from "./Digits";
import {
  describeDuration,
  formatTime,
  MAX_DURATION,
  MIN_VOLUME,
  sounds,
  timerLabel,
  validDuration,
} from "./timer";
import type { SoundId, TimerItem } from "./timer";
import type { Timers } from "./useTimer";

const presets = [30, 60, 5 * 60, 10 * 60, 25 * 60];

function splitDuration(duration: number) {
  return {
    minutes: String(Math.floor(duration / 60)),
    seconds: String(duration % 60),
  };
}

// The length in seconds, or 0 when the fields don't make a valid one.
function readDuration(fields: { minutes: string; seconds: string }) {
  const minutes = Number(fields.minutes);
  const seconds = Number(fields.seconds);
  const total = minutes * 60 + seconds;
  return minutes >= 0 && seconds >= 0 && validDuration(total) ? total : 0;
}

export default function TimerView({ timers }: { timers: Timers }) {
  const { items } = timers;
  return (
    <>
      <div className="timer-list">
        {items.map((item, index) => (
          <TimerCard
            key={item.id}
            item={item}
            label={timerLabel(item, index, items.length)}
            timers={timers}
            removable={items.length > 1}
          />
        ))}
      </div>
      {timers.canAdd && (
        <button className="button secondary timer-add" onClick={timers.add}>
          <Plus size={16} />
          Add timer
        </button>
      )}
    </>
  );
}

function TimerCard({
  item,
  label,
  timers,
  removable,
}: {
  item: TimerItem;
  label: string;
  timers: Timers;
  removable: boolean;
}) {
  const { id, settings } = item;
  const { status, remaining, alerts } = timers.runs[id];
  const updateSettings = (change: Partial<typeof settings>) =>
    timers.updateSettings(id, change);
  const [fields, setFields] = useState(() => splitDuration(settings.duration));
  const duration = readDuration(fields);
  const valid = duration > 0;
  const active = status === "running" || status === "paused";
  const length = describeDuration(settings.duration);

  function changeField(change: Partial<typeof fields>) {
    const next = { ...fields, ...change };
    setFields(next);
    const total = readDuration(next);
    if (total) updateSettings({ duration: total });
  }
  // Typing 90 seconds becomes 1 minute and 30 seconds.
  function tidyFields() {
    if (valid) setFields(splitDuration(duration));
  }

  const message =
    status === "running"
      ? settings.repeat
        ? `Sounding every ${length}`
        : `Sounding once after ${length}`
      : status === "paused"
        ? "Paused"
        : status === "done"
          ? "Time’s up"
          : "Ready when you are";

  return (
    <div className="timer-layout">
      <section
        className={`timer-panel timer-clock ${status}`}
        aria-label={label}
      >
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
          aria-valuemax={settings.duration}
          aria-valuenow={settings.duration - remaining}
        >
          <span
            style={{
              width: `${100 - (remaining / settings.duration) * 100}%`,
            }}
          />
        </div>
        <p className="timer-status" role="status">
          {message}
        </p>
        <p className="timer-alerts">
          {settings.repeat && alerts > 0
            ? `${alerts} ${alerts === 1 ? "alert" : "alerts"} so far`
            : " "}
        </p>
        <div className="timer-actions">
          {status === "running" ? (
            <button className="button primary" onClick={() => timers.pause(id)}>
              <Pause size={16} />
              Pause
            </button>
          ) : (
            <button
              className="button primary"
              disabled={!valid}
              onClick={() =>
                status === "paused" ? timers.resume(id) : timers.start(id)
              }
            >
              <Play size={16} />
              {status === "paused"
                ? "Resume"
                : status === "done"
                  ? "Start again"
                  : "Start"}
            </button>
          )}
          <button
            className="button secondary"
            disabled={status === "idle"}
            onClick={() => timers.reset(id)}
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
        {timers.soundBlocked && (
          <p className="timer-error" role="alert">
            This browser is blocking sound. Allow audio for this site, then
            choose Test sound.
          </p>
        )}
      </section>
      <section className="timer-panel task-form" aria-label={`${label} settings`}>
        <label>
          Name
          <input
            type="text"
            maxLength={40}
            placeholder="e.g. Deep work, Break"
            value={item.name}
            onChange={(e) => timers.rename(id, e.target.value)}
          />
        </label>
        <fieldset disabled={active}>
          <legend>Sound an alert after</legend>
          <div className="timer-duration">
            <label>
              Minutes
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_DURATION / 60}
                value={fields.minutes}
                onChange={(e) => changeField({ minutes: e.target.value })}
                onBlur={tidyFields}
                aria-invalid={!valid}
                aria-describedby={`timer-duration-hint-${id}`}
              />
            </label>
            <label>
              Seconds
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={fields.seconds}
                onChange={(e) => changeField({ seconds: e.target.value })}
                onBlur={tidyFields}
                aria-invalid={!valid}
                aria-describedby={`timer-duration-hint-${id}`}
              />
            </label>
          </div>
          <div className="timer-presets" role="group" aria-label="Presets">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={duration === preset ? "selected" : ""}
                aria-pressed={duration === preset}
                onClick={() => {
                  setFields(splitDuration(preset));
                  updateSettings({ duration: preset });
                }}
              >
                {describeDuration(preset)}
              </button>
            ))}
          </div>
          <p
            id={`timer-duration-hint-${id}`}
            className={valid ? "timer-hint" : "timer-error"}
          >
            {!valid
              ? "Use whole numbers, from 1 second up to 24 hours."
              : active
                ? "Reset the timer to change its length."
                : "Anything from 1 second to 24 hours."}
          </p>
        </fieldset>
        <label className="timer-repeat">
          <input
            type="checkbox"
            checked={settings.repeat}
            onChange={(e) => updateSettings({ repeat: e.target.checked })}
          />
          <span>
            Repeat
            <small>Keep sounding at this interval until you stop it.</small>
          </span>
        </label>
        <label>
          Sound
          <select
            aria-label="Sound"
            value={settings.sound}
            onChange={(e) =>
              updateSettings({ sound: e.target.value as SoundId })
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
            onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
          />
        </label>
        <button className="button secondary" onClick={() => timers.preview(id)}>
          <Volume2 size={16} />
          Test sound
        </button>
        {removable && (
          <button
            className="button secondary"
            onClick={() => timers.remove(id)}
          >
            <Trash2 size={15} />
            Remove timer
          </button>
        )}
      </section>
    </div>
  );
}
