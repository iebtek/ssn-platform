# DEV-P166 · Revisi tampilan hasil cek Staging

## Perubahan

- Butir 1 mengikuti `4ee7ab08` pada keadaan terbuka. Pemilih workspace memakai tinggi minimum 66px, padding 10px 12px, jarak 12px, ikon 36px, teks 14px/12px, panah 16px, latar putih bergaris, dan ikon `sidebar-accent`. Keadaan ciut tetap 36px.
- Jarak logo ke pemilih terukur 8px, jarak pemilih ke label grup pertama 20px, dan jarak antar menu 12px.
- Panel bersama memakai `--shadow-panel`, sudut 10px, border tema, dan animasi masuk 120ms. Menu Buat pengajuan memakai sudut 12px dan animasi 140ms.
- Filter Status 240px, Jenis 208px, dan Kolom tabel bersama 176px. Panel Kolom buatan sendiri Inventori CK dan Outlet tetap 300px.
- Kartu Aturan dan Alur popup memakai jarak pada breakpoint dua kolom. Halaman lama memakai jarak 52px pada `xl`.

## Bukti

Banding mockup vs hasil dengan panel terbuka tersimpan di `docs/modul/ui/qa-screenshot/p166/` untuk Status, Jenis, Kolom, bulan, Buat pengajuan, popup Perizinan, dan menu samping pada 360/1280 terang/gelap. Banding dibuka dan diperiksa secara visual.

## Sisa

Tes otomatis panel Kolom Pengajuan dan posisi kartu halaman lama masih tertahan oleh fixture akses lokal pada sesi ini. Login Google sungguhan, iPhone asli, dan CI setelah commit akhir belum terbukti.
