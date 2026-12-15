import { GOAL_WIDTH, PENALTY_DEPTH, PENALTY_WIDTH, PITCH_L, PITCH_W, TEAM_SIZE } from '../sim/constants';
import { GRID_H, GRID_W, heatColor, type HeatResult } from '../sim/heatmap';
import { playerNumber } from '../sim/simulation';
import type { MatchController } from './controller';

export const COLORS = {
  home: '#38bdf8',
  homeDark: '#0c4a6e',
  away: '#fb923c',
  awayDark: '#7c2d12',
  grass: '#12281d',
  grassStripe: '#153023',
  line: 'rgba(226,232,240,0.55)',
  flag: '#f43f5e',
  text: '#e5edf7',
};

/** Space around the pitch (metres) so goals, the offside badge and the touchline stay visible. */
export const MARGIN = 3;

/** Draws pitch markings. The context must already be transformed so that 1 unit = 1 metre, origin at the corner. */
export function drawMarkings(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.lineWidth = 0.16;
  ctx.strokeStyle = COLORS.line;
  ctx.fillStyle = COLORS.line;
  ctx.lineJoin = 'miter';
  ctx.strokeRect(0, 0, PITCH_L, PITCH_W);
  ctx.beginPath();
  ctx.moveTo(PITCH_L / 2, 0);
  ctx.lineTo(PITCH_L / 2, PITCH_W);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_L / 2, PITCH_W / 2, 9.15, 0, Math.PI * 2);
  ctx.stroke();
  dot(ctx, PITCH_L / 2, PITCH_W / 2);
  const cy = PITCH_W / 2;
  for (const side of [0, 1]) {
    const dir = side === 0 ? 1 : -1;
    const gx = side === 0 ? 0 : PITCH_L;
    ctx.strokeRect(side === 0 ? 0 : PITCH_L - PENALTY_DEPTH, cy - PENALTY_WIDTH / 2, PENALTY_DEPTH, PENALTY_WIDTH);
    ctx.strokeRect(side === 0 ? 0 : PITCH_L - 5.5, cy - 9.16, 5.5, 18.32);
    dot(ctx, gx + dir * 11, cy);
    const a = Math.acos((PENALTY_DEPTH - 11) / 9.15);
    ctx.beginPath();
    if (side === 0) ctx.arc(11, cy, 9.15, -a, a);
    else ctx.arc(PITCH_L - 11, cy, 9.15, Math.PI - a, Math.PI + a);
    ctx.stroke();
    // Goal frame, outside the touchline.
    ctx.save();
    ctx.lineWidth = 0.3;
    ctx.strokeStyle = 'rgba(226,232,240,0.9)';
    ctx.strokeRect(side === 0 ? -1.6 : PITCH_L, cy - GOAL_WIDTH / 2, 1.6, GOAL_WIDTH);
    ctx.restore();
  }
  for (const [x, y, a0] of [[0, 0, 0], [PITCH_L, 0, Math.PI / 2], [PITCH_L, PITCH_W, Math.PI], [0, PITCH_W, -Math.PI / 2]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 1, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.beginPath();
  ctx.arc(x, y, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** Grass with mowing stripes (metre space). */
export function drawGrass(ctx: CanvasRenderingContext2D, x0 = -MARGIN, y0 = -MARGIN, w = PITCH_L + 2 * MARGIN, h = PITCH_W + 2 * MARGIN): void {
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = COLORS.grassStripe;
  const stripe = PITCH_L / 14;
  for (let i = 0; i < 14; i += 2) ctx.fillRect(i * stripe, 0, stripe, PITCH_W);
}

/** Paints a density map into a GRID_W x GRID_H canvas (1 pixel per metre). */
export function paintHeat(target: HTMLCanvasElement, r: HeatResult): void {
  const ctx = target.getContext('2d')!;
  const img = ctx.createImageData(GRID_W, GRID_H);
  if (r.peak > 0) {
    const inv = 1 / r.peak;
    for (let i = 0; i < r.density.length; i++) {
      // Slight gamma lift so the low-occupancy fringes stay visible.
      heatColor(Math.pow(r.density[i] * inv, 0.75), img.data, i * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
}

interface Layout { cssW: number; cssH: number; dpr: number; s: number; ox: number; oy: number }

/** Draws the live match onto a canvas. All of this runs once per animation frame and allocates nothing. */
export class PitchRenderer {
  private layout: Layout = { cssW: 0, cssH: 0, dpr: 1, s: 1, ox: 0, oy: 0 };
  private bg: HTMLCanvasElement | null = null;
  private readonly ix = new Float64Array(22);
  private readonly iy = new Float64Array(22);
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly ctrl: MatchController) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    if (cssW < 10 || cssH < 10) return;
    const s = Math.min(cssW / (PITCH_L + 2 * MARGIN), cssH / (PITCH_W + 2 * MARGIN));
    this.layout = { cssW, cssH, dpr, s, ox: (cssW - PITCH_L * s) / 2, oy: (cssH - PITCH_W * s) / 2 };
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    const bg = document.createElement('canvas');
    bg.width = this.canvas.width;
    bg.height = this.canvas.height;
    const g = bg.getContext('2d')!;
    g.fillStyle = '#0b1210';
    g.fillRect(0, 0, bg.width, bg.height);
    g.setTransform(s * dpr, 0, 0, s * dpr, this.layout.ox * dpr, this.layout.oy * dpr);
    drawGrass(g, -this.layout.ox / s, -this.layout.oy / s, cssW / s, cssH / s);
    drawMarkings(g);
    this.bg = bg;
    this.ctrl.requestRedraw();
  }

  /** Nearest player to a canvas-relative CSS pixel position, or -1. */
  pick(px: number, py: number): number {
    const { s, ox, oy } = this.layout;
    const mx = (px - ox) / s;
    const my = (py - oy) / s;
    const sim = this.ctrl.match.sim;
    let best = -1;
    let bd = Math.pow(Math.max(14 / s, 1.6), 2);
    for (let i = 0; i < 22; i++) {
      const d = (sim.px[i] - mx) ** 2 + (sim.py[i] - my) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  draw(alpha: number, nowMs: number): void {
    const { ctx } = this;
    const { dpr, s, ox, oy } = this.layout;
    if (!this.bg) return;
    const ctrl = this.ctrl;
    const sim = ctrl.match.sim;
    const reduced = ctrl.reducedMotion;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Heat overlay.
    if (ctrl.heat.enabled && ctrl.heatCanvas && ctrl.heatReady) {
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(ctrl.heatCanvas, ox, oy, PITCH_L * s, PITCH_W * s);
      ctx.restore();
    }

    const toX = (x: number) => ox + x * s;
    const toY = (y: number) => oy + y * s;

    // Live offside lines (a team's line only ever lies in the opponents' half or on the halfway line).
    if (ctrl.showLines) {
      for (const t of [0, 1] as const) {
        const x = toX(sim.offsideLineX(t));
        ctx.save();
        ctx.strokeStyle = t === 0 ? COLORS.home : COLORS.away;
        ctx.lineWidth = 2;
        ctx.setLineDash(t === 0 ? [9, 5] : [2, 5]);
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(x, toY(0));
        ctx.lineTo(x, toY(PITCH_W));
        ctx.stroke();
        ctx.restore();
      }
    }

    const ball = sim.interpolate(alpha, this.ix, this.iy);
    const r = Math.min(Math.max(s * 0.95, 5), 11);
    const owner = sim.ballOwner;
    const selected = ctrl.heat.enabled && ctrl.heat.mode === 'player' ? ctrl.heat.player : -1;
    const dashPhase = reduced ? 0 : (nowMs / 60) % 14;

    for (let i = 0; i < 22; i++) {
      const x = toX(this.ix[i]);
      const y = toY(this.iy[i]);
      const home = i < TEAM_SIZE;
      const gk = i === 0 || i === TEAM_SIZE;
      ctx.beginPath();
      if (home) ctx.arc(x, y, r, 0, Math.PI * 2);
      else ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35);
      ctx.fillStyle = home ? COLORS.home : COLORS.away;
      ctx.fill();
      ctx.lineWidth = gk ? 2.5 : 1.5;
      ctx.strokeStyle = gk ? '#f8fafc' : home ? COLORS.homeDark : COLORS.awayDark;
      ctx.stroke();
      if (r >= 8) {
        ctx.fillStyle = '#04121c';
        ctx.font = `700 ${Math.round(r * 1.05)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(playerNumber(i)), x, y + 0.5);
      }
      if (i === owner) {
        ctx.beginPath();
        ctx.arc(x, y, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (i === selected) {
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Offside POSITION at the moment of the last pass: dashed ring. (Not an offence.)
      if (sim.isMarkedOffsidePosition(i)) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.lineDashOffset = dashPhase;
        ctx.beginPath();
        ctx.arc(x, y, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = COLORS.flag;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Offside OFFENCE: a separate, filled badge on the offender.
    const off = sim.lastOffence;
    if (off && sim.step - off.step <= 180 && sim.step >= off.step) {
      const x = toX(this.ix[off.player]);
      const y = toY(this.iy[off.player]) - r - 12;
      const label = 'OFFSIDE';
      ctx.font = '800 11px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 12;
      const bx = Math.min(Math.max(x - w / 2, 2), this.layout.cssW - w - 2);
      const by = Math.max(y - 9, 2);
      ctx.fillStyle = COLORS.flag;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + w / 2, by + 9.5);
    }

    // Ball.
    const bx = toX(ball.bx);
    const by = toY(ball.by);
    const br = Math.min(Math.max(s * 0.6, 3.5), 7);
    ctx.beginPath();
    ctx.arc(bx + 1, by + 1.5, br, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    // Goal banner.
    const goalAge = sim.step - sim.lastGoalStep;
    if (sim.lastGoalStep >= 0 && goalAge >= 0 && goalAge < 150) {
      ctx.font = `900 ${Math.round(Math.min(40, this.layout.cssW / 12))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText('GOAL', this.layout.cssW / 2, toY(PITCH_W / 2));
    }
  }
}

/** 1050 x 680 export (10 px per metre) of a density map on the pitch, with a caption. */
export function renderHeatPng(heat: HTMLCanvasElement, caption: string, legend: string): HTMLCanvasElement {
  const S = 10;
  const c = document.createElement('canvas');
  c.width = PITCH_L * S;
  c.height = PITCH_W * S;
  const g = c.getContext('2d')!;
  g.setTransform(S, 0, 0, S, 0, 0);
  drawGrass(g, 0, 0, PITCH_L, PITCH_W);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.globalAlpha = 0.92;
  g.drawImage(heat, 0, 0, c.width, c.height);
  g.globalAlpha = 1;
  g.setTransform(S, 0, 0, S, 0, 0);
  drawMarkings(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(8,12,20,0.78)';
  g.fillRect(14, 14, 640, 56);
  g.fillStyle = '#e5edf7';
  g.textBaseline = 'top';
  g.font = '700 22px system-ui, sans-serif';
  g.fillText(caption, 26, 20);
  g.font = '400 16px system-ui, sans-serif';
  g.fillStyle = '#9fb3c8';
  g.fillText(legend, 26, 46);
  return c;
}
