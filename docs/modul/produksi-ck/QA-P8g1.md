# QA P8g1 · Filter Status

| Kriteria | Hasil |
| --- | --- |
| Mockup layar 1 | Dibandingkan di Chromium. Panel PO 240 px dengan baris opsi 34 px, lencana tabel, kotak centang di kiri, hitungan di kanan, dan Hapus filter di bawah. Pencarian memakai ikon seperti referensi PNG. |
| Pilihan dan hitungan | PO memakai data contoh mockup dengan jumlah 2, 5, 2, 14, dan 1. Pilihan Draf dan Menunggu memberi tujuh baris hasil, label “2 dipilih”, dan hitungan opsi lain tetap tersedia. Hapus filter memulihkan 24 baris. |
| Fase 1 dan 2 | Hitungan diteruskan di PO, Faktur, Daftar Stok, Opname, Terbuang, Bahan Baku, Supplier, daftar dokumen bersama, Rencana dan Log. Playwright menguji PO dan Log. Status Log tampil dengan ikon dan pilihan Selesai menyaring baris Void. |
| HP dan laptop | Tangkapan terang PO dan Log ada di [folder P8g1](qa-screenshot/p8g1/). Lebar halaman dan posisi panel diperiksa di 360 serta 1280 px. |
| Lingkup tersisa | Hitungan Penjualan perlu diteruskan dari halaman wilayah C#3. Filter Acuan dan Pembeli belum tersedia di basis cabang. Uji dilakukan di browser desktop dan simulasi HP. |

Typecheck, lint, tes unit, dan build lulus. Playwright lulus 6/6 di Chromium 360, Chromium 1280, dan WebKit 360 pada Supabase jalur 1. Uji PO memakai respons katalog contoh agar hitungan dan tangkapan mengikuti mockup.

## Tindak lanjut axe

Nama aksesibel tombol Status memuat teks lencana yang terlihat. Playwright dengan axe memeriksa lencana jumlah pada PO dan lencana status tunggal pada Daftar Stok. Spec P8g1 akhir lulus 9/9 di Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, unit, dan build lulus.

Uji cepat keempat spec mencatat 9/12 lulus, termasuk seluruh P5. Dua skenario P3 berhenti saat menunggu daftar atau aksi Bahan Baku. Skenario P4 pembelian berhenti saat menunggu tombol Ubah setelah Simpan Draf. Ketiganya kembali kehabisan waktu pada uji ulang dan belum mencapai audit axe terkait.
