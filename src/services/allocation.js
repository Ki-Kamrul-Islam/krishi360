// Rules from §22.3, kept as pure functions (no UI, no database) so they are easy to test.
// All areas are in square meters.

const OPEN = new Set(['planned', 'active']); // cycles that still occupy the plot

export const landUsable = (land) => Math.max(0, (land.totalAreaSqm || 0) - (land.unusedAreaSqm || 0));

export const plotsTotal = (plots, exceptId) =>
  plots.filter((p) => p.id !== exceptId).reduce((sum, p) => sum + (p.areaSqm || 0), 0);

const EPS = 1e-6; // tolerance for unit-conversion rounding

/** Σ plot areas must stay within the land's usable area. Returns null or an error code. */
export function validatePlot(land, plots, candidate) {
  const free = landUsable(land) - plotsTotal(plots, candidate.id);
  return candidate.areaSqm > free + EPS ? 'plotExceedsLand' : null;
}

export const landFreeForPlots = (land, plots) => Math.max(0, landUsable(land) - plotsTotal(plots));

const range = (c) => [c.plantingDate || c.sowingDate || '0000-01-01', c.actualHarvestDate || c.expectedHarvestDate || '9999-12-31'];
export const overlaps = (a, b) => {
  const [as, ae] = range(a);
  const [bs, be] = range(b);
  return as <= be && bs <= ae;
};

/** Area already taken on the plot by other open, non-intercrop cycles that overlap in time. */
export function plotUsedBy(cycles, candidate) {
  return cycles
    .filter(
      (c) =>
        c.id !== candidate.id &&
        c.plotId === candidate.plotId &&
        OPEN.has(c.status) &&
        !c.intercrop &&
        overlaps(c, candidate),
    )
    .reduce((sum, c) => sum + (c.cultivatedAreaSqm || 0), 0);
}

/**
 * A crop cycle may not be bigger than its plot, and (unless planned intercropping)
 * may not overlap other crops on more area than the plot has.
 */
export function validateCycle(plot, cycles, candidate) {
  if (candidate.cultivatedAreaSqm > plot.areaSqm + EPS) return 'cycleExceedsPlot';
  if (candidate.intercrop || !OPEN.has(candidate.status)) return null;
  const used = plotUsedBy(cycles, candidate);
  return used + candidate.cultivatedAreaSqm > plot.areaSqm + EPS ? 'plotOverAllocated' : null;
}

export const plotFreeFor = (plot, cycles, candidate) =>
  Math.max(0, plot.areaSqm - plotUsedBy(cycles, candidate));

/**
 * Land utilization. Cultivated area of a plot = area of its ACTIVE crops, capped at the plot.
 * Intercrops share ground with the main crop, so they count as max(), not sum.
 */
export function landStats(lands, plots, cycles) {
  const totalSqm = lands.reduce((s, l) => s + (l.totalAreaSqm || 0), 0);
  const usableSqm = lands.reduce((s, l) => s + landUsable(l), 0);
  const active = cycles.filter((c) => c.status === 'active');

  let cultivatedSqm = 0;
  for (const p of plots) {
    const mine = active.filter((c) => c.plotId === p.id);
    const main = mine.filter((c) => !c.intercrop).reduce((s, c) => s + c.cultivatedAreaSqm, 0);
    const inter = mine.filter((c) => c.intercrop).reduce((m, c) => Math.max(m, c.cultivatedAreaSqm), 0);
    cultivatedSqm += Math.min(p.areaSqm, Math.max(main, inter));
  }
  return {
    totalSqm,
    usableSqm,
    cultivatedSqm,
    availableSqm: Math.max(0, usableSqm - cultivatedSqm),
    totalCrops: cycles.filter((c) => c.status !== 'cancelled').length,
    activeCrops: active.length,
  };
}
