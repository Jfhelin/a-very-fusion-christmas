import { gaussian, occupancy, type HeatFilter } from './heatmap';
import type { HeatSample } from './simulation';

export type HeatRequest =
  | { type: 'reset' }
  | { type: 'calculate'; id: number; samples: HeatSample[]; tick: number; filter: HeatFilter; sigma: number };
export type HeatResponse = { id: number; density: Float64Array };

let samples: HeatSample[] = [];
self.onmessage = (event: MessageEvent<HeatRequest>) => {
  const request = event.data;
  if (request.type === 'reset') { samples = []; return; }
  for (const sample of request.samples) samples.push(sample);
  const density = gaussian(occupancy(samples, request.tick, request.filter), request.sigma);
  self.postMessage({ id: request.id, density } satisfies HeatResponse, { transfer: [density.buffer] });
};
