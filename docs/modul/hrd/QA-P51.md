# QA P51 · Freelance

## Kriteria brief

| Kriteria | Hasil dan bukti |
|---|---|
| Duplikat saat kiriman bersamaan | Lulus untuk registri di Supabase lokal jalur 2. Dua transaksi benar-benar tumpang tindih. Transaksi kedua menunggu kunci sebelum transaksi pertama selesai, lalu mendapat penolakan duplikat. Jumlah baris hasil tetap satu. Fixture uji dibersihkan. Shift belum diuji. |
| Crew tidak melihat data bayar | Lulus. Tes SQL mencakup akses langsung ke tabel, respons pencarian lintas Outlet, penetapan Outlet dari sesi, serta penolakan akses akun yang tidak berhak. |
| Durasi dan nominal sama dengan Sheet | Lulus 6 tes domain dengan data fiktif. Ada menit parsial, titik tengah pembulatan, jam pulang kosong, dan batas 12 jam. Nominal untuk penggunaan aplikasi menunggu pilihan PM atas perbedaan dengan mockup. |
| HRD hanya menyiapkan pembayaran setelah syarat lengkap | Belum diuji. Pencatatan shift dan sumber pemeriksaan foto belum tersambung. |
| Shift disetujui muncul sekali di sumber P57 | Belum diuji. Kontrak baca shift siap bayar belum tersedia. |
| Tabel dan formulir registri di HP dan laptop | Lulus 9 tes Playwright P51 di Chromium 360, Chromium 1280, dan WebKit 360. Nama tetap beku saat tabel digeser, pagination muncul pada 26 hasil dan hilang pada satu hasil, HRD ditolak sebelum RPC dipanggil, nomor duplikat ditandai per isian, dan pendaftaran baru menampilkan satu konfirmasi. |

## Bukti layar

- Daftar Crew `fl1`: [360 px](qa-screenshot/p51/fl1-360.png) · [1280 px](qa-screenshot/p51/fl1-1280.png)
- Formulir Crew `fl1b`: [360 px](qa-screenshot/p51/fl1b-360.png) · [1280 px](qa-screenshot/p51/fl1b-1280.png)
- Di Chromium 360 dan 1280, posisi kiri judul, bilah cari, dan tabel, lebar pencarian, serta jarak pagination ke dasar kartu diukur terhadap Supplier. Selisih tiap ukuran maksimal 2 px. Tautan Kembali membuat judul Freelance mulai satu baris lebih bawah.
- `fl2`, layar HRD, dan kolom Status/Aksi shift masih menunggu keputusan PM.

## Pemeriksaan cabang

- SQL P51 13 dari 13 lulus. Migrasi diterapkan sendiri di jalur 2. Cadangan lokal sudah punya tabel P46 dengan nomor riwayat lama sehingga uji migrasi berurutan berhenti di P46. Uji dari database kosong belum terbukti.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build jalur 2 lulus. Lint memberi dua peringatan lama di skrip mockup HRD. Vitest 375 lulus dan 2 dilewati. Cakupan baris domain 92,65%.
- Penjaga tabel `tests/keseragaman-daftar.spec.ts` lulus 2 dari 2 di Chromium pada 360 px dan 1280 px. Skenario penjaga khusus Chromium dilewati di WebKit. Tes P51 memakai RPC lokal dan membersihkan fixture fiktifnya.
- Regresi pintasan dan absen P46 lulus 27 dari 27 di tiga profil Playwright.
- CI 48946511040 gagal di penjaga bilah Chromium 360 dan 1280 karena tes masih berada di daftar Freelance. Penjaga sekarang membuka formulir dan mengukur posisi bilah. Uji ulang lokal lulus 78 dari 78 (72 penjaga bilah dan 6 regresi P51).
- Kamera, GPS, dan mode offline di HP fisik, data Sheet asli, Staging, dan Wallet nyata belum diuji.

## Cara uji Owner

1. Di HP sebagai Crew, buka **Absen → Freelance**. Daftarkan subjek fiktif, lalu coba mengulang nomor yang sama dengan format berbeda. Periksa pesan **Nomor sudah terdaftar** pada isian terkait.
2. Kembali ke daftar dan cari subjek. Daftarkan subjek fiktif lain dengan nomor yang belum dipakai, lalu periksa bahwa hasilnya muncul sekali.
3. Setelah pencatatan shift tersedia, rekam selfie masuk dan pulang, lalu periksa hasil dan status **Menunggu HRD**.
4. Setelah verifikasi tersedia, di laptop sebagai HRD, saring shift menurut Outlet dan status. Uji persetujuan sebelum bukti lengkap, lalu gunakan fixture yang lengkap. Periksa status **Menunggu pembayaran** dan nominal di sumber P57.
