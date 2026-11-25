export const stock = [
  { id: "BB-001", name: "Ayam Fillet", category: "Protein", quantity: 24.5, unit: "kg", cost: 48200, minimum: 10 },
  { id: "BB-002", name: "Bawang Merah", category: "Bumbu", quantity: 8, unit: "kg", cost: 38250, minimum: 5 },
  { id: "BB-003", name: "Bawang Putih", category: "Bumbu", quantity: 11.5, unit: "kg", cost: 34600, minimum: 5 },
  { id: "BB-004", name: "Cabai Rawit Merah", category: "Bumbu", quantity: 3.5, unit: "kg", cost: 62000, minimum: 8 },
  { id: "BB-005", name: "Daun Bawang", category: "Sayuran", quantity: 5, unit: "kg", cost: 18500, minimum: 2 },
  { id: "BB-006", name: "Kerupuk Bawang", category: "Bahan Kering", quantity: 42, unit: "kg", cost: 17300, minimum: 15 },
  { id: "BB-007", name: "Kol Putih", category: "Sayuran", quantity: 0, unit: "kg", cost: 11000, minimum: 4 },
  { id: "BB-008", name: "Makaroni Pipa", category: "Bahan Kering", quantity: 38, unit: "kg", cost: 21500, minimum: 12 },
  { id: "BB-009", name: "Merica Bubuk", category: "Bumbu", quantity: 4.2, unit: "kg", cost: 86000, minimum: 2 },
  { id: "BB-010", name: "Minyak Goreng", category: "Bahan Kering", quantity: 56, unit: "L", cost: 16500, minimum: 20 },
  { id: "BB-011", name: "Sawi Hijau", category: "Sayuran", quantity: 4, unit: "kg", cost: 15400, minimum: 6 },
  { id: "BB-012", name: "Telur Ayam", category: "Protein", quantity: 120, unit: "butir", cost: 2150, minimum: 48 },
  { id: "BB-013", name: "Tepung Tapioka", category: "Bahan Kering", quantity: 70, unit: "kg", cost: 13900, minimum: 20 },
  { id: "BB-014", name: "Wortel", category: "Sayuran", quantity: 10, unit: "kg", cost: 12750, minimum: 3 },
];

export type StockItem = (typeof stock)[number];
export const categories = [...new Set(stock.map((item) => item.category))].sort();
export const suppliers = ["Dapur Niaga Contoh", "Pangan Reka Bersama", "Sayur Kebun Contoh"];
export const demoDate = "2026-11-26";

export const purchases = [
  480, 830, 610, 1250, 1050, 1510, 860, 980, 1430, 1950,
  1360, 780, 1200, 1640, 1300, 2190, 1870, 1470, 1090, 1730,
  1290, 910, 1560, 2040, 1670, 2430, 1880, 2240, 1720, 2580,
].map((amount, index) => ({
  date: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(2026, 9, 28 + index))),
  amount: amount * 1000,
}));
