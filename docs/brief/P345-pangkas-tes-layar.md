# P345 · Pangkas tes layar (langkah 15b)

> Brief PM, 28 Nov 2026. Keputusan owner "1 A, 2 A": tes layar disederhanakan karena tampilan juga diuji owner sendiri di Staging, dan tes layar adalah bagian paling lama. Dikerjakan **satu agent** setelah langkah 15 digabung ke `main`, sebelum putaran berikutnya.

## Latar
- `playwright.config.ts` menjalankan tiap tes di 3 proyek: `chromium-360`, `chromium-1280`, `webkit-360`. Tes tema gelap jalan di 1280.
- Total ±190 skenario dari 25 berkas `tests/*.spec.ts`, termasuk tes "bukti per putaran" dan tangkapan `banding-*` terang/gelap tiap layar.
- Di laptop, satu jalur memakai `workers: 1`, dan agent sering mengulang seluruh paket setelah perbaikan kecil. CI di `main` menjalankan semuanya ±12 menit.

## Prinsip
Tes otomatis menjaga yang **tidak mungkin owner cek ulang tiap putaran**. Penilaian tampilan (rapi, warna, tema gelap) diserahkan ke owner di Staging.

| Tetap | Dipangkas |
|---|---|
| Alur: PO → Faktur → stok/harga modal → Void, Opname per satuan, Terbuang (foto wajib, tolak minus), Detail Stok | Tangkapan `banding-*` terang/gelap per layar beserta perbandingannya |
| Akses per peran: HRD/Logistik ditolak, Inventory tanpa Hapus master, harga tersembunyi untuk peran tanpa izin | Tema gelap di tiap tes; ganti dengan **satu** cek singkat per grup menu (Data Utama, Pembelian, Stok): layar terbuka, tidak ada teks tak terbaca/kontras rusak |
| Cek terukur: tombol utama HP ≥ 44 px, halaman tidak geser ke samping, isian 36 px, kolom angka rata kanan (U25), tanpa SKU di tabel item (U26), galat koneksi → "Coba lagi" | Tes "bukti putaran" lama (`bukti-putaran-b`, `kerangka-putaran-c`, `p3-putaran-c`, `p3-peraga`, bagian `gaya`) yang isinya sudah tercakup tes alur/akses/cek terukur |
| Tes `memuat-ck` (tidak "Memuat…" terus) | Duplikat antar berkas: satu perilaku cukup diuji di satu tempat |

## Lingkup
1. Inventaris: tabel di `DEV-P345-pangkas.md` berisi tiap berkas/tes → **tetap / gabung ke X / hapus**, dengan alasan satu baris. Tes yang dihapus harus sudah tercakup tes lain (sebut yang mana).
2. Pangkas sesuai tabel. Hapus PNG `banding-*` dan tangkapan per putaran yang tidak lagi dibuat tes mana pun. **Jangan** menghapus gambar acuan owner di `docs/modul/produksi-ck/referensi-*/`.
3. `playwright.config.ts` (berkas bersama, boleh diubah di brief ini): tema gelap tidak dijalankan di semua proyek. Tambah skrip `pnpm test:e2e:cepat` = hanya `chromium-360`, untuk dipakai agent di laptop.
4. CI (`.github/workflows/ci.yml`) tetap menjalankan ketiga proyek untuk tes yang tersisa. Jangan menurunkan cakupan alur dan akses.
5. Perbarui `AGENTS.md` bagian "Hemat jatah Codex" dan "Kriteria selesai" butir 2 sesuai aturan baru di bawah.

## Aturan baru untuk agent (masuk AGENTS.md)
- Di laptop: `pnpm test:e2e:cepat <berkas tes layar yang berubah>` saja. Paket lengkap 3 proyek cukup dijalankan **CI**.
- Tangkapan layar hanya untuk laporan QA pada layar yang berubah (HP 360 terang, laptop 1280 terang), tidak ada `banding-*` baru kecuali brief memintanya.
- Tes baru: utamakan alur, akses, dan cek terukur. Jangan membuat tes yang hanya memotret layar.

## Kriteria selesai
1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos, seluruh tes SQL lolos.
2. Playwright lengkap 3 proyek lolos sekali di laptop (hanya untuk brief ini), dengan catatan **waktu sebelum dan sesudah** (menit) dan jumlah skenario sebelum dan sesudah di `QA-P345-pangkas.md`.
3. Daftar perilaku yang dulu diuji dan kini hanya dicek owner di Staging, supaya PM memasukkannya ke panduan uji owner.
4. Matikan Supabase jalurmu, push cabang, laporan singkat, berhenti.
