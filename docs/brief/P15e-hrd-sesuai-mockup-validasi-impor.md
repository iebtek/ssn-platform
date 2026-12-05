# P15e: HRD — Hubungkan akunmu dan Daftar baru sesuai mockup, validasi isian, No. KK dihapus, impor lewat backend

> Dibuat PM 5 Des 2026 dari uji owner di Staging (grilling: 1 A–7 A, 8 B, impor lewat backend). Perbaikan atas P15a–P15d; hanya ke Staging. Cabang `codex/p15e` dari `origin/main`.
> Acuan: mockup `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` layar `hubung` (±baris 442) dan `baru` (±baris 443, langkah ±430, CSS langkah ±185–191, login-04 ±204–221). Tangkapan owner: `docs/modul/hrd/referensi-uji-staging-5des/` ([01-hubungkan-akunmu.png](../modul/hrd/referensi-uji-staging-5des/01-hubungkan-akunmu.png), [02-daftar-baru-data-diri.png](../modul/hrd/referensi-uji-staging-5des/02-daftar-baru-data-diri.png)). Buka mockup di browser (Playwright) sebelum mulai dan buat tangkapan banding berdampingan mockup vs aplikasi.

## 1. Hubungkan akunmu = mockup
- Kartu login dua kolom seperti mockup (pola login-04): kiri logo, judul, subjudul, Outlet, **Nama**, Kirim ke HRD, Saya karyawan baru; kanan panel warna utama dengan maskot dan teks "Menunggu HRD — Setelah disetujui, Gmail ini tersimpan di data karyawan dan kamu langsung masuk." Panel kanan disembunyikan di HP. Footer "Masuk dengan akun lain? Keluar" tetap.
- **Nama dipilih dari daftar** (bukan diketik). Daftar berisi **nama saja** dari karyawan aktif di outlet yang dipilih yang **belum terhubung ke Gmail**. RPC baru untuk pendaftar hanya mengembalikan id + nama, tidak ada data lain. Petunjuk: "Pilih namamu sendiri. HRD akan mencocokkan." Bila nama tidak ada: arahkan ke "Saya karyawan baru". Persetujuan HRD tetap seperti sekarang (ganti pencocokan kemiripan nama dengan pilihan langsung).

## 2. Daftar karyawan baru = mockup
- Tetap di halaman kartu login (pendaftar belum punya akses menu). Penunjuk langkah diganti **bulatan bernomor disambung garis** seperti mockup (aktif = warna utama, selesai = ✓, lebar maks 560px), bukan kotak tab. Langkah tidak terlipat.
- Subjudul memakai Gmail tersamar seperti mockup (mis. `bud•••@gmail.com (otomatis)`).
- **Data kerja**: Nama lengkap, Nama panggilan, **No. HP**, Outlet, Jabatan, **Tanggal bergabung** (baru, wajib).
- **Data diri**: NIK, Tempat lahir, Tanggal lahir, Jenis kelamin, Alamat, Provinsi, Kota/Kabupaten, Kode pos, Ukuran seragam. **No. KK dihapus.**
- Langkah Rekening dan Foto tetap (P15d).
- Bilah tombol bawah memakai `BilahAksi` dan menempel di dasar layar (tangkapan 02 owner: tombol terpotong di bawah).

## 3. Validasi isian (owner 3 A, 4 A, 8 B)
Berlaku untuk Daftar baru dan **Ajukan perubahan**, dicek di domain (pesan di bawah isian) **dan** di RPC server:
- NIK tepat 16 angka, belum dipakai karyawan lain.
- No. HP diawali `08`, 10–13 angka (boleh diketik `+628…`/`628…`, disimpan sebagai `08…`).
- Kode pos 5 angka.
- Tempat lahir hanya huruf, spasi, titik, tanda hubung.
- Tanggal lahir tidak di masa depan, umur 17–60 tahun. Tanggal bergabung tidak lebih dari 30 hari ke depan.
- Alamat minimal 10 karakter.
- Ukuran seragam pilihan **S, M, L, XL, XXL**.
- **Provinsi dipilih dari daftar, Kota/Kabupaten dari daftar sesuai provinsi** (data statis 38 provinsi + kab/kota resmi Kemendagri di `packages/domain`, sebut sumbernya di DEV).
- Aturan ini **tidak** diterapkan mundur ke data lama/impor: data lama yang tidak lolos tetap tersimpan dan baru ditolak bila diubah lewat Ajukan perubahan.

