# QA P12d — Import Excel dan peran pembuat

| Kriteria | Bukti |
|---|---|
| Istilah Import dan tombol unduh di Bahan Baku dan Acuan Produksi | `tests/p12d-import-template.spec.ts` membuka kedua dialog, mengunduh, dan memeriksa nama serta tab berkas. |
| Data awal .xlsx dan Supplier dalam workbook yang sama | Unit membaca contoh dari template tanpa catatan. Playwright mengisi nama fiktif, memeriksa jumlah 1 bahan, 1 produk, 1 supplier, lalu menyimpan. Regresi P3 memakai XLSX dan CSV terpisah. |
| Resep .xlsx sesuai HPP Database | Unit membaca hasil standar dan takaran tanpa galat. Playwright mengisi ulang berkas, menyimpan, dan melihat resep berstatus Draf di daftar. Contoh tanpa kemasan masih ditandai perlu ditinjau sesuai aturan yang sudah berlaku. |
| Peran pembuat PO dan Faktur tetap tersimpan | SQL terkait lulus (45 cek). PO menyimpan Inventory, Faktur menyimpan Manager, peran tetap setelah edit oleh akun lain dan perubahan undangan, data lama kosong, dan Logistik tidak bisa membaca. Tes P4 memeriksa cetak PO menampilkan peran Manager yang tersimpan, serta ukuran A4 pada Chromium 1280. |

Cetak Faktur menunggu template bersama P12b digabung. Pengujian dilakukan dengan data fiktif di Supabase lokal jalur 2.

Tangkapan dialog Import dan cetak PO di `qa-screenshot/p12d/` (360 dan 1280). Pada tangkapan cetak dengan viewport 360, emulasi media cetak memperlihatkan bagian kiri halaman A4. Berkas PDF A4 diuji terpisah di Chromium 1280.

Cakupan browser lokal meliputi round-trip P12d, impor lama P3 dan P11c, akses Owner, serta alur lengkap P4 termasuk cetak dan tautan langsung kedua dokumen. Pengujian awal mencakup Chromium saja. HP asli dan Staging belum diverifikasi.

## Perbaikan CI 46829493185

Typecheck, lint, unit, dan build lulus. P9j, P4 Pembelian, dan P12d lulus 18/18 di Chromium 360/1280 dan WebKit 360. Saat GET daftar PO ditahan, pesan simpan dan tombol Ubah sudah tampil. Cetak PO masih menampilkan peran yang tersimpan. Suite e2e penuh tidak dijalankan lokal.

Template lulus 5/5 ulangan tambahan di Chromium 360. Timeout awal CI tidak terulang secara lokal. Log CI hanya menyebut batas waktu total, sehingga tahap yang macet saat itu belum diketahui.
