import { Fraction, nonNegative, type Decimal } from "#domain/decimal";
import { unitFactor, type ItemUnits } from "#domain/units";

export type InvoicePrice = { total: Decimal } | { perUnit: Decimal };

export function priceFraction(units: ItemUnits, unit: string, price: InvoicePrice, baseQuantity?: Decimal) {
  if ("perUnit" in price) return nonNegative(price.perUnit).over(unitFactor(units, unit));
  if (baseQuantity === undefined) throw new RangeError("Jumlah wajib untuk harga dari nominal.");
  return nonNegative(price.total).over(nonNegative(baseQuantity));
}

export function invoiceBasePrice(units: ItemUnits, unit: string, price: InvoicePrice, baseQuantity?: Decimal) {
  return priceFraction(units, unit, price, baseQuantity).decimal();
}

export function blend(balance: Fraction, previous: Fraction | null, incoming: Fraction, price: Fraction) {
  if (incoming.numerator <= 0n) throw new RangeError("Jumlah faktur harus positif.");
  if (balance.numerator <= 0n || previous === null) return price;
  return balance.times(previous).plus(incoming.times(price)).over(balance.plus(incoming));
}

export function weightedCost(balance: Decimal, previous: Decimal | null, incoming: Decimal, price: Decimal) {
  return blend(Fraction.from(balance), previous === null ? null : nonNegative(previous), nonNegative(incoming), nonNegative(price)).decimal();
}
