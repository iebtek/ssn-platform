# BUG-35 · Perubahan pratinjau dan peringatan saat tanggal mulai digeser

Temuan Owner · Staging, akun Owner · Alur 2, 13 Des 2026. Termasuk [P86](../P86-revisi-uji-alur2.md), Locked 14 Des 2026.

## Cara melihat

Dengan versi berikutnya 17 Des, ubah Berlaku mulai 13 → 14 Des tanpa menyimpan. Pola Masuk/Libur yang terlihat sama, tetapi Minggu bergeser 13 → 20, angka dan peringatan berubah.

## Keputusan desain Owner · 13 Des 2026

Saat mengganti tanggal berlaku, pertahankan draf yang sedang diubah. Jelaskan cakupan tanggal aktual secara terpisah dari simulasi tujuh hari. Uji pola, anggota, alasan dan data tersimpan sebelum/sesudah mengganti tanggal dan saat melintasi versi. Tidak ada bukti pola tersimpan berubah dari tangkapan ini.

**Revisi tampilan 13 Des:** Keterangan masa berlaku langsung di bawah Analisa, bukan panel tiga kolom. Pada 1024/1280 px ukur posisi atas dan tinggi isian Berlaku mulai, Alasan, Batal serta Simpan versi: harus sejajar (selisih maksimal 1 px). Teks Paling cepat di baris tersendiri, tidak mengangkat tanggal. Pada 360 px isian bertumpuk dan dua tombol berdampingan. Lampiran 399 dan 403 tetap di luar repo. Lihat juga BUG-37.

**Acuan 405:** Jadwal tanpa pencarian “Cari anggota”. Tab Outlet langsung setelah kepala layar. Semua anggota tetap terlihat di tabel, pencarian Riwayat versi tidak diubah.

## Acuan kode

packages/domain/src/hrd/jadwal.ts:31–40,76–122; apps/web/app/head-office/jadwal/page.tsx:48–130; hrd_jadwal_lintas.

## Tangkapan

[![Tangkapan 393](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/393.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/393.png)

[![Tangkapan 394](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/394.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/394.png)
