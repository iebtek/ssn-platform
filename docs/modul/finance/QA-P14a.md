# QA P14a — Peran Purchasing

- SQL penuh lulus di database Supabase lokal baru pada jalur 1 (31 berkas, 990 tes). Matriks P14a menguji hak Owner, Manager, Purchasing, dan Inventory melalui RPC, RLS, serta tampilan data server. Harga beli lama tetap tersimpan ketika Inventory mengubah data lain.
- Chromium 360 dan 1280 serta WebKit 360 meluluskan 181 tes alur pembelian, PO, Faktur, Bahan Baku, satuan, undangan, akses peran, dan isian angka terkait. Enam skenario dilewati sesuai konfigurasi lama yang membatasi proyek untuk skenario operator dan matriks isian angka. Sebanyak 12 tes tambahan meluluskan matriks akses peran di Chromium 1280 dan WebKit 360. Enam tes ulang meluluskan cek cetak PO serta harga beli baca saja pada ketiga proyek.
- Owner mengundang akun Purchasing. Akun tersebut membuat dan mengubah PO, menyimpan Final, serta membuka dialog Kirim ke WA. Inventory tetap bisa membuka dan mencetak PO, menerima Faktur dengan harga yang dapat diubah, dan membaca harga beli di Bahan Baku. Tangkapan tema terang 360 dan 1280 ada di [qa-screenshot/p14a](qa-screenshot/p14a/).
- Putaran awal memakai Supabase lokal tanpa Storage sehingga unggah lampiran gagal. Regresi unggah lampiran lulus setelah Storage diaktifkan.
- Typecheck, lint, unit, dan build lulus.
- Login Google asli, pengiriman WhatsApp sungguhan, perangkat iPhone fisik, dan Staging belum diuji.
