import { useState } from 'react';
import { playerNumber } from '../sim/simulation';
import type { HeatMode } from '../sim/heatmap';
import { formatClock, type MatchController, type UiState } from './controller';

interface Props {
  controller: MatchController;
  ui: UiState;
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const teamName = (t: number) => (t === 0 ? 'Home' : 'Away');
const playerLabel = (i: number) => `${teamName(i < 11 ? 0 : 1)} #${playerNumber(i)}`;

export function StatsPanel({ ui }: Props) {
  const { stats, distances } = ui;
  const { home, away } = stats.possession;
  const sum = (from: number) => distances.slice(from, from + 11).reduce((a, b) => a + b, 0);
  return (
    <section className="panel" aria-labelledby="stats-h">
      <h2 id="stats-h">Match stats</h2>
      <div className="poss" role="img" aria-label={`Possession: Home ${home} percent, Away ${away} percent`}>
        <div className="poss-bar" aria-hidden="true">
          <span className="poss-home" style={{ width: `${home}%` }} />
          <span className="poss-away" style={{ width: `${away}%` }} />
        </div>
        <div className="poss-labels" aria-hidden="true">
          <b>{home}%</b>
          <span>Possession</span>
          <b>{away}%</b>
        </div>
      </div>
      <table className="stats">
        <caption className="sr-only">Team statistics</caption>
        <thead>
          <tr><th scope="col">Stat</th><th scope="col" className="home">Home</th><th scope="col" className="away">Away</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Goals</th><td>{stats.goals[0]}</td><td>{stats.goals[1]}</td></tr>
          <tr><th scope="row">Possession</th><td>{home}%</td><td>{away}%</td></tr>
          <tr><th scope="row">Passes (completed / played)</th><td>{stats.completed[0]} / {stats.passes[0]}</td><td>{stats.completed[1]} / {stats.passes[1]}</td></tr>
          <tr><th scope="row">Shots</th><td>{stats.shots[0]}</td><td>{stats.shots[1]}</td></tr>
          <tr><th scope="row">Offside positions</th><td>{stats.offsidePositions[0]}</td><td>{stats.offsidePositions[1]}</td></tr>
          <tr><th scope="row">Offside offences</th><td>{stats.offences[0]}</td><td>{stats.offences[1]}</td></tr>
          <tr><th scope="row">Distance covered</th><td>{fmt(sum(0))} m</td><td>{fmt(sum(11))} m</td></tr>
        </tbody>
      </table>
      <details>
        <summary>Distance per player (metres)</summary>
        <div className="dist-grid">
          {[0, 11].map((from) => (
            <table key={from} className="stats compact">
              <caption className={from === 0 ? 'home' : 'away'}>{teamName(from === 0 ? 0 : 1)}</caption>
              <tbody>
                {distances.slice(from, from + 11).map((d, k) => (
                  <tr key={k}><th scope="row">#{playerNumber(from + k)}</th><td>{fmt(d)} m</td></tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </details>
    </section>
  );
}

const MODES: { id: HeatMode; label: string }[] = [
  { id: 'team', label: 'Whole team' },
  { id: 'player', label: 'Single player' },
  { id: 'possession', label: 'Possession only' },
];

export function HeatPanel({ controller, ui }: Props) {
  const h = ui.heat;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const exportPng = async () => {
    setBusy(true);
    setErr('');
    try {
      const { blob, filename } = await controller.exportHeatPng();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel" aria-labelledby="heat-h">
      <h2 id="heat-h">Heatmap</h2>
      <label className="check">
        <input type="checkbox" checked={h.enabled} onChange={(e) => controller.setHeat({ enabled: e.target.checked })} />
        Show heatmap on pitch
      </label>
      <fieldset>
        <legend>Mode</legend>
        <div className="seg" role="radiogroup" aria-label="Heatmap mode">
          {MODES.map((m) => (
            <label key={m.id} className={h.mode === m.id ? 'on' : ''}>
              <input type="radio" name="heat-mode" value={m.id} checked={h.mode === m.id} onChange={() => controller.setHeat({ mode: m.id })} />
              <span>{m.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="row">
        {h.mode === 'player' ? (
          <label className="field">
            Player
            <select value={h.player} onChange={(e) => controller.setHeat({ player: Number(e.target.value) })}>
              {Array.from({ length: 22 }, (_, i) => (
                <option key={i} value={i}>{playerLabel(i)}{i % 11 === 0 ? ' (GK)' : ''}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="field">
            Team
            <select value={h.team} onChange={(e) => controller.setHeat({ team: Number(e.target.value) as 0 | 1 })}>
              <option value={0}>Home</option>
              <option value={1}>Away</option>
            </select>
          </label>
        )}
        <label className="field grow">
          Gaussian σ: <output>{h.sigma.toFixed(1)} m</output>
          <input type="range" min={1} max={10} step={0.5} value={h.sigma} onChange={(e) => controller.setHeat({ sigma: Number(e.target.value) })} aria-valuetext={`${h.sigma.toFixed(1)} metres`} />
        </label>
      </div>
      <div className="legend" aria-hidden="true">
        <span>low</span>
        <span className="ramp" />
        <span>high</span>
      </div>
      <p className="hint">
        {ui.heatSeconds > 0
          ? `Densities integrate to 1 over the pitch (${formatClock(Math.round(ui.heatSeconds * 60))} of data). Hottest cell: ${ui.heatPeakPct.toFixed(1)}% of the time per 100 m². Tip: click a player on the pitch.`
          : 'No data yet for this selection.'}
      </p>
      <button type="button" className="btn" onClick={exportPng} disabled={busy}>
        {busy ? 'Exporting…' : 'Export heatmap as PNG'}
      </button>
      {err && <p role="alert" className="err">{err}</p>}
    </section>
  );
}

const ICON: Record<string, string> = { goal: '⚽', shot: '🎯', save: '🧤', offence: '🚩', 'offside-position': '▫', turnover: '↺', out: '↗', kickoff: '●' };

export function EventLog({ controller, ui }: Props) {
  return (
    <section className="panel" aria-labelledby="ev-h">
      <h2 id="ev-h">Events</h2>
      {ui.events.length === 0 ? <p className="hint">Nothing yet.</p> : null}
      <ol className="events" role="log" aria-live="off" aria-label="Match events, newest first">
        {ui.events.filter((e) => e.type !== 'turnover').slice(0, 40).map((e, i) => (
          <li key={`${e.step}-${i}`} className={`ev ${e.type}`}>
            <button type="button" onClick={() => controller.seek(Math.max(0, e.step - 120))} aria-label={`Replay from just before ${formatClock(e.step)}: ${e.text}`}>
              <time>{formatClock(e.step)}</time>
              <span aria-hidden="true">{ICON[e.type] ?? '•'}</span>
              <span className={e.team === 0 ? 'home' : 'away'}>{e.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
