# Draf Pengambilan barang

Versi 17 Desember 2026 untuk review Owner. Data dan nomor PO sintetis. Acuan visual 529–532 dan acuan komponen dari salinan `ref-main`. Detail dialog, syarat foto, dan tombol dicocokkan dengan `apps/web/app/head-office/ambil-barang/layar.tsx` di `origin/main` (`a4501505e6db`).

## Perubahan dari gambar acuan

| Acuan | Perubahan |
| --- | --- |
| 529 · Formulir | Tetap memakai saklar dan pilihan Otomatis/Manual. Otomatis menonjolkan tanggal dengan hari dan bulan lengkap, diikuti teks “Dihitung dari hari rute Logistik.” Jika tanggal otomatis kosong, area yang sama menampilkan peringatan untuk mengatur rute. Manual menampilkan pemilih tanggal, petunjuk hari rute atau hari tambahan dari Atur rute, dan contoh pesan galat di bawahnya. Diantar ke dan Catatan untuk Logistik tetap tersedia saat saklar aktif. |
| 530 · Kartu baca | Ambil kapan, Mode, dan Diantar ke punya label tetap. Di HP, tanggal dan mode sejajar, lalu tujuan memakai satu baris selebar kartu. Catatan mendapat lebar penuh. Status Menunggu dan tautan Lihat tugas berada dalam satu baris bersekat. |
| 531 · Sudah diambil | Daftar nama, jumlah, dan satuan punya kepala kolom. Baris punya garis pemisah horizontal. Konfirmasi di luar jadwal, Keterangan opsional, dan Foto barang dipisah jelas. Batal dan Simpan tetap terjangkau saat isi bergulir. Fokus awal di Batal. Simpan aktif setelah konfirmasi dan foto contoh tersedia. |
| 532 · Barang | Susunan daftar barang sama dengan dialog Sudah diambil. Catatan untuk Logistik berlabel dan berada di bawah daftar. Fokus awal pada tombol Tutup. |

Gunakan **Keadaan contoh formulir** di bawah kartu untuk langsung membuka Otomatis tanpa rute, Manual terisi, Manual dengan galat, atau saklar nonaktif. Pada kalender contoh, 22 Desember 2026 bukan hari rute dan 23 Desember 2026 adalah hari tambahan yang bisa dipilih.

## Komponen Hub yang dipakai

- `Switch` 44 × 24 px dan `PilihanModeJadwal` memakai `ToggleGroup` `type="single"` varian `outline`. Segmen memakai tinggi 36 px, sisi luar membulat 6 px, dan garis menyambung. Hub membedakan segmen formulir ini dari tab bergaris bawah untuk berpindah layar.
- `PilihTanggal` membuka kalender tunggal dalam popover di laptop dan dialog di HP. `Pilihan` memakai pemicu 32 px dan daftar opsi kustom. `Textarea` mengikuti tinggi minimum 64 px. Warna memakai `theme.css`, dengan bayangan dari peta tombol Hub.
- Kartu memakai `Card` dan `kartuIsian` (`bg-sidebar`, bantalan 24 px di laptop dan 16 px di HP). Kartu Pengambilan barang adalah kartu rincian PO. Panduan kartu ringkasan bergradasi berlaku pada ringkasan angka seperti PO belum difakturkan di menu yang sama.
- Menunggu memakai komponen `Status` varian kuning dengan ikon jam 12 px. Lihat tugas tetap tautan dengan warna `action-primary` agar terbaca pada tema gelap.
- Dialog mengikuti pola formulir dan pratinjau. Keduanya memakai garis kepala dan area isi bergulir. Formulir memakai garis kaki, Batal dengan ikon X, dan Simpan utama dengan ikon centang. Ukuran tombol 36 px, radius 8 px, teks 13 px, ikon 14 px. Escape menutup dialog dan fokus kembali ke pemicu. Tab serta Shift+Tab tetap di dalam dialog.

## Bagian yang berbeda dari Hub atau layar saat ini

- **Usulan untuk Hub · ToggleGroup terpilih = hitam.** Segmen terpilih memakai `--foreground` sebagai latar dan `--background` sebagai warna teks. Tema terang memakai hitam `#0A0A0A` dengan teks putih `#FFFFFF`. Tema gelap memakai latar terang `#FAFAFA` dengan teks gelap `#0A0A0A`. Opsi biasa memakai latar `--background` dengan garis `--border`. Saat disorot penunjuk, opsi biasa memakai `--muted`. Fokus keyboard tetap memakai cincin merah. Usulan ini baru diterapkan pada mockup Pengambilan barang. Owner memutuskan apakah pola ini berlaku untuk semua pemakai ToggleGroup.
- **Usulan untuk Hub** pada mode Otomatis. Blok baca tanggal dengan ikon kalender, tanggal besar, dan teks sumber rute menggantikan satu baris teks pada pola Hub saat ini. Keadaan kosong memakai panel peringatan kuning di posisi yang sama.
- **Usulan untuk Hub** pada rincian kartu. Mode mendapat label sendiri, catatan memenuhi lebar kartu, dan status serta tautan mendapat baris bawah bersama.
- **Usulan untuk Hub** pada daftar pendek di dialog. Nama, Jumlah, dan Satuan sejajar pada tiga kolom tanpa garis vertikal. Nama panjang membungkus utuh di HP. Daftar ini bagian dari satu dokumen PO, sehingga pagination dan aturan geser tabel daftar utama tidak berlaku.
- Dialog Sudah diambil mendapat tombol Tutup di kepala, selain Batal di kaki. Nomor PO turun utuh ke baris berikutnya jika judul sempit. Di aplikasi saat ini, tombol Tutup di kepala hanya tersedia pada dialog Barang untuk dua layar ini.

## Bukti render dan interaksi

Ada 28 PNG pada `bukti/` dengan pola `ambil-<layar>-<1280 atau 360>-<terang atau gelap>.png`. Render dibuat di Chrome headless 1280 × 720 dan Playwright dengan emulasi HP 360 × 800. Revisi warna segmen direkam ulang pada 16 PNG untuk `form-otomatis`, `form-otomatis-kosong`, `form-manual`, dan `form-manual-galat`. Bukti `kartu-baca`, `dialog-sudah-diambil`, dan `dialog-barang` tetap memakai render awal. Bukti tambahan `ambil-dialog-sudah-diambil-360x520-gulir-terang.png` menunjukkan footer setelah menggulir daftar 13 baris dan Keterangan 500 karakter.

Kontras teks segmen terpilih terukur 19,80:1 pada tema terang dan 18,97:1 pada tema gelap. Warna saat disorot penunjuk dan cincin fokus keyboard diperiksa. Diperiksa juga pilihan segmen lewat keyboard, saklar mati serta aktif kembali, kalender untuk hari rute dan hari tambahan, galat tanggal, pilihan tujuan, buka-tutup dan siklus fokus dialog, pemulihan fokus ke pemicu, serta syarat Simpan. Di layar pendek, bagian bawah isi perlu digulir. Tombol Batal dan Simpan tetap terlihat, termasuk setelah gulir sampai akhir.

Bukti yang belum tersedia mencakup HP fisik, tampilan aplikasi Staging per peran, serta jadwal server, kamera, lokasi, unggahan, dan simpan sungguhan. Draf mensimulasikan tanggal, bukti foto, dan hasil Simpan di halaman. Lihat tugas membuka tugas sintetis dalam draf.
