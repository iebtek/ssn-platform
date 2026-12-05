import { milli, nonNegative, quantity, type Decimal } from "#domain/decimal";

type Amounts = Readonly<Record<string, Decimal>>;
export type Receipt = { id: string; state: "Draf" | "Final" | "Void"; amounts: Amounts;
  sumber?: Readonly<Record<string, "luar_po">> };

// amounts memakai satuan pesanan yang sama per baris. Receipts diurutkan menurut waktu simpan.
export function purchaseOrder(ordered: Amounts, state: "Draf" | "Final" | "Void",
  receipts: readonly Receipt[], current: Amounts = {}) {
  const received = new Map(Object.keys(ordered).map(id => [id, 0n]));
  const latest = new Map(receipts.map(receipt => [receipt.id, receipt]));
  for (const receipt of latest.values()) {
    if (receipt.state !== "Final") continue;
    for (const [id, value] of Object.entries(receipt.amounts)) {
      if (!received.has(id)) {
        if (receipt.sumber?.[id] === "luar_po") continue;
        throw new RangeError("Baris penerimaan tidak ada di PO.");
      }
      received.set(id, received.get(id)! + milli(nonNegative(value)));
    }
  }
  for (const id of Object.keys(current)) {
    if (!received.has(id)) throw new RangeError("Baris penerimaan tidak ada di PO.");
  }
  const lines = Object.entries(ordered).map(([id, value]) => {
    const order = milli(nonNegative(value));
    const previous = received.get(id)!;
    if (previous > order) throw new RangeError("Riwayat penerimaan melebihi pesanan.");
    const incoming = milli(nonNegative(current[id] ?? 0));
    const remaining = order - previous - incoming;
    return { id, ordered: quantity(order), received: quantity(previous), current: quantity(incoming),
      remaining: quantity(remaining < 0n ? 0n : remaining), error: remaining < 0n ? "Diterima melebihi sisa." : null };
  });
  let status: string = state;
  if (state === "Final") {
    if (![...latest.values()].some(r => r.state === "Final")) status = "Menunggu";
    else status = lines.every(row => row.ordered === row.received) ? "Diterima" : "Diproses";
  }
  const canSave = state === "Final" && lines.some(line => line.current > 0) && lines.every(line => line.error === null);
  return { status, canSave, lines };
}
