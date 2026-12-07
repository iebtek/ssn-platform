import type { DokumenDocs } from "./blok-docs.ts";

const paragraf = (content: string, namedStyleType = "NORMAL_TEXT") =>
  ({ paragraph: { paragraphStyle: { namedStyleType }, elements: [{ textRun: { content } }] } });

export const contohDokumen = [
  { id: "contoh-peraturan", nama: "Aturan absensi & keterlambatan", kategori: "Peraturan SN", dokumen: { body: { content: [
    paragraf("Aturan absensi & keterlambatan", "HEADING_1"),
    ...Array.from({ length: 15 }, (_, i) => paragraf("Bagian " + (i + 1) + " · Catat kehadiran pada awal dan akhir shift. " +
      "Jika jadwal berubah atau catatan belum sesuai, sampaikan kepada penanggung jawab outlet melalui jalur yang tersedia.")),
  ] } } satisfies DokumenDocs },
  { id: "contoh-sop-outlet", nama: "Tutup toko & setor kas", kategori: "SOP Outlet", dokumen: { body: { content: [
    paragraf("Tutup toko & setor kas", "HEADING_1"), paragraf("Cocokkan catatan kas sebelum menutup outlet."),
  ] } } satisfies DokumenDocs },
  { id: "contoh-sop-ck", nama: "Produksi bumbu dasar", kategori: "SOP CK", dokumen: { body: { content: [
    paragraf("Produksi bumbu dasar", "HEADING_1"), paragraf("Ikuti Acuan Produksi yang aktif."),
  ] } } satisfies DokumenDocs },
  { id: "contoh-sop-ho", nama: "Cek tindak lanjut harian", kategori: "SOP HO", dokumen: { body: { content: [
    paragraf("Cek tindak lanjut harian", "HEADING_1"), paragraf("Tinjau tugas yang masih menunggu."),
  ] } } satisfies DokumenDocs },
  { id: "contoh-template", nama: "Template SPK", kategori: "Template", dokumen: { body: { content: [
    paragraf("Surat Perjanjian Kerja", "HEADING_1"),
    paragraf("{{nama}} ({{id}}) bekerja sebagai {{jabatan}} di {{outlet}} mulai {{tgl_mulai}}."),
    paragraf("Dokumen contoh untuk uji alur. Disetujui HRD."),
  ] } } satisfies DokumenDocs },
];
