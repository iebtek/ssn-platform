import { formatNumber, formatRupiah, stockBalance } from "@ssn/domain";

const materials = [
  { id: "BB-001", name: "Ayam Fillet", category: "Protein", unit: "kg", cost: 48200, minimum: 10 },
  { id: "BB-002", name: "Bawang Merah", category: "Bumbu", unit: "kg", cost: 38250, minimum: 5 },
  { id: "BB-003", name: "Bawang Putih", category: "Bumbu", unit: "kg", cost: 34600, minimum: 5 },
  { id: "BB-004", name: "Cabai Rawit Merah", category: "Bumbu", unit: "kg", cost: 62000, minimum: 8 },
  { id: "BB-005", name: "Daun Bawang", category: "Sayuran", unit: "kg", cost: 18500, minimum: 2 },
  { id: "BB-006", name: "Kerupuk Bawang", category: "Bahan Kering", unit: "kg", cost: 17300, minimum: 15 },
  { id: "BB-007", name: "Kol Putih", category: "Sayuran", unit: "kg", cost: 11000, minimum: 4 },
  { id: "BB-008", name: "Makaroni Pipa", category: "Bahan Kering", unit: "kg", cost: 21500, minimum: 12 },
  { id: "BB-009", name: "Merica Bubuk", category: "Bumbu", unit: "kg", cost: 86000, minimum: 2 },
  { id: "BB-010", name: "Minyak Goreng", category: "Bahan Kering", unit: "L", cost: 16500, minimum: 20 },
  { id: "BB-011", name: "Sawi Hijau", category: "Sayuran", unit: "kg", cost: 15400, minimum: 6 },
  { id: "BB-012", name: "Telur Ayam", category: "Protein", unit: "butir", cost: 2150, minimum: 48 },
  { id: "BB-013", name: "Tepung Tapioka", category: "Bahan Kering", unit: "kg", cost: 13900, minimum: 20 },
  { id: "BB-014", name: "Wortel", category: "Sayuran", unit: "kg", cost: 12750, minimum: 3 },
];

// Satuan dasar per barang. Pergerakan contoh untuk periode November.
const movements = [
  [21, 5, 1, -0.5, 0],
  [6, 3, 1, 0, 0],
  [10, 2, 0, -0.5, 0],
  [5, 2, 3, 0, -0.5],
  [4, 2, 1, 0, 0],
  [40, 5, 2, -1, 0],
  [2, 1, 3, 0, 0],
  [35, 4, 1, 0, 0],
  [4, 1, 0.8, 0, 0],
  [50, 8, 3, 1, 0],
  [5, 1, 2, 0, 0],
  [100, 24, 4, 0, 0],
  [60, 12, 1, 0, -1],
  [8, 3, 1, 0, 0],
];
export const stock = materials.map((item, index) => {
  const [opening, invoices, waste, counted, late] = movements[index];
  const movement = { opening, invoices, waste, counted, late };
  const { adjustment, closing } = stockBalance(movement);
  return {
    ...item,
    ...movement,
    adjustment,
    quantity: closing,
    kind: "Bahan",
    status: closing < 0 ? "Minus" : closing < item.minimum ? "Di bawah minimum" : "Normal",
  };
});
export type StockItem = (typeof stock)[number];
export const categories = [...new Set(stock.map((item) => item.category))].sort();
export const suppliers = ["Dapur Niaga Contoh", "Pangan Reka Bersama", "Sayur Kebun Contoh"];
export const demoDate = "2026-11-26";

export const purchases = [
  480, 830, 610, 1250, 1050, 1510, 860, 980, 1430, 1950, 1360, 780, 1200, 1640, 1300, 2190, 1870, 1470, 1090,
  1730, 1290, 910, 1560, 2040, 1670, 2430, 1880, 2240, 1720, 2580,
].map((amount, index) => {
  const date = new Date(Date.UTC(2026, 9, 28 + index));
  const total = amount * 1000;
  const fromOrder = Math.round(total * (0.45 + (index % 5) / 12));
  return {
    date: date.toISOString().slice(0, 10),
    label: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(date),
    amount: total,
    fromOrder,
    direct: total - fromOrder,
    number: "FP/CK/" + String(index + 1).padStart(4, "0"),
    supplier: suppliers[index % suppliers.length],
  };
});

export const recent = purchases.slice(-5).reverse();
const onHand = stock.reduce((total, item) => total + item.quantity * item.cost, 0);
const minimumCount = stock.filter((item) => item.status === "Di bawah minimum").length;
const monthInvoices = purchases.filter((item) => item.date.startsWith(demoDate.slice(0, 7)));
export const metrics = [
  {
    label: "Nilai stok",
    value: formatRupiah(onHand),
    detail: "Harga modal × stok akhir",
    note: "Seluruh bahan",
    short: stock.length + " bahan",
  },
  {
    label: "Bahan di bawah minimum",
    value: formatNumber(minimumCount),
    detail: "Perlu pengadaan",
    note: "Dipantau per satuan dasar",
    short: "Min",
  },
  {
    label: "Purchase Order terbuka",
    value: "7",
    detail: "Menunggu atau diproses",
    note: "5 menunggu · 2 diproses",
    short: "PO",
  },
  {
    label: "Faktur bulan ini",
    value: formatNumber(monthInvoices.length),
    detail: "Faktur Pembelian final",
    note: "November 2026",
    short: "Final",
  },
];

export const initialInvoice = {
  supplier: suppliers[0],
  date: demoDate,
  number: "FP/CK/0031",
  rows: [
    { id: 1, material: "BB-004", quantity: "12,5", price: "61.000" },
    { id: 2, material: "BB-013", quantity: "25", price: "13.500" },
  ],
};
