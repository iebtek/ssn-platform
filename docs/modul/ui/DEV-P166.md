# DEV-P166 · Revisi tampilan hasil cek Staging

## Perubahan

- Butir 1 mengikuti `4ee7ab08` pada keadaan terbuka. Pemilih workspace memakai tinggi minimum 66px, padding 10px 12px, jarak 12px, ikon 36px, teks 14px/12px, dan panah 24px bawaan lucide. Ikon dalam kotak berukuran 20px. Keadaan ciut tetap 36px.
- Jarak logo ke pemilih terukur 8px, tengah tulisan label grup pertama 36px dari tepi bawah pemilih, dan jarak antar menu 12px.
- Baris Faceted/Status memakai tinggi 34px, padding 5px 8px, jarak 2px, radius 6px, dan huruf 13px. Command palette tidak ikut berubah.
- Panel bersama memakai `--shadow-panel`, sudut 10px, border tema, dan animasi masuk 120ms. Menu Buat pengajuan memakai sudut 12px dan animasi 140ms.
- Filter Status 240px, Jenis 208px, dan Kolom tabel bersama 176px. Panel Kolom buatan sendiri Inventori CK dan Outlet tetap 300px.

## Bukti

Banding panel terbuka mockup vs hasil tersimpan di `docs/modul/ui/qa-screenshot/p166/` untuk Status, Jenis, Kolom, bulan, Buat pengajuan, dan menu samping pada 360/1280 terang/gelap. Popup Perizinan tersedia pada 1280. Banding dibuka dan diperiksa secara visual.

## Sisa

Pengukuran otomatis Kolom Pengajuan dan kartu halaman lama belum terbukti pada fixture lokal. Login Google sungguhan, iPhone asli, dan CI setelah commit akhir belum terbukti.
