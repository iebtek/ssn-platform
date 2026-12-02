import { read, utils, type WorkSheet } from "xlsx";
import { siapkanImpor } from "@ssn/domain/impor";

function baris(sheet: WorkSheet | undefined, nama: string) {
  if (!sheet) throw new Error("Tab " + nama + " tidak ditemukan.");
  const rows = utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    range: 0,
    raw: true,
    defval: null,
    blankrows: true,
  });
  const sku = rows[1]?.indexOf("SKU") ?? -1;
  if (sku >= 0) {
    rows.slice(2).forEach((row, i) => {
      const cell = sheet[utils.encode_cell({ r: i + 2, c: sku })];
      if (cell) row[sku] = utils.format_cell(cell);
    });
  }
  return rows;
}

export function bacaImpor(excel: ArrayBuffer, csv?: string) {
  const tabs = ["Stock Master-CK", "HPP Database", "Supplier"] as const;
  const workbook = read(excel, { sheets: [...tabs] });
  const daftar = csv === undefined ? undefined : read(csv.replace(/^\uFEFF/, ""), { type: "string", raw: true, FS: "," });
  const supplier = daftar ? daftar.Sheets[daftar.SheetNames[0]] : workbook.Sheets[tabs[2]];
  if (!supplier) throw new Error("Tab Supplier tidak ditemukan. Tambahkan tab Supplier atau pilih berkas supplier (.csv).");
  const sumber = {
    bahan: baris(workbook.Sheets[tabs[0]], tabs[0]),
    produk: baris(workbook.Sheets[tabs[1]], tabs[1]),
    supplier: baris(supplier, tabs[2]),
  };
  const { data, laporan } = siapkanImpor(sumber);
  return {
    data,
    cariBarisNama(jenis: "bahan" | "produk", nama: string) {
      const rows = sumber[jenis];
      const kolom = rows[1]?.map((sel) => String(sel ?? "").trim()).indexOf(jenis === "bahan" ? "Nama" : "Nama Produk");
      return rows.findIndex((row, i) => i > 1 && String(row[kolom] ?? "").trim() === nama) + 1;
    },
    laporan: laporan.map((catatan) => {
      const rows = sumber[catatan.sumber];
      const kolom = rows[catatan.sumber === "supplier" ? 0 : 1]?.indexOf(
        catatan.sumber === "produk" ? "Nama Produk" : "Nama",
      );
      return { ...catatan, nama: rows[catatan.baris - 1]?.[kolom] };
    }),
  };
}
