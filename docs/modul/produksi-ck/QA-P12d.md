# QA P12d — Import Excel dan peran pembuat

| Kriteria | Bukti |
|---|---|
| Istilah Import dan tombol unduh di Bahan Baku dan Acuan Produksi | `tests/p12d-import-template.spec.ts` membuka kedua dialog, mengunduh, dan memeriksa nama serta tab berkas. |
| Data awal .xlsx dan Supplier dalam workbook yang sama | Unit membaca contoh dari template tanpa catatan. Playwright mengisi nama fiktif, memeriksa jumlah 1 bahan, 1 produk, 1 supplier, lalu menyimpan. Regresi P3 memakai XLSX dan CSV terpisah. |
| Resep .xlsx sesuai HPP Database | Unit membaca hasil standar dan takaran tanpa galat. Playwright mengisi ulang berkas, menyimpan, dan melihat resep berstatus Draf di daftar. Contoh tanpa kemasan masih ditandai perlu ditinjau sesuai aturan yang sudah berlaku. |
| Peran pembuat PO dan Faktur tetap tersimpan | SQL terkait lulus (45 cek). PO menyimpan Inventory, Faktur menyimpan Manager, peran tetap setelah edit oleh akun lain dan perubahan undangan, data lama kosong, dan Logistik tidak bisa membaca. Tes P4 memeriksa cetak PO menampilkan peran Manager yang tersimpan, serta ukuran A4 pada Chromium 1280. |

Cetak Faktur menunggu template bersama P12b digabung. Pengujian dilakukan dengan data fiktif di Supabase lokal jalur 2.

Tangkapan dialog Import dan cetak PO di `qa-screenshot/p12d/` (360 dan 1280). Pada tangkapan cetak dengan viewport 360, emulasi media cetak memperlihatkan bagian kiri halaman A4. Berkas PDF A4 diuji terpisah di Chromium 1280.

Cakupan browser lokal meliputi round-trip P12d, impor lama P3 dan P11c, akses Owner, serta alur lengkap P4 termasuk cetak dan tautan langsung kedua dokumen. Suite penuh, WebKit, HP asli, dan Staging tidak diverifikasi di sini.
