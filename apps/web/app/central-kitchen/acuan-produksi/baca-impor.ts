import { read, utils } from "xlsx";
import { bacaResepImpor } from "@ssn/domain/impor";

export function bacaImporResep(excel: ArrayBuffer, katalog: Omit<Parameters<typeof bacaResepImpor>[0], "baris">) {
  const buku = read(excel, { sheets: "HPP Database" });
  const tab = buku.Sheets["HPP Database"];
  if (!tab) throw new Error("Tab HPP Database tidak ditemukan.");
  return bacaResepImpor({
    ...katalog,
    baris: utils.sheet_to_json<(string | number | null)[]>(tab, {
      header: 1, range: 0, raw: true, defval: null, blankrows: true,
    }),
  });
}
