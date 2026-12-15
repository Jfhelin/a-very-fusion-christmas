import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Check,
  ChevronDown, CircleHelp, Crosshair, Flag, FlaskConical, Layers3,
  Maximize2, Pause, Play, RotateCcw, Settings2, Shield, SkipBack, SkipForward,
  SlidersHorizontal, Users, X,
} from 'lucide-react';
import { FixedClock, MATCH_TICKS, Replay, magnitude, possessionPercent, type Formation, type State, type Team } from './simulation';
import { gaussian, heatmapCanvas, occupancy, type HeatFilter } from './heatmap';
import { drawPitch, type PitchOptions } from './Pitch';
import type { HeatRequest, HeatResponse } from './heat.worker';

const clockText = (tick: number) => `${String(Math.floor(tick / 3600)).padStart(2, '0')}:${String(Math.floor(tick / 60) % 60).padStart(2, '0')}`;
const teamNames = ['Northside FC', 'Eastbridge United'];
const initialSeed = 'FIELDWORK-2026';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollBehavior = (): ScrollBehavior => reducedMotion() ? 'instant' : 'smooth';
function Crest({ away = false, small = false }: { away?: boolean; small?: boolean }) {
  return <div className={`crest ${away ? 'away' : ''} ${small ? 'small' : ''}`} aria-hidden="true"><Shield strokeWidth={1.4} /><span>{away ? 'EU' : 'N'}</span></div>;
}
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <button className={`toggle ${checked ? 'on' : ''}`} role="switch" aria-checked={checked} aria-label={label} onClick={onChange}><span /></button>;
}

