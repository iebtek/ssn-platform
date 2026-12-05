# QA P15d — Panel Masuk dan kelengkapan Daftar baru

| Kriteria | Bukti |
| --- | --- |
| Panel merek di laptop terang dan gelap | [Banding terang](qa-screenshot/p15d/banding-masuk-1280-terang.png) · [Banding gelap](qa-screenshot/p15d/banding-masuk-1280-gelap.png) |
| Kolom wajib dan jenis rekening | Tes domain `karyawan-pengajuan.test.ts` memeriksa kolom hilang atau berisi spasi pada tiap langkah, Bank dan E-wallet, serta pola perubahan parsial. |
| API menolak pengajuan belum lengkap | `p15a_akses.test.sql` mengirim setiap kolom wajib yang hilang atau kosong. Data lengkap untuk kedua jenis rekening diterima. Fixture P15b tetap menjalankan persetujuan sampai Onboarding dimulai. |
| Form menahan Lanjut/Kirim dan mengarahkan fokus | `p15a-hrd.spec.ts` memeriksa seluruh langkah, masing-masing foto, pengosongan Data diri, dan alur lengkap dengan layanan penyimpanan lokal. |
| Alur Masuk tetap berjalan | Spes P15a dan regresi `akses.spec.ts` menjalankan pemeriksaan melalui callback Google yang disimulasikan. |

Google sungguhan, Staging, dan HP fisik belum diuji.

Suite database lulus 1.405 cek dari 35 berkas. Unit domain mencatat 319 lulus dan dua dilewati. Reset lokal menerapkan semua migrasi, lalu seed tambahan CK bawaan berhenti karena peran Inventory sudah tidak boleh membuat PO. Suite SQL menggunakan fixture masing-masing.

Typecheck, lint, unit, dan build lulus. Playwright memakai satu worker. Putaran dua spes mencatat 36 lulus dan tiga kegagalan pada asersi sapaan yang masih mengharapkan nama lengkap. Setelah asersi merujuk nama panggilan yang diisi pada formulir, ketiga kasus lulus di Chromium 360, Chromium 1280, dan WebKit 360.
