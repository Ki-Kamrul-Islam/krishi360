// Base units: area = square meter, weight = kilogram.
// Each factor = how many base units in 1 of that unit. All are editable per farm
// because bigha/katha/maund vary by region.
export const DEFAULT_UNIT_FACTORS = {
  area: { sqm: 1, decimal: 40.4686, katha: 66.89, bigha: 1337.8, acre: 4046.86, hectare: 10000 },
  weight: { gram: 0.001, kg: 1, maund: 37.3242, quintal: 100, ton: 1000 },
};

export const AREA_UNITS = Object.keys(DEFAULT_UNIT_FACTORS.area);
export const WEIGHT_UNITS = Object.keys(DEFAULT_UNIT_FACTORS.weight);

export function convert(value, from, to, factors = DEFAULT_UNIT_FACTORS) {
  const group = ['area', 'weight'].find((g) => from in factors[g] && to in factors[g]);
  if (!group) throw new Error(`Cannot convert ${from} to ${to}`);
  return (value * factors[group][from]) / factors[group][to];
}
