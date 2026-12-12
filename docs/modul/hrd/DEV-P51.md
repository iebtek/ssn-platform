# DEV P51 · Freelance

## Hasil sementara

- Butir 1 menambah normalisasi nomor WhatsApp dan rekening, aturan aksi berdasarkan status shift, dan simulasi nominal yang mengacu ke Sheet Freelance J/K/R serta parameter Apps Script. Untuk 07.55–16.00 hasil simulasi Rp44.500. Nominal yang dipakai aplikasi menunggu keputusan PM karena contoh mockup Rp44.000.
- Bagian registri butir 2 menambah `hrd.freelance`. Tabel berizin terbatas. Crew aktif memakai `hrd_daftar_freelance(data)` untuk mendaftar. Outlet dan pelaku berasal dari sesi. Respons pendaftaran berisi ID dan nama, atau daftar nama isian duplikat. Kendala unik PostgreSQL juga berlaku pada kiriman bersamaan. Nama lengkap di registri tetap unik mengikuti PRD Attendance lama.
- `hrd_cari_freelance()` memberi Crew aktif daftar nama lintas Outlet. Respons hanya memuat ID, nama, Outlet daftar, dan tanggal daftar. HRD dan Finance tidak memakai RPC Crew ini.
- Tipe dihasilkan dari Supabase lokal. Commit mengambil dua entri yang ditambahkan oleh RPC P51 karena cadangan lokal masih memuat perbedaan skema modul lain.
- Nomor migrasi `20261214005100` mengikuti P49 `20261214004900`. Cabang P53 masih tanpa migrasi baru saat dicek. Nomor P51 dicatat di pantauan PM. Urutan gabung P49 → P51 → P53 bila P53 menambah migrasi dengan nomor sesudah P51. Periksa ulang nomor terhadap Staging sebelum gabung jika urutannya berubah.

## Daftar dan formulir Crew

- Pintasan **Absen → Freelance** memakai tautan di layar depan P46. Rute dikenali oleh penjaga akses Crew dan breadcrumb. Tabel mengikuti pola Absenkan teman untuk nama beku dan pola Supplier untuk pencarian, tinggi kartu, serta pagination.
- Daftar membaca RPC registri dan mencari nama lintas Outlet. Kolom menunjukkan nama, Outlet pendaftaran, dan tanggal daftar. Kolom Status dan Aksi shift menunggu kontrak shift.
- Halaman formulir memakai Stepper P46, isian Data Karyawan, dan bilah aksi P46. Daftar penyedia diambil dari saran Apps Script lama. Pilihan **Lainnya** menerima penyedia lain yang didukung RPC.
- Validasi nomor memakai fungsi domain. RPC tetap menentukan duplikat secara atomik. Formulir menghubungkan pesan ke isian terkait dan memindahkan fokus ke nomor pertama yang duplikat. Setelah pendaftaran berhasil, aplikasi sementara kembali ke daftar, mencari nama yang baru disimpan, dan menampilkan satu konfirmasi. Langkah selfie dan hasil absen menyusul keputusan PM.

## Sisa untuk PM

1. **Nominal.** Sheet Freelance J/K/R dan parameter Apps Script menghasilkan Rp44.500 untuk 07.55–16.00. Mockup v15 `#freelance` menampilkan Rp44.000 pada baris tersebut. A (saran) pakai Rp44.500 dan koreksi mockup. B pakai Rp44.000 dan tetapkan rumus penggantinya.
2. **Selfie.** P51 butir 5 mewajibkan hasil foto OK. P48 membuat Periksa foto di gelombang 3. A (saran) HRD menandai foto masuk dan pulang di P48, kemudian P51 membaca hasilnya. B perluas P51 dengan pemeriksaan foto oleh HRD dan sepakati bentuknya.
3. **Finance.** `flKabarFinance_` pada Apps Script lama memberi kabar saat persetujuan. Keputusan 32 dan alur P57 mengatur daftar transfer. A (saran) cukup daftar siap bayar P57. B kirim satu lonceng per shift yang disetujui ke peran Finance.
4. **Cakupan shift.** PRD Attendance lama US-11 menyebut satu baris per orang per hari. `Absensi.js` dan `Freelance.js` membentuk kuncinya dari tanggal dan nama berawalan Outlet. A (saran) satu shift per orang per tanggal WIB di seluruh Outlet, dengan Outlet kerja milik shift. B satu shift per orang per Outlet per tanggal WIB, dengan keputusan tambahan mengenai batas 12 jam lintas Outlet.

Tabel dan pencatatan shift, status serta aksi masuk/pulang pada `fl1`, alur selfie setelah `fl1b`, hasil absen `fl2`, layar HRD `freelance`, audit keputusan HRD, dan kontrak daftar siap bayar P57 masih tertahan. Rencana uji Owner ada di QA.
