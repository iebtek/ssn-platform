# P9o — Semua isian angka lewat satu komponen (`InputAngka`) + tes penjaga

> Dibuat PM 30 Nov 2026. Owner: "ini kok masih sama, bukannya udah di-fix tadi?", minta evaluasi dan brief yang benar-benar jelas. Untuk **C#1**, cabang `codex/p9o` dari `origin/main` (`.worktrees/p3`, jalur 1). Gambar owner: `docs/modul/produksi-ck/referensi-owner-fase2-minor/10-angka-ribuan-terpotong-acuan.png` dan `11-huruf-masuk-isian-angka-acuan.png`.

## Gejala (gambar owner)
Form ubah Acuan Produksi, versi Draf [Contoh] Bumbu Kencur:
- Takaran Minyak Goreng tampil **"12.00"** ml.
- Hasil standar per batch tampil **"25.00"** g.
- Subtotal Minyak, Bahan masak, Total per batch, Hasil standar, dan Modal per 100 g di kartu Modal resep semuanya **"—"**.

**Gejala kedua (gambar 11):** **huruf bisa diketik** ke isian angka Acuan Produksi, misalnya "4.asdasd000", "asdasd500", "1asdasd2.000", dan "asdasdasd25.000". Isian bersama `InputAngka` dengan `ketat` menolak huruf, jadi teks tidak berubah.

Cara mengulang gejala pertama: buka isian berisi "25.000", lalu hapus satu angka 0 dengan Backspace. Teks menjadi "25.00". Teks ini tidak sah dalam format Indonesia, sehingga nilainya `NaN` dan semua hitungan menjadi "—" **tanpa pesan apa pun**. Isian bersama yang benar justru langsung mengelompokkan ulang teks menjadi "2.500".

## Akar masalah (sudah dicek PM)
1. **P8e3** memperbaiki isian angka di komponen bersama `_bersama/input-angka.tsx` (`InputAngka`) dan `_bersama/format-isian-angka.ts`.
2. `DEV-P8e3.md` bagian "Jalur isian angka di wilayah agen lain" sudah menulis bahwa fungsi `Angka` di `acuan-produksi/form.tsx` **harus dialihkan**. Fungsi itu dipakai di form Acuan Produksi dan `acuan-packing/page.tsx`.
   - Wilayah C#2 (Rencana/Log) sudah dialihkan.
   - Wilayah Acuan **tidak pernah dibuatkan brief oleh PM**. Ini kesalahan PM.
3. `acuan-produksi/form.tsx:78–94`, fungsi `Angka`, masih memakai `<Input inputMode="decimal">` mentah. Isinya `parseNonNegativeNumber` dan teks hanya dirapikan saat `onBlur`, sehingga tidak ada pengelompokan ulang saat mengetik.
4. Tes P8e3 hanya memeriksa layar yang dialihkan. **Tidak ada tes yang menolak isian angka di luar `InputAngka`.**

## Lingkup
1. **Alihkan `Angka` di `acuan-produksi/form.tsx` ke `InputAngka`.**
   - Antarmuka pemanggil tetap: `nilai: number`, `ubah(n: number)`, `satuan`, `ringkas`.
   - Tirukan pembungkus yang sudah ada, `rencana-produksi/tampilan.tsx` `Angka` atau `bahan-baku/angka.tsx`. Sebut di DEV mana yang ditiru.
   - Pemakai yang harus ikut beres:
     - Acuan Produksi `detail.tsx`: Takaran (156), Biaya tambahan (169), Hasil standar (177), Toleransi waste (183), Isi kemasan (198).
     - Acuan Packing `page.tsx`: Jumlah (196) dan isian `Angka` lain di berkas itu.
   - Hasil yang diharapkan:
     - "25.000", hapus satu 0 → **"2.500"**, dan modal ikut dihitung ulang.
     - Ketik "25000" → tampil "25.000" saat mengetik.
     - Desimal koma tetap bisa diketik, misalnya "12,5".
     - **Huruf, spasi, dan tanda minus ditolak.** Ketukan tombol tidak mengubah isi isian, termasuk saat teks ditempel (paste).
     - Posisi kursor mengikuti perilaku P8e3.
