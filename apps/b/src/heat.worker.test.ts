import { afterAll, expect, it, vi } from 'vitest';
import type { HeatRequest, HeatResponse } from './heat.worker';
import { gaussian, occupancy, type HeatFilter } from './heatmap';
import type { HeatSample } from './simulation';

afterAll(() => vi.unstubAllGlobals());

it('retains incremental samples, answers replay-time queries and clears history on restart', async () => {
  const responses: HeatResponse[] = [];
  const port: {
    onmessage: ((event: { data: HeatRequest }) => void) | null;
    postMessage: (response: HeatResponse) => void;
  } = { onmessage: null, postMessage: response => responses.push(response) };
  vi.stubGlobal('self', port);
  await import('./heat.worker');
  if (!port.onmessage) throw new Error('Heatmap worker did not register its message handler');
  const send = port.onmessage;
  const filter: HeatFilter = { team: 0, player: null, possessionOnly: false };
  const first: HeatSample = { tick: 0, possession: 0, positions: Array(44).fill(10) };
  const second: HeatSample = { tick: 6, possession: 1, positions: Array(44).fill(30) };
  send({ data: { type: 'calculate', id: 1, samples: [first], tick: 6, filter, sigma: 4 } });
  send({ data: { type: 'calculate', id: 2, samples: [second], tick: 12, filter, sigma: 4 } });
  expect(responses[1].id).toBe(2);
  expect(responses[1].density).toEqual(gaussian(occupancy([first, second], 12, filter), 4));
  send({ data: { type: 'calculate', id: 3, samples: [], tick: 3, filter, sigma: 4 } });
  expect(responses[2].density).toEqual(gaussian(occupancy([first], 3, filter), 4));
  send({ data: { type: 'reset' } });
  send({ data: { type: 'calculate', id: 4, samples: [second], tick: 12, filter, sigma: 4 } });
  expect(responses[3].density).toEqual(gaussian(occupancy([second], 12, filter), 4));
});
