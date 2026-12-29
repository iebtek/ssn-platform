# P58-B · Slip gaji sesuai mockup

Owner 28 Des 2026 (1A): layar slip dan PDF disamakan dengan mockup. Ini perbaikan tampilan; aturan hitung, waktu terbit, isi beku, revisi, RLS dan Kirim ke WA TIDAK diubah.

## Acuan
`docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`, layar `payslip`, `payslip-ck`, `payslip-saya`, `payslip-saya-kosong` (buka headless, 1280 dan 360). Bila mockup lain atau keputusan Owner yang lebih baru berbeda (lihat P58 butir 1 sampai 5, P99, keputusan 109 dan 121 B), keputusan terbaru menang dan dicatat.

## Yang harus sama
Logo Seblak Ngambek, judul dan catatan "Dokumen rahasia", label mode Outlet/CK; pita periode dengan tanggal TF 1 dan TF 2; identitas 3 kolom (HP 2 kolom) termasuk Status gaji dan Jam kerja; Kehadiran 4 kotak (HP 2x2); baris komponen dengan keterangan hitungan dan warna plus/minus; total per transfer; kotak Total gaji diterima dengan jabaran; tabel rincian keterlambatan; catatan tanggal cetak; kartu Transfer dan Payslip di samping. Baris bernilai kosong tetap disembunyikan. PDF memakai tampilan yang sama.

## Data yang belum tersimpan di slip terbit
Slip terbit bersifat beku. Bila keterangan hitungan, status gaji, jam kerja atau rincian telat tidak ikut tersimpan, JANGAN menghitung ulang dari data sekarang untuk slip lama: tampilkan yang tersedia, simpan bidang tambahan untuk slip yang terbit sesudahnya lewat migrasi aman, dan laporkan apa yang tidak bisa tampil pada slip lama.

## Wilayah
apps/web/app/_hrd/gaji/**, apps/web/app/head-office/periode-gaji/rincian.tsx, layar Payslip saya, migrasi baru bila perlu (nomor sesudah yang terbaru di main dan codex/p176-d2), tes terkait.

## Syarat selesai
Tes lulus, dan tangkapan BERDAMPINGAN mockup vs aplikasi untuk layar, PDF, Outlet, CK, Payslip saya pada 1280 dan 360 di docs/modul/hrd/qa-screenshot/p58-b/ dengan data sintetis. Di laporan tulis daftar "Dihapus" dan "Ditambah" dibanding mockup. Orchestrator memeriksa gambarnya sebelum gabung.
