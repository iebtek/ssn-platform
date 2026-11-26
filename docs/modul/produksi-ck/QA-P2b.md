# P2b · Bukti QA

| Kriteria | Hasil dan bukti |
|---|---|
| Instalasi dan pemeriksaan monorepo | Instalasi dengan lockfile tetap, typecheck, lint, test, build lokal lulus. Vitest 87 lulus, dua skenario fase 2 dilewati. Build diulang dengan cache kompilasi baru setelah sandbox menolak port Turbopack. |
| Database dari kosong | Supabase lokal khusus P2b menerapkan migrasi P1 dan CK. CI membangun database sendiri pada setiap push. |
| Kesetaraan contoh | scripts/ck/uji-fixture.mjs memakai 82 contoh. 44 stok, sembilan PO dan 27 aturan lulus. Dua skenario fase 2 tetap dilewati. Baris buku stok dibandingkan juga dengan hasil P2a. |
| Aturan 93, 134, 148 | Tes RPC mengubah satuan segera setelah membuat bahan dan mendapatkan SATUAN_DASAR_TERKUNCI. Opname pertama 100 g, Terbuang 30 g, Void opname menghasilkan STOK_MINUS. Dua baris buku tetap ada dan saldo 70 g. Contoh Faktur sebelum opname pertama memastikan pencatatan Selisih Hitung. |
| Akses | supabase/tests/undangan.test.sql memakai identitas sementara P1. Owner, Manager dan Inventory membaca harga. HRD, Logistik, akun tanpa undangan dan sesi setelah pencabutan diuji terhadap setiap view dan RPC bisnis CK. Tabel privat menolak SELECT. |
| Simpan bersamaan | scripts/ck/uji-bersamaan.mjs menjalankan dua koneksi untuk Faktur tanggal berbeda pada barang sama, sehingga tidak berbagi kunci penghitung nomor. Sesi kedua dimulai selama sesi pertama menahan kunci. Keduanya selesai, saldo 70 menjadi 75. |
| Hanya tambah | UPDATE dan DELETE langsung gagal dengan KARTU_HANYA_TAMBAH, termasuk sebagai pemilik tabel. Void Faktur lewat RPC berhasil dengan trigger aktif dan status PO kembali Menunggu. |
| Batas bukti | Pengujian memakai data lokal. Belum ada uji beban dengan riwayat operasional panjang, uji HP asli, atau penerapan Staging maupun Prod. |

Catatan ini khusus P2b. Status CI untuk commit yang dikirim dapat dilihat pada tab Actions cabang codex/p2b.
