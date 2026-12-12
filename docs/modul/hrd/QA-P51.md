# QA P51 · Freelance

## Kriteria brief

| Kriteria | Hasil dan bukti |
|---|---|
| Duplikat saat kiriman bersamaan | Lulus untuk registri di Supabase lokal jalur 2. Dua transaksi benar-benar tumpang tindih. Transaksi kedua menunggu kunci sebelum transaksi pertama selesai, lalu mendapat penolakan duplikat. Jumlah baris hasil tetap satu. Fixture uji dibersihkan. Shift belum diuji. |
| Crew tidak melihat data bayar | Lulus. Tes SQL mencakup akses langsung ke tabel, respons pencarian lintas Outlet, penetapan Outlet dari sesi, serta penolakan akses akun yang tidak berhak. |
| Durasi dan nominal sama dengan Sheet | Lulus 6 tes domain dengan data fiktif. Ada menit parsial, titik tengah pembulatan, jam pulang kosong, dan batas 12 jam. Nominal untuk penggunaan aplikasi menunggu pilihan PM atas perbedaan dengan mockup. |
| HRD hanya menyiapkan pembayaran setelah syarat lengkap | Belum diuji. Pencatatan shift dan sumber pemeriksaan foto belum tersambung. |
| Shift disetujui muncul sekali di sumber P57 | Belum diuji. Kontrak baca shift siap bayar belum tersedia. |
| Tabel dan hasil aksi di HP dan laptop | Belum diuji untuk P51. Empat layar dan tangkapan 360/1280 belum tersedia. |

## Pemeriksaan cabang

- SQL P51 13 dari 13 lulus. Migrasi diterapkan sendiri di jalur 2. Cadangan lokal sudah punya tabel P46 dengan nomor riwayat lama sehingga uji migrasi berurutan berhenti di P46. Uji dari database kosong belum terbukti.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build jalur 2 lulus. Lint memberi dua peringatan lama di skrip mockup HRD. Vitest 375 lulus dan 2 dilewati. Cakupan baris domain 92,65%.
- Penjaga tabel `tests/keseragaman-daftar.spec.ts` lulus 2 dari 2 di Chromium pada 360 px dan 1280 px setelah Storage lokal aktif.
- Kamera, GPS, dan mode offline di HP fisik, data Sheet asli, Staging, dan Wallet nyata belum diuji.

## Rencana uji Owner setelah layar tersedia

1. Di HP sebagai Crew, buka **Absen → Freelance**. Daftarkan subjek fiktif, lalu coba mengulang nomor yang sama dengan format berbeda. Periksa pesan **Nomor sudah terdaftar** pada isian terkait.
2. Kembali ke daftar. Cari subjek, rekam selfie masuk dan pulang, lalu periksa hasil dan status **Menunggu HRD**.
3. Di laptop sebagai HRD, saring shift menurut Outlet dan status. Uji persetujuan sebelum bukti lengkap, lalu gunakan fixture yang lengkap. Periksa status **Menunggu pembayaran** dan nominal di sumber P57.
