import { Fraction, milli, nonNegative, quantity, type Decimal } from "#domain/decimal";
import { blend, priceFraction, type InvoicePrice } from "#domain/cost";
import { formatNumber } from "#domain/format";
import { toBase, unitFactor, type ItemUnits } from "#domain/units";

export interface StockItem extends ItemUnits {
  name: string;
  initialCost?: Decimal;
}

interface Document {
  id: string;
  date: string; // YYYY-MM-DD, nomor dokumen adalah kunci urut kedua dalam tanggal.
  draft?: boolean;
}
type GoodsLine = { amount: Decimal; unit: string };
type Invoice = Document & GoodsLine & { kind: "invoice"; price: InvoicePrice };
type Waste = Document & GoodsLine & { kind: "waste" };
type Count = Document & { kind: "count"; physical: Decimal };
type StockDocument = Invoice | Waste | Count;
export type StockEvent = StockDocument | { kind: "void"; id: string; target: string };
type Column = "opening" | "invoices" | "waste" | "counted" | "late";

interface Entry {
  document: string; // Pemicu, termasuk nomor Void.
  date: string;
  position: string; // Nomor dokumen asal atau opname tujuan.
  column: Column;
  change: bigint; // Bertanda terhadap saldo, dalam 0,001 satuan dasar.
}

interface Posting {
  doc: StockDocument;
  column: Exclude<Column, "late">;
  change: bigint;
  price?: Fraction;
}

