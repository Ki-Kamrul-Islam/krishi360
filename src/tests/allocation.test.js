import { describe, it, expect } from 'vitest';
import { validatePlot, validateCycle, landStats, landFreeForPlots, plotFreeFor } from '../services/allocation';

const land = { id: 'L1', totalAreaSqm: 1000, unusedAreaSqm: 100 }; // usable 900
const plot = { id: 'P1', landId: 'L1', areaSqm: 400 };
const cyc = (o) => ({
  id: 'c', plotId: 'P1', status: 'active', cultivatedAreaSqm: 200,
  plantingDate: '2026-12-01', expectedHarvestDate: '2027-03-31', intercrop: false, ...o,
});

describe('plots vs land', () => {
  it('allows plots up to usable area, rejects beyond', () => {
    const others = [{ id: 'a', areaSqm: 500 }];
    expect(validatePlot(land, others, { id: 'n', areaSqm: 400 })).toBeNull();
    expect(validatePlot(land, others, { id: 'n', areaSqm: 401 })).toBe('plotExceedsLand');
  });
  it('editing a plot ignores its own old area', () => {
    const plots = [{ id: 'a', areaSqm: 500 }, { id: 'b', areaSqm: 400 }];
    expect(validatePlot(land, plots, { id: 'b', areaSqm: 400 })).toBeNull();
    expect(landFreeForPlots(land, plots)).toBe(0);
  });
});

describe('crop cycles vs plot', () => {
  it('rejects a cycle larger than its plot', () => {
    expect(validateCycle(plot, [], cyc({ id: 'x', cultivatedAreaSqm: 401 }))).toBe('cycleExceedsPlot');
  });
  it('rejects overlapping crops that over-fill the plot', () => {
    const existing = [cyc({ id: 'a', cultivatedAreaSqm: 300 })];
    expect(validateCycle(plot, existing, cyc({ id: 'b', cultivatedAreaSqm: 101 }))).toBe('plotOverAllocated');
    expect(validateCycle(plot, existing, cyc({ id: 'b', cultivatedAreaSqm: 100 }))).toBeNull();
  });
  it('allows same area in a different season (no date overlap)', () => {
    const existing = [cyc({ id: 'a', cultivatedAreaSqm: 400, expectedHarvestDate: '2027-03-31' })];
    const next = cyc({ id: 'b', cultivatedAreaSqm: 400, plantingDate: '2027-06-01', expectedHarvestDate: '2027-10-01' });
    expect(validateCycle(plot, existing, next)).toBeNull();
  });
  it('ignores completed and cancelled cycles', () => {
    const existing = [cyc({ id: 'a', cultivatedAreaSqm: 400, status: 'completed' })];
    expect(validateCycle(plot, existing, cyc({ id: 'b', cultivatedAreaSqm: 400 }))).toBeNull();
  });
  it('allows planned intercropping on the same ground', () => {
    const existing = [cyc({ id: 'a', cultivatedAreaSqm: 400 })];
    expect(validateCycle(plot, existing, cyc({ id: 'b', cultivatedAreaSqm: 400, intercrop: true }))).toBeNull();
  });
  it('reports free area', () => {
    const existing = [cyc({ id: 'a', cultivatedAreaSqm: 300 })];
    expect(plotFreeFor(plot, existing, cyc({ id: 'b' }))).toBe(100);
  });
});

describe('landStats', () => {
  it('counts cultivated area from active crops only, capped per plot', () => {
    const plots = [plot, { id: 'P2', landId: 'L1', areaSqm: 300 }];
    const cycles = [
      cyc({ id: 'a', cultivatedAreaSqm: 250 }),
      cyc({ id: 'b', plotId: 'P1', cultivatedAreaSqm: 100 }),
      cyc({ id: 'c', plotId: 'P2', status: 'planned', cultivatedAreaSqm: 300 }),
      cyc({ id: 'd', plotId: 'P2', status: 'completed', cultivatedAreaSqm: 300 }),
    ];
    const s = landStats([land], plots, cycles);
    expect(s.cultivatedSqm).toBe(350);
    expect(s.usableSqm).toBe(900);
    expect(s.availableSqm).toBe(550);
    expect(s.activeCrops).toBe(2);
    expect(s.totalCrops).toBe(4);
  });
  it('intercrop shares ground (max, not sum)', () => {
    const cycles = [cyc({ id: 'a', cultivatedAreaSqm: 300 }), cyc({ id: 'b', cultivatedAreaSqm: 300, intercrop: true })];
    expect(landStats([land], [plot], cycles).cultivatedSqm).toBe(300);
  });
});
