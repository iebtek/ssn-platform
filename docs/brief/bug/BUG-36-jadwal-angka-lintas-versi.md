# BUG-36 · Terjadwal dan Kebutuhan kosong Kam–Min

Temuan Owner · Staging, akun Owner · Alur 2, 13 Des 2026. Termasuk [P86](../P86-revisi-uji-alur2.md), Locked 14 Des 2026.

## Cara melihat

Draf 14 Des 2026, versi terencana mulai 17 Des. Sen–Rab ada angka. Kam–Min tampil tanda hubung walau sel Masuk/Libur masih terlihat dan bisa diedit.

## Keputusan desain Owner · 13 Des 2026

Terjadwal dan Kebutuhan menampilkan simulasi tujuh hari penuh dari pola draf termasuk Kam–Min. Tandai batas nyata secara terpisah; jangan mencampur anggota versi berikutnya. Bedakan nol dari data yang belum tersedia. Selaraskan dengan Analisa dan peringatan.

## Acuan kode

apps/web/app/head-office/jadwal/tabel-pola.tsx:95–128; packages/domain/src/hrd/jadwal.test.ts:23; docs/modul/hrd/QA-P49.md. Terkait BUG-32 dan BUG-35.

## Tangkapan

[![Tangkapan 394](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/394.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/394.png)

[![Tangkapan 396](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/396.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/396.png)
