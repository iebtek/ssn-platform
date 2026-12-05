# QA P14x · Bilah aksi PO dan Faktur

- Baseline `eb1ba95`, WebKit 360, satu worker. Saat `ck_kategori` disimulasikan gagal dengan HTTP 503, detail PO menampilkan galat muat dan tombol **Buat Faktur Pembelian** tidak ada dalam lima detik.
- Setelah perbaikan, simulasi yang sama lulus pada Chromium 360, Chromium 1280, dan WebKit 360 dengan satu worker. Tindakan **Buat Faktur Pembelian** dan **Cetak** aktif pada detail yang sesuai, dan nama bahan tetap tampil.
- Typecheck, lint, unit, serta build dengan setelan Supabase jalur 2 lulus.
- WebKit 360, `--repeat-each 5 --workers=1`. Enam kasus dari log CI lulus 30/30. Kasusnya adalah daftar dan mutasi data induk P3, pembelian P4, alur stok P5, pemilih PO P6k, galat Void P7f, dan bilah detail P12h. Pengulangan difokuskan pada kasus yang dilaporkan, sehingga kasus lain di enam berkas tidak diulang lima kali.
- Sampel `uptime` saat putaran WebKit mencatat beban satu menit sekitar 12–25. Beban berasal dari proses yang sedang berjalan di laptop. Kondisi tiga worker CI dan akar setiap kegagalan sementara di layar lain belum terbukti.
- Chromium 1280, `--repeat-each 5 --workers=1`. Kasus P12h yang gagal di CI lulus 5/5.
