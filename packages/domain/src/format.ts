import { Fraction } from "#domain/decimal";

const indonesianNumber = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

export function formatNumber(value: number) {
  const text = indonesianNumber.format(value);
  return text === "-0" ? "0" : text;
}

export function formatRupiah(value: number) {
  const amount = formatNumber(Math.abs(value));
  return (value < 0 && amount !== "0" ? "−Rp" : "Rp") + amount;
}

export function parseNonNegativeNumber(value: string): number | undefined {
  const input = value.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,3})?$/.test(input)) return;

  const parsed = Number(input.replaceAll(".", "").replace(",", "."));
  if (parsed <= Number.MAX_SAFE_INTEGER) return parsed;
}

export function invoiceSubtotal(quantity: string, price: string) {
  const units = parseNonNegativeNumber(quantity) ?? 0;
  const unitPrice = parseNonNegativeNumber(price) ?? 0;
  return Number(Fraction.from(units).times(Fraction.from(unitPrice)).decimal(0));
}

export type StockMovement = {
  opening: number;
  invoices: number;
  waste: number;
  counted: number;
  late: number;
};

export function stockBalance(movement: StockMovement) {
  const adjustment = Fraction.from(movement.counted).plus(Fraction.from(movement.late));
  const closing = Fraction.from(movement.opening).plus(Fraction.from(movement.invoices))
    .minus(Fraction.from(movement.waste)).plus(adjustment);
  return { adjustment: Number(adjustment.decimal(3)), closing: Number(closing.decimal(3)) };
}