function compare(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareDocument(a: Document, b: Document) {
  return compare(a.date, b.date) || compare(a.id, b.id);
}

function entry(posting: Posting, document: string, change: bigint, column: Column = posting.column): Entry {
  return { document, position: posting.doc.id, date: posting.doc.date, column, change };
}

function orderedTotals(rows: Entry[], forPrice: boolean) {
  const totals = new Map<string, Entry>();
  for (const row of rows) {
    const current = totals.get(row.position);
    if (current) current.change += row.change;
    else totals.set(row.position, { ...row });
  }
  // Untuk cek minus, uji setiap dokumen sebelum penyesuaian opname di hari itu.
  // Untuk harga, keputusan 124 mengurutkan semua dokumen setelah Awal menurut nomor.
  const rank = (e: Entry) => e.column === "opening" ? -1 : Number(!forPrice && e.column === "counted");
  return [...totals.values()].sort((a, b) =>
    compare(a.date, b.date) || rank(a) - rank(b) || compare(a.position, b.position));
}

function makePosting(item: StockItem, doc: StockDocument, rows: Entry[]): Posting {
  if (!doc.id || !/^\d{4}-\d\d-\d\d$/.test(doc.date)) throw new RangeError("Tanggal atau nomor dokumen tidak valid.");
  if (doc.kind === "count") {
    const physical = milli(nonNegative(doc.physical));
    if (!rows.length) return { doc, column: "opening", change: physical };
    const system = orderedTotals(rows, false).reduce((sum, row) => {
      const included = row.date < doc.date || (row.date === doc.date &&
        (row.column !== "counted" || row.position < doc.id));
      return included ? sum + row.change : sum;
    }, 0n);
    return { doc, column: "counted", change: physical - system };
  }
  const base = toBase(item, doc.amount, doc.unit);
  const amount = milli(nonNegative(base));
  if (!amount) throw new RangeError("Jumlah dokumen final harus positif.");
  if (doc.kind === "waste") return { doc, column: "waste", change: -amount };
  return { doc, column: "invoices", change: amount, price: priceFraction(item, doc.unit, doc.price, base) };
}

function affectedAnchor(active: Map<string, Posting>, source: Posting) {
  return [...active.values()].filter(p => p.column === "counted" &&
    (p.doc.date > source.doc.date || (p.doc.date === source.doc.date &&
    (source.column !== "counted" || p.doc.id > source.doc.id))))
    .sort((a, b) => compareDocument(a.doc, b.doc))[0];
}

function prepareEntries(active: Map<string, Posting>, rows: Entry[], source: Posting, id: string, voiding: boolean) {
  const change = voiding ? -source.change : source.change;
  const added = [entry(source, id, change)];
  const next = affectedAnchor(active, source);
  if (next && change) added.push(entry(next, id, -change, "late"));
  if (voiding && source.column === "counted") {
    // Saat pindah, rujukan tetap menunjuk dokumen pemicu aslinya.
    for (const row of rows) {
      if (row.position !== source.doc.id || row.column !== "late") continue;
      added.push(entry(source, row.document, -row.change, "late"));
      if (next) added.push(entry(next, row.document, row.change, "late"));
    }
  }
  return added;
}

function shortage(rows: Entry[], added: Entry[], source: Posting) {
  let balance = 0n;
  let minimum = 0n;
  let checking = false;
  const compensation = added.find(row => row.column === "late");
  for (const row of orderedTotals([...rows, ...added], false)) {
    balance += row.change;
    if (row.position === source.doc.id) checking = true;
    if (checking) {
      // Cek juga saldo tepat sebelum penyesuaian otomatis dokumen ini.
      const beforeLate = row.date === source.doc.date && row.position === compensation?.position
        ? balance - compensation.change : balance;
      if (beforeLate < minimum) minimum = beforeLate;
      if (balance < minimum) minimum = balance;
    }
  }
  return -minimum;
}

function stockError(item: StockItem, source: Posting, id: string, missing: bigint) {
  const requested = source.change < 0n ? -source.change : source.change;
  const available = requested - missing;
  const unit = source.doc.kind === "count" ? item.base : source.doc.unit;
  const factor = unitFactor(item, unit);
  const inUnit = (n: bigint) => new Fraction(n, 1000n).over(factor).decimal();
  const display = (n: bigint) => formatNumber(quantity(n)) + " " + item.base +
    (unit === item.base ? "" : " (" + formatNumber(Number(inUnit(n))) + " " + unit + ")");
  const message = source.doc.kind !== "waste" ? "Stok " + item.name + " akan minus. Catat koreksinya dulu."
    : "Stok " + item.name + " tersedia " + display(available) + ", jumlah dibuang " + display(requested) + ".";
  return { ...(source.doc.kind === "count" ? { code: "STOK_MINUS" } : {}), document: id, item: item.name, unit, base: item.base, available: quantity(available),
    requested: quantity(requested), availableInUnit: inUnit(available), requestedInUnit: inUnit(requested), message };
}

function priceHistory(item: StockItem, rows: Entry[], active: Map<string, Posting>) {
  let cost = item.initialCost === undefined ? null : nonNegative(item.initialCost);
  let balance = 0n;
  const history = [];
  for (const row of orderedTotals(rows, true)) {
    const price = active.get(row.position)?.price;
    if (price) {
      const before = cost;
      cost = blend(new Fraction(balance), cost, new Fraction(row.change), price);
      const difference = before && cost.minus(before);
      const percent = before?.numerator && difference ? difference.times(new Fraction(100n)).over(before) : null;
      history.push({ document: row.position, invoicePrice: price.decimal(), before: before?.decimal() ?? null,
        after: cost.decimal(), difference: difference?.decimal() ?? null, percent: percent?.decimal() ?? null });
    }
    balance += row.change;
  }
  return { cost: cost?.decimal() ?? null, history };
}

function postDocuments(item: StockItem, events: readonly StockEvent[], validate: boolean) {
  const active = new Map<string, Posting>();
  const finalized = new Set<string>();
  const rows: Entry[] = [];
  const accepted: StockEvent[] = [];
  const excludedFromCost = new Set<string>();
  const errors = [];
  const warnings = [];
  for (const event of events) {
    if (event.kind !== "void" && event.draft) continue;
    if (finalized.has(event.id)) throw new RangeError("Nomor dokumen sudah dipakai.");
    const voiding = event.kind === "void";
    const source = voiding ? active.get(event.target) : makePosting(item, event, rows);
    if (!source) throw new RangeError("Dokumen Void harus final dan masih aktif.");
    const added = prepareEntries(active, rows, source, event.id, voiding);
    if (validate && (voiding ? source.doc.kind !== "waste" : source.doc.kind === "waste")) {
      const missing = shortage(rows, added, source);
      if (missing) {
        errors.push(stockError(item, source, event.id, missing));
        continue;
      }
    }
    if (!voiding && source.doc.kind === "invoice" && [...active.values()].some(
      p => p.doc.kind === "invoice" && p.doc.date > source.doc.date)) {
      warnings.push({ document: event.id, message: "Faktur bertanggal mundur. Harga modal dihitung ulang." });
    }
    if (voiding && source.doc.kind === "invoice") {
      excludedFromCost.add(source.doc.id);
      excludedFromCost.add(event.id);
    }
    accepted.push(event);
    finalized.add(event.id);
    if (voiding) active.delete(source.doc.id);
    else active.set(event.id, source);
    for (const row of added) rows.push(row);
  }
  return { rows, active, accepted, excludedFromCost, errors, warnings };
}

// Satu barang. Urutan elemen = urutan simpan, terpisah dari tanggal efektif.
export function replayStock(item: StockItem, events: readonly StockEvent[]) {
  const book = postDocuments(item, events, true);
  const { rows, excludedFromCost, errors, warnings } = book;
  // Tanpa faktur yang dibatalkan, opname pertama dapat menjadi saldo Awal pada putar ulang harga.
  const pricing = excludedFromCost.size
    ? postDocuments(item, book.accepted.filter(e => !excludedFromCost.has(e.id)), false)
    : book;
  return { ...priceHistory(item, pricing.rows, pricing.active), errors, warnings,
    balance: quantity(rows.reduce((n, row) => n + row.change, 0n)),
    entries: rows.map(row => ({ ...row, change: quantity(row.change) })) };
}

export type StockEntry = ReturnType<typeof replayStock>["entries"][number];

export function stockPeriod(entries: readonly StockEntry[], from: string, through: string) {
  if (from > through) throw new RangeError("Rentang tanggal terbalik.");
  const sums = { opening: 0n, invoices: 0n, waste: 0n, counted: 0n, late: 0n };
  for (const row of entries) {
    if (row.date > through) continue;
    const column = row.date < from ? "opening" : row.column;
    const change = milli(Fraction.from(row.change));
    sums[column] += column === "waste" ? -change : change;
  }
  const adjustment = sums.counted + sums.late;
  return { opening: quantity(sums.opening), incoming: quantity(sums.invoices), outgoing: quantity(sums.waste),
    counted: quantity(sums.counted), late: quantity(sums.late), adjustment: quantity(adjustment),
    closing: quantity(sums.opening + sums.invoices - sums.waste + adjustment) };
}

export function stockStatus(balance: Decimal, min: Decimal) {
  return Fraction.from(balance).minus(nonNegative(min)).numerator < 0n ? "Di bawah Min" : "Normal";
}