## 4. No. KK dihapus total (owner 7 A)
Hapus dari form, Ajukan perubahan, detail, tipe, domain, RPC, dan tes. Migrasi menghapus kolom `kk` (data KK di Staging ikut hilang). Pemetaan impor mengabaikan kolom KK.

## 5. Impor master karyawan lewat backend, tanpa tombol di web (owner)
- **Hapus layar dan tombol Impor** dari Data Karyawan (`impor.tsx`, cabang `pilih.jenis === "impor"` di `page.tsx`) dan cabut izin RPC impor untuk peran web.
- Buat **alat baris perintah** (bukan layar), mis. `pnpm --filter @ssn/domain impor-karyawan <file.xlsx> <keluaran.sql>`:
  - Membaca tab `Master_Karyawan` (judul kolom di baris 4, lihat `docs/modul/hrd/struktur-master-hr.md`) dari .xlsx, memakai pemetaan `packages/domain/src/karyawan-impor.ts`.
  - **Semua kolom ikut kecuali No. KK**, termasuk NIK, rekening, HP, alamat, ukuran seragam apa adanya.
  - Menghasilkan satu berkas SQL untuk dijalankan PM di **Supabase Studio → SQL Editor** (peran postgres), dalam satu transaksi, memakai aturan simpan yang sama dengan impor P15a (outlet, jabatan, email, Tampil di web). Menolak bila data karyawan sudah ada, kecuali flag `--ganti` (khusus Staging).
  - Mencetak ringkasan **tanpa isi data**: jumlah baris, jumlah per outlet, jumlah baris yang tidak lolos tiap aturan bagian 3 (hitungan saja).
  - Berkas masukan dan keluaran **tidak pernah** di-commit (tambahkan pola ke `.gitignore`). Tes memakai .xlsx tiruan dengan data palsu.
- Foto lama: belum diimpor (menunggu keputusan owner terpisah).

## 6. Tombol bawah HRD lain
`_hrd/salinan-spk.tsx` (Lihat salinan SPK / Cetak SPK) memakai `BilahAksi`. Halaman status pendaftar (`masuk/pendaftar/page.tsx`: Segarkan status / Keluar) dan Hubungkan akunmu mengikuti pola kartu login mockup (tombol di dalam kartu), bukan bilah.

## Uji
- Tes domain: tiap aturan validasi (lulus/gagal), pemetaan impor tanpa KK, ringkasan impor tidak memuat isi data.
- SQL: RPC daftar nama pendaftar hanya mengembalikan id + nama karyawan aktif tanpa Gmail di outlet itu; validasi server; kolom `kk` hilang; RPC impor tidak bisa dipanggil peran web.
- Playwright Chromium 360/1280 + WebKit 360 (1 worker): Hubungkan akunmu pilih nama → menunggu HRD; Daftar baru langkah bulatan, Tanggal bergabung wajib, pesan galat NIK/HP/kode pos/umur, provinsi → kota; bilah bawah di dasar layar; tombol Impor tidak ada.
- Tangkapan banding mockup vs aplikasi (Hubungkan akunmu 1280 + 360, Daftar baru tiap langkah 1280 + 360) → `docs/modul/hrd/qa-screenshot/p15e/`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/hrd/DEV-P15e.md` + `QA-P15e.md` (DEV memuat cara PM menjalankan alat impor di Staging dan nanti Prod). Commit, push `codex/p15e`, lapor singkat, berhenti.
