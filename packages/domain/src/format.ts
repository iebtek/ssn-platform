const indonesianNumber = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

export function formatNumber(value: number) {
  return indonesianNumber.format(value);
}

export function formatRupiah(value: number) {
  return value < 0 ? `−Rp${formatNumber(-value)}` : `Rp${formatNumber(value)}`;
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
  return Math.round(units * unitPrice);
}
