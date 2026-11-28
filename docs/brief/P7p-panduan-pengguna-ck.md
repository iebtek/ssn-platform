# P7p · Panduan pengguna tim CK (tugas pengisi agent idle)

> Brief PM, 28 Nov 2026, atas arahan owner: agent idle diberi tugas lain bila tidak bertabrakan dan hemat jatah. Untuk **C#3** setelah P6g digabung. Cabang `codex/p7p` dari `main`, worktree `.worktrees/p5`, Supabase `ssn-ck-jalur-3`. Hanya dokumen dan tangkapan layar, tanpa kode aplikasi.

## Tujuan
Saat live (langkah 19), tim CK butuh panduan singkat yang bisa dibuka di HP. Isinya: cara mengerjakan tugas harian, langkah demi langkah, dalam bahasa sehari-hari. Panduan ini juga dipakai owner saat uji tim (langkah 17).

## Lingkup
1. Berkas `docs/modul/produksi-ck/PANDUAN-PENGGUNA.md`, dikelompokkan per tugas (bukan per layar):
   - masuk dengan Google dan mengenal menu;
   - menambah Bahan Baku beserta satuannya (contoh: sak = 25.000 g);
   - menambah Supplier;
   - membuat Purchase Order (draf → final → cetak);
   - menerima barang dengan Faktur Pembelian dari PO, termasuk penerimaan sebagian;
   - Stok Opname (hitung per satuan, mis. `1 sak + 2 kg + 3 g`);
   - Stok Terbuang (wajib foto);
   - membaca Daftar Stok dan Detail Stok;
   - Void: kapan boleh, akibatnya ke stok dan harga modal;
   - arti status (Draf, Tersimpan, Void, Menipis);
   - pesan galat umum dan cara mengatasinya (stok minus, SKU dobel, foto wajib, koneksi putus → "Coba lagi").
2. Tiap tugas berisi: siapa yang boleh (peran), langkah bernomor 3–8 butir, satu tangkapan HP 360 px terang dari aplikasi lokal dengan **data fiktif berawalan `[Contoh]`**, dan satu baris "Kalau gagal…".
3. Bahasa Indonesia santai dan ringkas untuk pengguna awam. Sebut peran, bukan nama orang. Tanpa email, nomor HP, atau data asli.
4. Aturan bisnis diambil dari aplikasi yang berjalan dan `docs/modul/produksi-ck/PRD.md`. Bila keduanya berbeda, catat di bagian "Catatan untuk PM" di akhir berkas. Jangan menebak.

## Wilayah berkas
- Boleh: `docs/modul/produksi-ck/PANDUAN-PENGGUNA.md`, `docs/modul/produksi-ck/panduan/` (gambar), skrip tangkapan sementara di luar repo atau di `tests/p7p-*.spec.ts`.
- Dilarang: kode aplikasi, tes lain, berkas bersama.

## Kriteria selesai
1. Semua tugas di atas tertulis, dan gambar terbuka benar dari Markdown.
2. Ukuran total gambar ≤ 5 MB (PNG terkompres atau JPEG).
3. Matikan Supabase jalur 3, push cabang, laporan singkat, berhenti.
