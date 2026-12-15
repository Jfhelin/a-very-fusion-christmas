import { useState } from 'react';
import { STEP_HZ } from '../sim/constants';
import { formatClock, type MatchController, type UiState } from './controller';

interface Props {
  controller: MatchController;
  ui: UiState;
}

const KEY_STEP: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -60, PageUp: 60 };

/** Scrubbable replay slider covering everything simulated so far. */
export function Timeline({ controller, ui }: Props) {
  const [drag, setDrag] = useState<number | null>(null);
  const max = Math.max(ui.frontier, 1);
  const value = Math.min(drag ?? ui.cursor, max);
  const pct = (value / max) * 100;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    let delta: number | null = null;
    if (e.key === 'Home') { e.preventDefault(); controller.seek(0); return; }
    if (e.key === 'End') { e.preventDefault(); controller.seek(ui.frontier); return; }
    if (e.key in KEY_STEP) delta = KEY_STEP[e.key] * STEP_HZ * (e.shiftKey ? 10 : 1);
    if (delta !== null) {
      e.preventDefault();
      controller.seekBy(delta);
    }
  };

  const end = () => {
    setDrag(null);
    controller.endScrub();
  };

  return (
    <div className="timeline">
      <div className="tl-times" aria-hidden="true">
        <span>{formatClock(value)}</span>
        <span>
          recorded {formatClock(ui.frontier)} · full time 90:00
        </span>
      </div>
      <div className="tl-track" style={{ ['--fill' as string]: `${pct}%` }}>
        <input
          type="range"
          className="tl-slider"
          min={0}
          max={max}
          step={1}
          value={value}
          aria-label="Replay position"
          aria-valuetext={`${formatClock(value)} of ${formatClock(ui.frontier)} recorded`}
          onPointerDown={() => controller.beginScrub()}
          onPointerUp={end}
          onPointerCancel={end}
          onBlur={end}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            const v = Number(e.target.value);
            setDrag(v);
            controller.seek(v);
          }}
        />
        <div className="tl-marks" aria-hidden="true">
          {ui.eventMarks.map((m, i) => (
            <span key={i} className={`tl-mark ${m.type}`} style={{ left: `${(m.step / max) * 100}%` }} />
          ))}
        </div>
      </div>
      <p className="hint">
        Arrow keys: ±1 s · Shift+Arrow: ±10 s · PageUp/PageDown: ±1 min · Home/End. Markers: <span className="dot goal" /> goal <span className="dot offence" /> offside offence.
      </p>
    </div>
  );
}
