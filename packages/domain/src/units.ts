import { Fraction, milli, nonNegative, quantity, type Decimal } from "#domain/decimal";
import { formatRupiah } from "#domain/format";

export interface ItemUnits {
  base: string;
  // Isi satu unit langsung dalam satuan dasar.
  conversions: Readonly<Record<string, Decimal>>;
}

export function unitFactor(units: ItemUnits, name: string) {
  if (name === units.base) return new Fraction(1n);
  if (!Object.hasOwn(units.conversions, name)) throw new RangeError("Satuan belum terdaftar.");
  const factor = nonNegative(units.conversions[name]);
  if (!factor.numerator) throw new RangeError("Isi satuan harus positif.");
  return factor;
}

export function toBase(units: ItemUnits, amount: Decimal, unit: string) {
  return quantity(milli(nonNegative(amount).times(unitFactor(units, unit))));
}

function sortedUnits(units: ItemUnits) {
  return [...new Set([units.base, ...Object.keys(units.conversions)])].sort((a, b) => {
    const difference = unitFactor(units, a).minus(unitFactor(units, b)).numerator;
    return difference < 0n ? -1 : difference > 0n ? 1 : 0;
  });
}

export function countUnits(units: ItemUnits, inputs: Readonly<Record<string, Decimal | null>>) {
  for (const name of Object.keys(inputs)) unitFactor(units, name);
  let total = 0n;
  let counted = false;
  const details = sortedUnits(units).reverse().map(unit => {
    const raw = inputs[unit];
    const amount = raw == null || String(raw).trim() === "" ? null : raw;
    if (amount !== null) {
      counted = true;
      total += milli(nonNegative(amount).times(unitFactor(units, unit)));
    }
    return { unit, amount };
  });
  return { details, total: counted ? quantity(total) : null };
}

export function formatUnitCosts(units: ItemUnits, basePrice: Decimal) {
  const price = nonNegative(basePrice);
  return sortedUnits(units).map(unit =>
    formatRupiah(Number(price.times(unitFactor(units, unit)).decimal(3))) + "/" + unit
  ).join(" · ");
}
