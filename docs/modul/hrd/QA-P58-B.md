# QA P58-B · Slip gaji sesuai mockup

Supabase lokal jalur 3, Chromium headless 360 dan 1280, data sintetis.

| Kriteria | Hasil | Bukti |
|---|---|---|
| Kop, pita periode, identitas 3/2 kolom, keterangan hitungan | Lolos | `tests/p58-b-slip.spec.ts` |
| PDF memuat logo, judul bagian, dan angka yang sama | Lolos | idem, `banding-payslip-pdf-*` |
| Draf CK, baris nol tersembunyi, tarif tidak ditampilkan bila tidak habis dibagi | Lolos | idem |
| Tabel Payslip saya tidak tergencet pada tinggi 720 px | Lolos (sebelum diperbaiki: tinggi 0) | idem |
| Terbit, revisi, akses, dialog WA, rekap P54, tabel kosong P99 | Lolos | `p58-layar`, `p54-periode-gaji`, `p99-tabel-kosong`, `p58-transfer` |
| Jam kerja, rincian denda ×2, Dibatalkan banding, di layar dan PDF | Lolos | `p58-b-slip`, `p54-cases.mjs` |
| Slip lama tanpa data tambahan tidak menampilkan keterangan rekaan | Lolos | `p58-b-slip`, `p58-layar` |
| Pagination Payslip saya 26 baris, semua peran (gagal di CI) | Lolos, 24/24 di 360, 1280, WebKit 360 | `p88-pagination` |
| Keseragaman daftar CK (Storage menyala) | Lolos | `keseragaman-daftar` |
| Kesesuaian penuh dengan mockup | **Belum** | Catatan bonus/potongan dan selisih stok, lihat DEV |

Hasil: `typecheck`, `lint`, `test`, `build` lolos. E2E Chromium 360 dan 1280: 59 lolos, 1 dilewati (hanya satu proyek). WebKit 360: 28 lolos, 1 dilewati. Edge `periode-gaji` lokal ikut teruji.

Gambar berdampingan (mockup kiri, aplikasi kanan): `qa-screenshot/p58-b/`.

Tidak diuji: seluruh suite (menunggu CI), iPhone asli, data dan login Staging, membuka PDF di aplikasi pembaca HP.