export default function App() {
  const [initialReplay] = useState(() => new Replay(initialSeed, '4-3-3'));
  const replayRef = useRef<Replay>(initialReplay);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pitchRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef(new FixedClock());
  const [snapshot, setSnapshot] = useState<State>(() => structuredClone(replayRef.current.current));
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [fps, setFps] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [seed, setSeed] = useState(initialSeed);
  const [appliedSeed, setAppliedSeed] = useState(initialSeed);
  const [formation, setFormation] = useState<Formation>('4-3-3');
  const [heatEnabled, setHeatEnabled] = useState(false);
  const [lines, setLines] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [team, setTeam] = useState<Team>(0);
  const [mode, setMode] = useState<'team' | 'player' | 'possession'>('team');
  const [selected, setSelected] = useState<number | null>(null);
  const [sigma, setSigma] = useState(4);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState(false);
  const [roster, setRoster] = useState(false);
  const [help, setHelp] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const heatRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const heatSent = useRef(0);
  const heatRequest = useRef(0);
  const [heatRevision, setHeatRevision] = useState(0);
  const headTick = replayRef.current.head.tick;
  const config = useRef({ playing, speed, lines, numbers, selected, heatEnabled, team });
  config.current = { playing, speed, lines, numbers, selected, heatEnabled, team };
  const filters = useRef<HeatFilter>({ team, player: null, possessionOnly: false });
  filters.current = { team, player: mode === 'player' ? selected ?? team * 11 : null, possessionOnly: mode === 'possession' };

  const refresh = useCallback(() => {
    setSnapshot(structuredClone(replayRef.current.current));
    setHeatRevision(n => n + 1);
  }, []);

  const reset = (nextFormation: Formation = formation) => {
    if (!seed.trim()) { setMessage('Enter a seed before starting a new match.'); return; }
    replayRef.current = new Replay(seed, nextFormation);
    setAppliedSeed(seed);
    workerRef.current?.postMessage({ type: 'reset' } satisfies HeatRequest);
    heatSent.current = 0; heatRequest.current++;
    clockRef.current.reset(); heatRef.current = null;
    setFormation(nextFormation); refresh();
    setMessage('New match started. Same seed, same story.');
  };

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    let frame = 0, last = 0, lastUi = 0, fpsStart = 0, frameCount = 0;
    const visibility = () => { last = 0; fpsStart = 0; frameCount = 0; clockRef.current.reset(); };
    document.addEventListener('visibilitychange', visibility);
    const render = (now: number) => {
      const elapsed = last ? (now - last) / 1000 : 0;
      last = now;
      if (!fpsStart) fpsStart = now;
      frameCount++;
      if (now - fpsStart >= 1000) {
        setFps(Math.round((frameCount - 1) * 1000 / (now - fpsStart)));
        fpsStart = now; frameCount = 1;
      }
      let alpha = 1;
      if (config.current.playing && !document.hidden) {
        alpha = clockRef.current.frame(elapsed, config.current.speed, () => replayRef.current.advance());
      } else clockRef.current.reset();
      const canvas = canvasRef.current;
      if (canvas) {
        const { width, height } = canvas.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
          canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
        }
        const ctx = canvas.getContext('2d')!;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const options: PitchOptions = {
          lines: config.current.lines, numbers: config.current.numbers, selected: config.current.selected,
          heat: config.current.heatEnabled ? heatRef.current : null, heatTeam: config.current.team,
        };
        drawPitch(ctx, width, height, replayRef.current.current, replayRef.current.previous, alpha, options);
      }
      if (now - lastUi > 150) {
        setSnapshot(structuredClone(replayRef.current.current)); lastUi = now;
        if (replayRef.current.current.tick >= MATCH_TICKS) setPlaying(false);
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', visibility); };
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('./heat.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    heatSent.current = 0;
    worker.onmessage = (event: MessageEvent<HeatResponse>) => {
      if (event.data.id === heatRequest.current) heatRef.current = heatmapCanvas(event.data.density);
    };
    worker.onerror = event => setMessage(`Heatmap calculation failed: ${event.message}`);
    return () => { worker.terminate(); workerRef.current = null; };
  }, []);

  useEffect(() => {
    if (!heatEnabled) return;
    const update = () => {
      const replay = replayRef.current;
      const request: HeatRequest = {
        type: 'calculate', id: ++heatRequest.current, samples: replay.samples.slice(heatSent.current),
        tick: replay.current.tick, filter: filters.current, sigma,
      };
      heatSent.current = replay.samples.length;
      workerRef.current?.postMessage(request);
    };
    update();
    // The blurred texture is cached; rendering it costs one canvas draw, not 22 kernels/frame.
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, [heatEnabled, sigma, team, mode, selected, heatRevision]);

  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(''), 4500);
    return () => window.clearTimeout(id);
  }, [message]);
  useEffect(() => { if (help) dialogRef.current?.showModal(); else dialogRef.current?.close(); }, [help]);

  const seek = (tick: number) => {
    setPlaying(false); replayRef.current.seek(tick); clockRef.current.reset(); refresh();
  };
  const exportHeatmap = () => {
    const replay = replayRef.current;
    const texture = heatmapCanvas(gaussian(occupancy(replay.samples, replay.current.tick, filters.current), sigma));
    const output = document.createElement('canvas');
    output.width = 1680; output.height = 1160;
    const ctx = output.getContext('2d')!;
    ctx.fillStyle = '#12231a'; ctx.fillRect(0, 0, output.width, output.height);
    drawPitch(ctx, 1680, 1080, replay.current, replay.current, 1, { lines: false, numbers: false, selected: null, heat: texture, heatTeam: team, players: false });
    ctx.fillStyle = '#c1ef80'; ctx.font = '24px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`FIELDWORK / ${teamNames[team]} / ${mode} / ${clockText(replay.current.tick)}`, 54, 1110);
    ctx.fillStyle = '#a1b4a7'; ctx.font = '16px system-ui';
    ctx.fillText(`Seed: ${appliedSeed} · Gaussian σ ${sigma} m · Time-normalized probability density (m⁻²)`, 54, 1140);
    const anchor = document.createElement('a');
    anchor.download = `fieldwork-heatmap-${replay.current.tick}.png`;
    anchor.href = output.toDataURL('image/png'); anchor.click();
    setMessage('Heatmap exported as PNG.');
  };
  const possession = possessionPercent(snapshot);
  const totalDistance = [0, 1].map(t => snapshot.players.filter(p => p.team === t).reduce((sum, p) => sum + p.distance, 0));
  const currentPlayer = snapshot.players[selected ?? team * 11 + 6];
  const events = snapshot.events.filter(e => e.type !== 'pass').slice(-4).reverse();
  const passTotal = snapshot.passes[0] + snapshot.passes[1];
  const completionTotal = snapshot.completed[0] + snapshot.completed[1];
  const progress = snapshot.tick / Math.max(headTick, 1) * 100;
  const isLive = snapshot.tick >= headTick - 12;
  const distances = snapshot.players.map(p => p.distance);
  const maxDistance = Math.max(1, ...distances);
  const distancePath = distances.map((d, i) => `${i === 0 ? 'M' : 'L'}${i * 109 / 21} ${31 - d / maxDistance * 29}`).join(' ');

  return (
    <div className="app-shell">
      <aside className="rail" aria-label="Workspace navigation">
        <a className="brand-mark" href="#" aria-label="Fieldwork home"><span /><span /><span /></a>
        <div className="rail-links">
          <button className={!roster ? 'rail-button active' : 'rail-button'} title="Match overview" aria-label="Match overview" onClick={() => { setRoster(false); document.getElementById('overview')?.scrollIntoView({ behavior: scrollBehavior() }); }}><Layers3 size={21} /></button>
          <button className={`rail-button ${heatEnabled ? 'active' : ''}`} title="Toggle heatmap" aria-label="Toggle heatmap" aria-pressed={heatEnabled} onClick={() => setHeatEnabled(v => !v)}><Activity size={21} /></button>
          <button className={`rail-button ${roster ? 'active' : ''}`} title="Player analysis" aria-label="Player analysis" aria-pressed={roster} onClick={() => { setRoster(v => !v); setTimeout(() => document.getElementById('player-analysis')?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' }), 0); }}><Users size={21} /></button>
        </div>
        <div className="rail-bottom"><button className="rail-button" title="How it works" aria-label="How it works" onClick={() => setHelp(true)}><CircleHelp size={21} /></button><div className="avatar">FW</div></div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <a className="wordmark" href="#">fieldwork<span>®</span></a>
          <div className="breadcrumb"><span>Workspace</span><span className="slash">/</span><span>Match analyzer</span></div>
          <div className="topbar-right"><span className="engine-status"><span className="status-dot" />Engine online <span className="hz">60 Hz</span></span><button className="icon-button" title="Simulation settings" aria-label="Simulation settings" aria-expanded={settings} onClick={() => setSettings(v => !v)}><Settings2 size={18} /></button></div>
        </header>
        <main id="overview">
          <div className="page-heading">
            <div><div className="eyebrow"><span /> THE TACTICAL WORKSPACE</div><h1>Match overview<span>.</span></h1><p>A closer look at every move. A better understanding of the game.</p></div>
            <button className="button export-button" onClick={exportHeatmap}><ArrowDownToLine size={15} />Export heatmap <span className="filetype">PNG</span></button>
          </div>
          <section className="setup-bar" aria-label="Match configuration">
            <div className="setup-title"><SlidersHorizontal size={16} /><span>Match setup</span></div>
            <label className="formation-label">Formation <span className="select-wrap"><select value={formation} onChange={e => reset(e.target.value as Formation)} aria-label="Formation for both teams"><option>4-3-3</option><option>4-4-2</option><option>3-5-2</option></select><ChevronDown size={13} /></span></label>
            <div className="setup-divider" />
            <label className="seed-label">Match seed <input value={seed} onChange={e => setSeed(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') reset(); }} spellCheck={false} aria-label="Match seed" maxLength={64} /></label>
            <button className="reset-button" onClick={() => reset()} title="Restart match with this seed"><RotateCcw size={14} /><span>New match</span></button>
            <span className="deterministic"><FlaskConical size={13} />Deterministic simulation</span>
          </section>
          {settings && <div className="settings-panel"><div><strong>Pitch display</strong><span> Keep the detail that matters to you.</span></div><label>Player numbers <Toggle label="Player numbers" checked={numbers} onChange={() => setNumbers(v => !v)} /></label><label>Offside lines <Toggle label="Offside lines" checked={lines} onChange={() => setLines(v => !v)} /></label></div>}
          <div className="analysis-grid">
            <section className="match-card">
              <div className="match-card-heading"><div><span className="live-tag"><span />{snapshot.tick === MATCH_TICKS ? 'FULL TIME' : playing ? 'LIVE SIMULATION' : 'SIMULATION PAUSED'}</span><span className="match-type">Friendly match</span></div><button className="icon-button" aria-label="About this simulation" onClick={() => setHelp(true)}><CircleHelp size={16} /></button></div>
              <div className="scoreboard">
                <div className="score-team home-team"><Crest /><div><h2>Northside FC</h2><span><i className="team-dot home" />HOME <b>{formation}</b></span></div></div>
                <div className="score-center"><div className="score">{snapshot.score[0]}<span>:</span>{snapshot.score[1]}</div><span className="match-clock">{clockText(snapshot.tick)} <span className={playing ? 'clock-dot running' : 'clock-dot'} /></span></div>
                <div className="score-team away-team"><div><h2>Eastbridge United</h2><span><b>{formation}</b> AWAY<i className="team-dot away" /></span></div><Crest away /></div>
              </div>
              <div className="pitch-frame" ref={pitchRef}>
                <div className="pitch-topline"><span><span className="tiny-dot" />{heatEnabled ? 'SPATIAL DENSITY' : 'TACTICAL VIEW'}</span><span className="pitch-performance"><span title="Measured rendering frame rate">{fps ?? '—'} FPS</span><button aria-label="Expand pitch" title="Expand pitch" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen().catch(error => setMessage(`Fullscreen unavailable: ${String(error)}`)); else void pitchRef.current?.requestFullscreen().catch(error => setMessage(`Fullscreen unavailable: ${String(error)}`)); }}><Maximize2 size={14} /></button></span></div>
                <canvas ref={canvasRef} className="pitch-canvas" role="img" aria-label={`Live 105 by 68 meter pitch with 22 players. Northside attacks right. Match time ${clockText(snapshot.tick)}. Use player analysis to select a player.`} />
                <div className="pitch-bottomline"><span>NORTHSIDE FC <ArrowRight size={13} /></span><span><ArrowLeft size={13} /> EASTBRIDGE UNITED</span></div>
              </div>
              <div className="pitch-legend"><div><span><i className="team-dot home" />Northside FC</span><span><i className="team-dot away" />Eastbridge United</span><span className="offside-key"><i />Offside line</span></div><span className="units">REAL-WORLD SCALE <span>105 × 68 m</span></span></div>
              <div className="playback">
                <div className="timeline-row"><span className="timeline-time">{clockText(snapshot.tick)}</span><div className="timeline-track"><input type="range" min="0" max={Math.max(1, headTick)} value={snapshot.tick} step="1" onChange={e => seek(Number(e.target.value))} aria-label="Replay timeline" aria-valuetext={`${clockText(snapshot.tick)} of ${clockText(headTick)}`} style={{ '--progress': `${progress}%` } as React.CSSProperties} /></div><span className="timeline-end">{clockText(headTick)}</span></div>
                <div className="playback-controls">
                  <div className="transport"><button className="icon-button" title="Back 10 seconds" aria-label="Back 10 seconds" onClick={() => seek(snapshot.tick - 600)}><SkipBack size={17} /></button><button className="play-button" disabled={snapshot.tick >= MATCH_TICKS} aria-label={playing ? 'Pause simulation' : 'Play simulation'} onClick={() => { clockRef.current.reset(); setPlaying(v => !v); }}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button><button className="icon-button" title="Forward 10 seconds" aria-label="Forward 10 seconds" onClick={() => seek(snapshot.tick + 600)}><SkipForward size={17} /></button><span className="control-divider" /><span className="playback-label">Playback speed</span><div className="speed-controls" aria-label="Playback speed">{[0.5, 1, 2, 4].map(n => <button key={n} className={speed === n ? 'selected' : ''} aria-label={`${n} times speed`} aria-pressed={speed === n} onClick={() => { clockRef.current.reset(); setSpeed(n); }}>{n}×</button>)}</div></div>
                  <button className={`go-live ${isLive ? 'at-live' : ''}`} onClick={() => { replayRef.current.seek(replayRef.current.head.tick); clockRef.current.reset(); setPlaying(true); refresh(); }}><span />{isLive ? 'LIVE' : 'GO LIVE'}</button>
                </div>
              </div>
            </section>
            <aside className="insights">
              <section className="panel heat-panel">
                <div className="panel-heading"><h2><Layers3 size={16} />Spatial analysis</h2><span className="beta-tag">HEATMAP</span></div>
                <div className="heat-toggle-row"><div><strong>See the bigger picture</strong><p>Turn movement into insight.</p></div><Toggle label="Show heatmap" checked={heatEnabled} onChange={() => setHeatEnabled(v => !v)} /></div>
                <div className="team-select" role="group" aria-label="Heatmap team"><button className={team === 0 ? 'selected' : ''} aria-pressed={team === 0} onClick={() => { setTeam(0); setSelected(null); }}><i className="team-dot home" />Northside</button><button className={team === 1 ? 'selected' : ''} aria-pressed={team === 1} onClick={() => { setTeam(1); setSelected(null); }}><i className="team-dot away" />Eastbridge</button></div>
                <label className="field-label">VIEW BY</label>
                <div className="segmented" role="group" aria-label="Heatmap view">{(['team', 'player', 'possession'] as const).map(m => <button key={m} className={mode === m ? 'selected' : ''} aria-pressed={mode === m} onClick={() => { setMode(m); if (m === 'player' && selected === null) setSelected(team * 11 + 6); }}>{m === 'team' ? 'Whole team' : m === 'player' ? 'Player' : 'In possession'}</button>)}</div>
                {mode === 'player' && <select className="player-select" value={selected ?? team * 11} aria-label="Heatmap player" onChange={e => setSelected(Number(e.target.value))}>{snapshot.players.filter(p => p.team === team).map(p => <option key={p.id} value={p.id}>{p.number}. {p.name} · {p.role}</option>)}</select>}
                <div className="smoothing-heading"><label htmlFor="sigma">Kernel smoothing</label><span>σ {sigma.toFixed(1)} <b>m</b></span></div>
                <input id="sigma" className="sigma-slider" type="range" min="1" max="10" step=".5" value={sigma} onChange={e => setSigma(Number(e.target.value))} />
                <div className="range-labels"><span>More detail</span><span>More coverage</span></div>
                <div className="heat-scale"><div /><span>Low activity</span><span>High activity</span></div>
                <div className="info-note"><CircleHelp size={13} /><span>Time-normalized density. Same insight at every playback speed.</span></div>
              </section>
              <section className="panel possession-panel">
                <div className="panel-heading"><h2><Activity size={16} />Possession</h2><span className="subtle-label">MATCH TOTAL</span></div>
                <div className="possession-numbers"><div>{possession[0]}<span>%</span></div><span>vs</span><div>{possession[1]}<span>%</span></div></div>
                <div className="possession-bar"><span style={{ width: `${possession[0]}%` }} /><span style={{ width: `${possession[1]}%` }} /></div>
                <div className="possession-labels"><span><i className="team-dot home" />Northside FC</span><span>Eastbridge Utd<i className="team-dot away" /></span></div>
                <div className="possession-footer"><span className="status-dot" />{teamNames[snapshot.possession]} in possession</div>
              </section>
              <section className="panel offside-panel">
                <div className="panel-heading"><h2><Flag size={16} />Offside watch</h2><Toggle label="Show live offside lines" checked={lines} onChange={() => setLines(v => !v)} /></div>
                <div className="offside-summary"><span className={`offside-icon ${snapshot.offside?.positions.length ? 'warning' : ''}`}><Crosshair size={19} /></span><div><strong>{snapshot.offside?.positions.length ? `${snapshot.offside.positions.length} in offside position` : 'Keeping the line'}</strong><p>{snapshot.offside ? `At pass · ${clockText(snapshot.offside.tick)}` : 'Live lines track both teams.'}</p></div></div>
                <div className="offside-foot"><span>Position ≠ offence</span><span className="law-tag">LAW 11 <ArrowUpRight size={10} /></span></div>
                <p className="offence-status">{snapshot.events.at(-1)?.type === 'offside' ? snapshot.events.at(-1)?.text : 'An offence requires involvement in play.'}</p>
              </section>
            </aside>
          </div>
          <section className="metrics-grid" aria-label="Match statistics">
            <div className="metric-card"><div className="metric-title"><span>Distance covered</span><ArrowUpRight size={16} /></div><div className="metric-value">{((totalDistance[0] + totalDistance[1]) / 1000).toFixed(2)}<span>km</span><svg viewBox="0 0 110 33" role="img" aria-label="Distance distribution across all 22 players"><path d={distancePath} /></svg></div><div className="metric-footer"><span><i className="team-dot home" />{(totalDistance[0] / 1000).toFixed(2)} km</span><span><i className="team-dot away" />{(totalDistance[1] / 1000).toFixed(2)} km</span></div></div>
            <div className="metric-card"><div className="metric-title"><span>Passes played</span><ArrowUpRight size={16} /></div><div className="metric-value">{passTotal}<span>passes</span><div className="mini-bars">{[0, 1].map(t => <span key={t} style={{ height: `${Math.min(35, 7 + snapshot.passes[t])}px` }} />)}</div></div><div className="metric-footer"><span><i className="team-dot home" />{snapshot.passes[0]} Northside</span><span><i className="team-dot away" />{snapshot.passes[1]} Eastbridge</span></div></div>
            <div className="metric-card"><div className="metric-title"><span>Pass completion</span><Check size={16} /></div><div className="metric-value">{passTotal ? Math.round(completionTotal / passTotal * 100) : '—'}<span>{passTotal ? '%' : 'awaiting first pass'}</span></div><div className="metric-footer"><span>{completionTotal} completed of {passTotal} attempted</span><span className="metric-chip">BOTH TEAMS</span></div></div>
          </section>
          <section className="detail-grid">
            <div className="panel player-panel" id="player-analysis">
              <div className="panel-heading"><h2><Users size={16} />Player spotlight</h2><button className="text-button" onClick={() => setRoster(v => !v)}>{roster ? 'Hide squad' : 'Explore squad'}<ArrowUpRight size={13} /></button></div>
              <div className="player-spotlight"><div className={`shirt ${currentPlayer.team ? 'blue' : ''}`}>{currentPlayer.number}</div><div className="player-name"><strong>{currentPlayer.name}</strong><span>{teamNames[currentPlayer.team]} · {currentPlayer.role}</span></div><div className="player-stat"><strong>{currentPlayer.distance.toFixed(0)}<small> m</small></strong><span>DISTANCE</span></div><div className="player-stat"><strong>{magnitude(currentPlayer).toFixed(1)}<small> m/s</small></strong><span>SPEED</span></div></div>
              {roster && <div className="roster"><label htmlFor="spotlight">Select a player</label><select id="spotlight" value={currentPlayer.id} onChange={e => { const id = Number(e.target.value); setSelected(id); setTeam(snapshot.players[id].team); setMode('player'); }}>{snapshot.players.map(p => <option key={p.id} value={p.id}>{p.team === 0 ? 'NFC' : 'EBU'} · {p.number} {p.name} · {p.role}</option>)}</select></div>}
            </div>
            <div className="panel events-panel"><div className="panel-heading"><h2><Flag size={16} />Match moments</h2><span className="subtle-label">LATEST EVENTS</span></div>{events.length ? <div className="event-list">{events.slice(0, 2).map((e, i) => <div key={`${e.tick}-${i}`}><time>{clockText(e.tick)}</time><i className={`team-dot ${e.team === 0 ? 'home' : 'away'}`} /><span>{e.text}</span>{e.type === 'offside' && <Flag size={12} />}</div>)}</div> : <div className="empty-events"><span className="status-dot" /><span>The story is just getting started.</span><span>Kick-off</span></div>}</div>
          </section>
          <footer className="page-footer"><span><span className="brand-dot" /> Built for the way you see the game.</span><span>22 players <i /> 105 × 68 meters <i /> Infinite possibilities</span><span>FIELDWORK <b>v1.0</b></span></footer>
        </main>
      </div>
      <div className={`toast ${message ? 'visible' : ''}`} role="status">{message && <Check size={15} />}{message}</div>
      <dialog aria-labelledby="help-title" ref={dialogRef} onCancel={() => setHelp(false)} onClick={e => { if (e.target === e.currentTarget) setHelp(false); }}><div className="help-dialog"><button className="icon-button close-dialog" aria-label="Close help" onClick={() => setHelp(false)}><X size={20} /></button><span className="eyebrow">UNDER THE HOOD</span><h2 id="help-title">A little more intelligence.</h2><p>A seeded 60 Hz simulation, rendered independently with interpolated positions. Both teams attack in fixed directions for this simplified 90-minute match.</p><h3>Your match, your pace</h3><p>Pause or change speed without changing the outcome. Scrub to any recorded moment, then press play to replay the same future. “Go live” returns to the furthest recorded tick. Hidden tabs freeze match time.</p><h3>Position is not an offence</h3><p>Dashed lines follow the ball or second-to-last opponent, whichever is nearer the goal. Amber rings identify offside positions at the last pass. Only an intended receiver or next-touch player can commit an offence.</p><h3>Movement, in real meters</h3><p>Players are points, at least 1 meter apart. Smooth reserved trajectories cap speed at 9 m/s and acceleration at 4 m/s². Keepers remain in their penalty areas.</p><h3>Read the heat</h3><p>Density is normalized by sampled simulation time and player count, in m⁻². Possession mode includes only moments when the selected team controls the ball. Smoothing σ is measured in meters. PNG export uses the current filters and replay time.</p><button className="button primary" onClick={() => setHelp(false)}>Back to the match <ArrowRight size={15} /></button></div></dialog>
    </div>
  );
}
