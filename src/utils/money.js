// Money is stored as integer paisa (1 BDT = 100 paisa). Never store floats.

/** Parse a taka string/number ("1,250.5") into integer paisa. Returns NaN if invalid. */
export function toPaisa(input) {
  const s = String(input ?? '').trim().replace(/,/g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const neg = s.startsWith('-');
  const [intPart, frac = ''] = s.replace('-', '').split('.');
  let v = Number(intPart || '0') * 100 + Number((frac + '00').slice(0, 2));
  if (frac.length > 2 && Number(frac[2]) >= 5) v += 1; // round half up
  return neg ? -v : v;
}

export const fromPaisa = (paisa) => paisa / 100;

/** Format paisa as "৳ 1,250.50" in the given locale (bn-BD / en-BD). */
export function formatTaka(paisa, locale = 'en-BD') {
  const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    (paisa || 0) / 100,
  );
  return `৳ ${n}`;
}

/** Quantity × unit price (paisa), rounded to whole paisa. */
export const lineTotal = (unitPricePaisa, quantity) => Math.round(unitPricePaisa * quantity);

/**
 * Split `total` paisa across `weights` so parts add up exactly to total
 * (largest-remainder method). Used for shared-expense allocation.
 */
export function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!weights.length || sum <= 0) throw new Error('allocate: weights must be positive');
  const raw = weights.map((w) => (total * w) / sum);
  const parts = raw.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) parts[order[k][1]] += 1;
  return parts;
}
