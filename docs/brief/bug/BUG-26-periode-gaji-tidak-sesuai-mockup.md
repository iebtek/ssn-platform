# BUG-26 · Periode gaji tidak sesuai mockup yang disetujui

**Tujuan:** Layar Periode gaji sama dengan desain yang sudah disetujui.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Layar Periode gaji berbeda dari mockup (v4 M4/M5): kartu langkah tanpa judul langkah dan tombol aksi utama seperti mockup ("LANGKAH 2 DARI 4 · SEKARANG", status Menunggu · Finance, Buka Rekap gaji + Buka Transfer karyawan), tabel Temuan tanpa pesan peringatan/kolom Buka berformat tautan, judul dan pilihan periode berbeda (Periode lain vs dua pemilih Bulan/Tahun), stepper berbeda.

## Cara melihat
HRD › Gaji › Periode gaji; bandingkan dengan tangkapan mockup di bawah.

## Hasil diminta
1. Samakan tampilan dengan mockup yang disetujui (`mockup-hrd-v4-m4.html`, layar Periode gaji): header, stepper, kartu ringkasan, kartu langkah aktif, tabel Temuan. Agent mencocokkan tiap komponen dan melapor bagian yang sengaja berbeda karena data Staging (mis. Total TF 1 "—" bila belum ada).
2. Pemilih periode: ikuti mockup. Orchestrator menandingkan tangkapan berdampingan sebelum siap uji.

## Tangkapan
![periode gaji halaman nyata](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-halaman-nyata.png)
*periode gaji halaman nyata*

![periode gaji halaman mockup](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-halaman-mockup.png)
*periode gaji halaman mockup*

![periode gaji kartu langkah nyata](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-kartu-langkah-nyata.png)
*periode gaji kartu langkah nyata*

![periode gaji kartu langkah mockup](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-kartu-langkah-mockup.png)
*periode gaji kartu langkah mockup*
