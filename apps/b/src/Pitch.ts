import { offsideLine, type RenderFrame, type State, type Team } from './simulation';

export type PitchOptions = {
  lines: boolean; numbers: boolean; selected: number | null;
  heat: HTMLCanvasElement | null; heatTeam: Team; players?: boolean;
};

export function drawPitch(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  state: State, previous: RenderFrame, alpha: number, options: PitchOptions,
) {
  ctx.clearRect(0, 0, width, height);
  const padX = 36, padY = 34;
  const scale = Math.min((width - padX * 2) / 105, (height - padY * 2) / 68);
  const ox = (width - 105 * scale) / 2, oy = (height - 68 * scale) / 2;
  ctx.fillStyle = '#12231a';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#1d3c2a' : '#203f2d';
    ctx.fillRect(i * 10.5, 0, 10.5, 68);
  }
  if (options.heat) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(options.heat, 0, 0, 105, 68);
  }
  ctx.strokeStyle = '#91b19a70'; ctx.lineWidth = 0.17;
  const rect = (x: number, y: number, w: number, h: number) => ctx.strokeRect(x, y, w, h);
  const line = (x: number, y: number, x2: number, y2: number) => {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const circle = (x: number, y: number, radius: number) => {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke();
  };
  rect(0, 0, 105, 68);
  line(52.5, 0, 52.5, 68); circle(52.5, 34, 9.15);
  ctx.fillStyle = '#91b19a'; ctx.beginPath(); ctx.arc(52.5, 34, 0.25, 0, Math.PI * 2); ctx.fill();
  rect(0, 13.84, 16.5, 40.32); rect(88.5, 13.84, 16.5, 40.32);
  rect(0, 24.84, 5.5, 18.32); rect(99.5, 24.84, 5.5, 18.32);
  rect(-2, 30.34, 2, 7.32); rect(105, 30.34, 2, 7.32);
  for (const x of [11, 94]) {
    ctx.beginPath(); ctx.arc(x, 34, 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(11, 34, 9.15, -0.927, 0.927); ctx.stroke();
  ctx.beginPath(); ctx.arc(94, 34, 9.15, Math.PI - 0.927, Math.PI + 0.927); ctx.stroke();
  for (const x of [0, 105]) for (const y of [0, 68]) {
    ctx.beginPath(); ctx.arc(x, y, 1, x === 0 ? (y === 0 ? 0 : -Math.PI / 2) : (y === 0 ? Math.PI / 2 : Math.PI), x === 0 ? (y === 0 ? Math.PI / 2 : 0) : (y === 0 ? Math.PI : Math.PI * 1.5)); ctx.stroke();
  }
  if (options.lines) for (const team of [0, 1] as const) {
    const x = offsideLine(state.players, state.ball, team);
    ctx.strokeStyle = team === 0 ? '#d9e67b' : '#7bace6'; ctx.lineWidth = 0.22;
    ctx.setLineDash([0.85, 0.65]); line(x, 0, x, 68); ctx.setLineDash([]);
    ctx.fillStyle = team === 0 ? '#d9e67b' : '#8db7ec';
    ctx.font = '500 1.05px monospace'; ctx.textAlign = 'center';
    ctx.fillText('OFFSIDE LINE', x, -1.3);
  }
  if (options.players !== false) {
    const phase = state.offside;
    for (const p of state.players) {
      const prev = previous.players[p.id];
      const x = prev.x + (p.x - prev.x) * alpha, y = prev.y + (p.y - prev.y) * alpha;
      if (p.id === options.selected) {
        ctx.strokeStyle = '#ffffff75'; ctx.lineWidth = 0.18;
        ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.stroke();
      }
      if (phase?.positions.includes(p.id)) {
        ctx.strokeStyle = '#f6bc57'; ctx.lineWidth = 0.32;
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowColor = '#00000066'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
      ctx.fillStyle = p.team === 0 ? '#c1ef80' : '#76a4ed';
      if (p.role === 'GK') ctx.fillStyle = p.team === 0 ? '#f3cc76' : '#c5b0ee';
      ctx.beginPath(); ctx.arc(x, y, 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = p.team === 0 ? '#dbfbb1' : '#b4d2ff'; ctx.lineWidth = 0.12; ctx.stroke();
      if (options.numbers) {
        ctx.fillStyle = '#142018'; ctx.font = 'bold 1.1px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.number), x, y + 0.03);
      }
    }
    const bx = previous.ball.x + (state.ball.x - previous.ball.x) * alpha;
    const by = previous.ball.y + (state.ball.y - previous.ball.y) * alpha;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx + 0.75, by + 0.75, 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#28362b'; ctx.beginPath(); ctx.arc(bx + 0.75, by + 0.75, 0.19, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#6e917a'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
  ctx.fillText('105 m', width / 2, height - 8);
  ctx.save(); ctx.translate(12, height / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('68 m', 0, 0); ctx.restore();
}
