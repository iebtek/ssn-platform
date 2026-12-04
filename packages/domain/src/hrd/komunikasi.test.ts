import { expect, test } from "vitest";
import { isiTemplateSPK, penerimaBroadcast, statusBroadcast } from "./komunikasi";
import { konversiDocs } from "./blok-docs";

test("Broadcast mengambil snapshot sasaran aktif dan menghitung status tiga keadaan", () => {
  const karyawan = [
    { id: "a", outletId: "01", jabatan: "Staff" },
    { id: "b", outletId: "02", jabatan: "SPV" },
    { id: "c", outletId: "01", jabatan: "Staff", tanggalKeluar: "2026-12-03" },
  ] as const;
  const pilih = (jenis: "semua" | "outlet" | "jabatan", sasaran: string[]) =>
    penerimaBroadcast(karyawan, { jenis, sasaran }, "2026-12-04").map(({ id }) => id);
  expect(pilih("semua", [])).toEqual(["a", "b"]);
  expect(pilih("outlet", ["01"])).toEqual(["a"]);
  expect(pilih("jabatan", ["SPV"])).toEqual(["b"]);
  expect([statusBroadcast(false, 0, 2), statusBroadcast(true, 1, 2), statusBroadcast(true, 2, 2)])
    .toEqual(["Terkirim", "Belum konfirmasi", "Sudah konfirmasi"]);
});

test("Konversi Docs hanya menghasilkan blok data yang dikenal, termasuk gambar privat", async () => {
  const p = (content: string, bullet?: { listId: string }) => ({ paragraph: { elements: [{ textRun: { content } }], bullet } });
  const hasil = await konversiDocs({
    tabs: [{ documentTab: {
      body: { content: [
        { paragraph: { ...p("SOP").paragraph, paragraphStyle: { namedStyleType: "HEADING_1" } } },
        p("Satu", { listId: "1" }), p("Dua", { listId: "1" }),
        { table: { tableRows: [{ tableCells: [{ content: [p("Kolom")] }] }] } },
        { paragraph: { elements: [{ inlineObjectElement: { inlineObjectId: "i" } }, { richLink: { uri: "javascript:abaikan()" } }] as never } },
        p("<script>ini hanya teks</script>"),
      ] },
      inlineObjects: { i: { inlineObjectProperties: { embeddedObject: {
        description: "Foto uji", imageProperties: { contentUri: "sumber-uji" },
      } } } },
    } }],
  }, async (alamat) => alamat === "sumber-uji" ? "dokumen/foto.png" : "");
  expect(hasil).toEqual([
    { jenis: "judul", tingkat: 1, teks: "SOP" },
    { jenis: "daftar", butir: ["Satu", "Dua"] },
    { jenis: "tabel", baris: [["Kolom"]] },
    { jenis: "gambar", alt: "Foto uji", berkas: "dokumen/foto.png" },
    { jenis: "paragraf", teks: "<script>ini hanya teks</script>" },
  ]);
});

test("Template SPK mengisi lima kolom tanpa mengubah path gambar", () => {
  expect(isiTemplateSPK([
    { jenis: "judul", tingkat: 1, teks: "{{nama}} · {{id}}" },
    { jenis: "daftar", butir: ["{{jabatan}}", "{{outlet}}"] },
    { jenis: "tabel", baris: [["{{tgl_mulai}}"]] },
    { jenis: "gambar", berkas: "spk/ttd.png", alt: "HRD" },
  ], { nama: "Karyawan Uji", id: "3-01", jabatan: "Staff", outlet: "Kaliombo", tgl_mulai: "2026-12-04" })).toEqual([
    { jenis: "judul", tingkat: 1, teks: "Karyawan Uji · 3-01" },
    { jenis: "daftar", butir: ["Staff", "Kaliombo"] },
    { jenis: "tabel", baris: [["2026-12-04"]] },
    { jenis: "gambar", berkas: "spk/ttd.png", alt: "HRD" },
  ]);
});
