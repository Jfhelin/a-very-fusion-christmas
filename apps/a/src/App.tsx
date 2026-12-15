import { useEffect, useState, useSyncExternalStore } from 'react';
import { MATCH_STEPS } from './sim/constants';
import { FORMATION_NAMES, type FormationName } from './sim/formations';
import { EventLog, HeatPanel, StatsPanel } from './ui/Panels';
import { PitchCanvas } from './ui/PitchCanvas';
import { Timeline } from './ui/Timeline';
import { formatClock, MatchController } from './ui/controller';

const SPEEDS = [0.5, 1, 2, 4];

function randomSeed(): string {
  return Math.random().toString(36).slice(2, 8);
}

export default function App() {
  const [controller] = useState(() => new MatchController('demo-1', '4-3-3', '4-4-2'));
  const ui = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  const [seedDraft, setSeedDraft] = useState(ui.seed);

  useEffect(() => {
    controller.start();
    if (!controller.reducedMotion) controller.play();
    return () => controller.stop();
  }, [controller]);

  const applySeed = (seed: string, home = ui.home, away = ui.away) => {
    const s = seed.trim() || 'demo-1';
    setSeedDraft(s);
    controller.configure(s, home, away);
    if (!controller.reducedMotion) controller.play();
  };

  const { stats } = ui;
  const live = ui.cursor >= ui.frontier;

  return (
    <div className="app">
      <header className="top">
        <h1>Soccer Match Analyzer</h1>
        <form
          className="config"
          onSubmit={(e) => {
            e.preventDefault();
            applySeed(seedDraft);
          }}
        >
          <label className="field">
            Seed
            <input value={seedDraft} onChange={(e) => setSeedDraft(e.target.value)} spellCheck={false} autoComplete="off" maxLength={40} />
          </label>
          <label className="field">
            Home
            <select value={ui.home} onChange={(e) => applySeed(seedDraft, e.target.value as FormationName, ui.away)}>
              {FORMATION_NAMES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <label className="field">
            Away
            <select value={ui.away} onChange={(e) => applySeed(seedDraft, ui.home, e.target.value as FormationName)}>
              {FORMATION_NAMES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <button type="submit" className="btn primary">Restart</button>
          <button type="button" className="btn" onClick={() => applySeed(randomSeed())}>Random seed</button>
        </form>
      </header>

      <main className="layout">
        <section className="stage" aria-label="Match">
          <div className="scoreboard" aria-live="off">
            <span className="team home">Home <small>{ui.home}</small></span>
            <span className="score" aria-label={`Score ${stats.goals[0]} to ${stats.goals[1]}`}>
              {stats.goals[0]} – {stats.goals[1]}
            </span>
            <span className="team away"><small>{ui.away}</small> Away</span>
            <span className="clock" aria-label={`Match time ${formatClock(ui.cursor)}`}>{formatClock(ui.cursor)}</span>
          </div>

          <PitchCanvas
            controller={controller}
            label={`Pitch 105 by 68 metres. ${formatClock(ui.cursor)}. Home ${stats.goals[0]}, Away ${stats.goals[1]}. Possession ${stats.possession.home} to ${stats.possession.away} percent.`}
          />

          <ul className="key" aria-label="Pitch legend">
            <li><i className="sw home-c" /> Home (circles)</li>
            <li><i className="sw away-s" /> Away (squares)</li>
            <li><i className="sw ring" /> Offside position (at the pass)</li>
            <li><i className="sw badge">OFFSIDE</i> Offside offence</li>
            <li><i className="sw line home-l" /> Home offside line</li>
            <li><i className="sw line away-l" /> Away offside line</li>
          </ul>

          <div className="transport" role="group" aria-label="Playback">
            <button type="button" className="btn primary wide" onClick={() => controller.togglePlay()} aria-pressed={ui.playing} disabled={ui.fastForwarding}>
              {ui.playing ? '⏸ Pause' : '▶ Play'}
            </button>
            <div className="seg" role="group" aria-label="Playback speed">
              {SPEEDS.map((s) => (
                <button key={s} type="button" className={`segbtn ${ui.speed === s ? 'on' : ''}`} aria-pressed={ui.speed === s} onClick={() => controller.setSpeed(s)}>
                  {s}×
                </button>
              ))}
            </div>
            <button type="button" className="btn" onClick={() => controller.seek(ui.frontier)} disabled={live || ui.fastForwarding}>Jump to latest</button>
            <button type="button" className="btn" onClick={() => controller.simulateToFullTime()} disabled={ui.fastForwarding || (ui.finished && live)}>
              {ui.fastForwarding ? `Simulating… ${Math.round((ui.frontier / MATCH_STEPS) * 100)}%` : 'Simulate to full time'}
            </button>
            <label className="check">
              <input type="checkbox" checked={ui.showLines} onChange={(e) => controller.setShowLines(e.target.checked)} />
              Offside lines
            </label>
          </div>

          <Timeline controller={controller} ui={ui} />
          <p className="sr-only" role="status">{ui.finished ? 'Full time' : ''}</p>
        </section>

        <aside className="side" aria-label="Analysis">
          <StatsPanel controller={controller} ui={ui} />
          <HeatPanel controller={controller} ui={ui} />
          <EventLog controller={controller} ui={ui} />
        </aside>
      </main>
    </div>
  );
}