2. **Tidak ada lagi "—" diam-diam karena teks tidak sah.** Isian yang kosong atau tidak sah ditandai seperti pola Bahan Baku (`setCustomValidity` / pesan isian), supaya pengguna tahu harus memperbaiki angkanya. Tiru pola yang sudah ada dan sebut sumbernya di DEV.
3. **Tes penjaga statis**, sebuah unit test di `apps/web` (mis. `isian-angka-satu-pintu.test.mjs`):
   - Pindai semua `.tsx` di `apps/web/app/central-kitchen/`.
   - Tes **gagal** bila ada `inputMode="decimal"`, `inputMode="numeric"`, atau `type="number"` di luar `_bersama/input-angka.tsx`.
   - Tes juga gagal bila ada `parseNonNegativeNumber(` yang dipanggil langsung di `onChange` isian.
   - Pengecualian, bila memang perlu (mis. isian tanggal), ditulis eksplisit di daftar dalam tes beserta alasannya.
   - Dengan tes ini, isian angka baru kelak otomatis ditolak CI bila tidak memakai `InputAngka`.
4. **Tes perilaku Playwright** `tests/p9o-isian-angka-acuan.spec.ts`, Chromium 360 dan 1280:
   - Acuan Produksi: ubah Draf Bumbu Kencur. Di Hasil standar dan satu Takaran: hapus satu 0 dari "25.000" → "2.500", lalu Modal per 100 g berupa angka (bukan "—"). Ketik "25000" → "25.000". Ketik "abc" dan "-" di tengah angka → isi tidak berubah. Tempel "12a" → isi tidak berubah.
   - Acuan Packing: satu isian Jumlah dengan langkah yang sama.
5. **Sapu sisa**: cari isian angka lain yang belum lewat `InputAngka`, di seluruh `apps/web/app/central-kitchen` termasuk dialog dan prototipe fase 2. Alihkan semuanya. Catat daftarnya di DEV (berkas:baris, sebelum → sesudah). Tes penjaga di butir 3 harus lolos tanpa pengecualian untuk isian angka.

## Di luar lingkup
- Jangan ubah `format-isian-angka.ts` atau `input-angka.tsx`, kecuali ada bug di sana. Bila ada, tulis dulu di DEV dan beri tahu PM di laporan.
- Jangan ubah tata letak form. Lebar isian `ringkas` (`max-w-28`) dan satuan di kanan tetap seperti sekarang.

## Wilayah berkas
`apps/web/app/central-kitchen/acuan-produksi/form.tsx`, pemakai `Angka` di `acuan-produksi/detail.tsx` dan `acuan-packing/page.tsx` (hanya bila antarmuka perlu disesuaikan), isian angka lain yang ditemukan di butir 5, tes penjaga baru, `tests/p9o-isian-angka-acuan.spec.ts`, `docs/modul/produksi-ck/DEV-P9o.md`, `QA-P9o.md`, `qa-screenshot/p9o/`.

## Kriteria selesai
- Kedua gejala di gambar owner (angka terpotong dan huruf masuk) tidak bisa diulang di Acuan Produksi maupun Acuan Packing.
- Tes penjaga lolos, dan terbukti **gagal** bila `Angka` lama dikembalikan (sebut di QA bahwa ini sudah dicoba).
- Typecheck, lint, unit, build, tes P9o, dan regresi `p8e3-isian-beranda.spec.ts` serta spec Acuan yang ada lolos di 360/1280.
- Tangkapan 360 + 1280 form Acuan Produksi setelah menghapus satu 0, dengan kartu Modal resep terisi angka, disimpan di `qa-screenshot/p9o/`.
- Commit, push, lapor singkat (daftar isian yang dialihkan), berhenti.
