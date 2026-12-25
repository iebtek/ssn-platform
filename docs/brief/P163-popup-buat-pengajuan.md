# P163 · Popup Buat pengajuan (cabang `codex/p163`)

**Tujuan:** Crew membuat pengajuan tanpa pindah halaman, rapi di HP. Owner `LOCK P163` 26 Des 2026.

## Acuan
Mockup yang sudah di-ACC, hanya di laptop (jangan disalin ke repo): `/Users/iebtek/Documents/claude-project/acuan-popup-buat-pengajuan/index.html`. Bilah kendali di atas mockup bukan bagian aplikasi. Menu samping mockup hanya tiruan: **menu aplikasi tidak diubah**.
Di repo: `apps/web/app/outlet/pengajuan-saya/`, `outlet/{perizinan,banding,kompensasi}/page.tsx`, layar Riwayat absen Crew, `packages/ui/src/components/dialog.tsx`, komponen `central-kitchen/_bersama/`.

## Diminta
1. **Buat pengajuan** tetap daftar kecil, tiap pilihan berikon dan berketerangan singkat. Memilih satu membuka formulirnya sebagai popup.
2. HP: popup naik dari bawah hampir selayar penuh, tombol kirim menempel di bawah, isi bisa digulir. Laptop: dialog di tengah.
3. Menutup popup yang sudah terisi (X, Esc, klik luar, Batal) memunculkan **Buang isian?**. Pemilih tanggal/jam/pilihan di dalam popup tidak boleh ikut memicunya.
4. Banding dari Riwayat absen membuka popup di layar itu juga, tanggal dan rincian terisi.
5. Alamat lama `/outlet/perizinan/`, `/outlet/banding/`, `/outlet/kompensasi/` dan tautan yang ada tetap bekerja (boleh berujung ke popup).
6. Sesudah kirim: popup menutup, pesan **Pengajuan terkirim · <nomor>** (juga dari Riwayat absen), daftar diperbarui.
7. Tabel di HP tetap pola Hub seperti Staging sekarang: geser samping, kolom pertama (Nomor) dan Aksi menempel, Status tepat sebelum Aksi. Jangan diringkas jadi kolom bertumpuk (koreksi Owner 26 Des).
8. Tidak ada kedipan latar gelap saat mengisi: popup tidak di-mount ulang (jangan pakai `key` yang berubah oleh isian).

Pakai komponen Hub yang ada (PilihTanggal, PilihJam, Pilihan, filter); jangan membuat komponen tiruan.

## Tidak berubah
Isian, urutan, validasi, aturan, hak akses (Kompensasi mengikuti `bolehKompensasi`, semua jabatan sesuai P122), database, menu samping, formulir Head Office.

## Skenario wajib (browser 360 dan 1280)
Kirim ketiga jenis; tolak kirim saat isian salah; Buang isian? lewat keempat cara tutup; Banding dari Riwayat absen; akun tanpa hak Kompensasi tidak melihatnya; tautan lama; tidak ada gulir samping. Tes lama tetap lulus tanpa dilonggarkan.

## Cara uji Owner
Di HP: buat ketiga jenis, tutup saat terisi, klik Banding dari Riwayat absen, pastikan tidak ada kedipan.

## Bukti
Typecheck, lint, build, tes browser, tangkapan layar data buatan. DEV-P163 dan QA-P163 di `docs/modul/hrd/`. Push sekali.
