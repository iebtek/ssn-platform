# P7a · Audit kelengkapan fase 1 terhadap PRD (tugas pengisi agent idle)

> Brief PM, 28 Nov 2026, atas arahan owner: agent yang idle diberi tugas lain bila tidak bertabrakan dan hemat jatah. Untuk **C#2**. Cabang `codex/p7a` dari `main`, worktree `.worktrees/p4`, Supabase `ssn-ck-jalur-2`. Hanya laporan, **tanpa mengubah kode**.

## Tujuan
Sebelum tim CK menguji (langkah 17), pastikan setiap butir kriteria selesai fase 1 di PRD benar-benar ada dan berjalan di aplikasi. Celah ditemukan sekarang lebih murah daripada ditemukan tim saat uji.

## Lingkup
1. Sumber:
   - `docs/modul/produksi-ck/PRD.md` bagian **7 "Fase 1 — Stok dan Pembelian"** (baris ±1090–1131), bagian 6.3–6.4, dan keputusan owner di bagian 9 yang menyangkut fase 1 (nomor 140 ke atas);
   - skenario uji di bagian 8 yang relevan dengan fase 1.

   Catatan: menurut "Cara membaca dokumen ini", keputusan tampilan lama di PRD tidak berlaku, karena aturan tampilan sekarang U1–U28.
2. Untuk tiap butir, isi tabel di `docs/modul/produksi-ck/AUDIT-FASE1.md`:
   - kolom: butir PRD (kutip singkat + nomor baris), status (**Ada dan berjalan / Sebagian / Belum ada / Sengaja ditunda**), bukti (berkas kode, nama tes, atau langkah coba di jalur 2), catatan;
   - "Sengaja ditunda" hanya bila ada keputusan owner yang tertulis (mis. email stok menipis ditunda, keputusan 153).
3. Untuk butir yang tidak tercakup tes, coba langsung di aplikasi lokal jalur 2 dengan data fiktif, lalu catat hasilnya.
4. Ringkasan di atas berkas: jumlah butir per status, lalu daftar **celah yang perlu dikerjakan sebelum uji tim**, diurutkan dari risiko terbesar. Untuk tiap celah, usulkan perbaikan satu baris dan perkiraan besarnya (kecil/sedang/besar).

## Wilayah berkas
Boleh: `docs/modul/produksi-ck/AUDIT-FASE1.md` saja. Dilarang mengubah kode, tes, migrasi, atau berkas bersama.

## Kriteria selesai
1. Semua butir bagian 7 fase 1 tercantum dengan status dan bukti.
2. Matikan Supabase jalur 2, push cabang, laporan singkat (jumlah per status + 3 celah teratas), berhenti.
