# QA P58-B · Slip gaji sesuai mockup

Supabase lokal jalur 3, Chromium headless 360 dan 1280, data sintetis.

| Kriteria | Hasil | Bukti |
|---|---|---|
| Kop, pita periode, identitas 3/2 kolom, keterangan hitungan | Lolos | `tests/p58-b-slip.spec.ts` |
| PDF memuat logo, judul bagian, dan angka yang sama | Lolos | idem, `banding-payslip-pdf-*` |
| Draf CK, baris nol tersembunyi, tarif tidak ditampilkan bila tidak habis dibagi | Lolos | idem |
| Tabel Payslip saya tidak tergencet pada tinggi 720 px | Lolos (sebelum diperbaiki: tinggi 0) | idem |
| Terbit, revisi, akses, dialog WA, rekap P54, tabel kosong P99 | Lolos | `p58-layar`, `p54-periode-gaji`, `p99-tabel-kosong`, `p58-transfer` |
| Kesesuaian penuh dengan mockup | **Belum** | Lihat "Belum bisa tampil" di DEV |

Hasil: `typecheck`, `lint`, `test`, `build` lolos. E2E 55 lolos, 3 dilewati (butuh Edge lokal mode contoh atau satu proyek saja).

`keseragaman-daftar`: tes "Daftar sidebar CK" gagal di jalur ini karena unggah berkas uji dijawab 503 (layanan Storage tidak dinyalakan). Menu CK tidak disentuh; ditunggu dari CI.

Gambar berdampingan (mockup kiri, aplikasi kanan): `qa-screenshot/p58-b/`.

Tidak diuji: WebKit (menunggu CI), iPhone asli, data dan login Staging, membuka PDF di aplikasi pembaca HP.
