# P115 · Regresi Log Produksi dengan dua patokan opname final

**Tujuan:** menambah bukti regresi pgTAP untuk celah G2 yang ditemukan P113: satu Log Produksi harus menghitung Telat Input secara terpisah ketika bahan dan hasil memiliki patokan opname final pada tanggal berbeda. Tugas ini memperkuat bukti perilaku yang sudah menjadi kontrak; tidak menambah perilaku aplikasi.

## Yang dibuat

1. Tambahkan satu blok regresi terisolasi di sekitar skenario Telat Input pada `supabase/tests/p9l_produksi.test.sql` berdasarkan `origin/main`.
2. Gunakan fixture fiktif dengan ID/SKU/nama unik, satu bahan, satu produk hasil, resep, saldo awal dan identitas uji yang mengikuti pola file tes.
3. Buat dua opname final untuk item yang berbeda pada tanggal berbeda (`D1 != D2`), keduanya sebelum Log disimpan. Tanggal Log harus sama dengan atau sebelum patokan masing-masing item.
4. Simpan satu Log Produksi yang memakai bahan dan menghasilkan produk. Agent wajib menghitung ulang angka dari resep dan RPC aktual; angka contoh tidak boleh dipaksakan bila tidak cocok.
5. Tambahkan assertion terpisah untuk:
   - kartu `Telat Input` bahan dengan `dokumen_id` Log yang sama, nilai dan tanda yang tepat, serta tanggal `D1`;
   - kartu `Telat Input` hasil dengan `dokumen_id` Log yang sama, nilai dan tanda yang tepat, serta tanggal `D2`;
   - saldo fisik bahan dan hasil tetap sama dengan angka opname masing-masing setelah Log disimpan;
   - setelah `ck_void_log`, Telat Input bahan dan hasil kembali nol, saldo keduanya tetap sesuai patokan fisik, dan status Log sesuai kontrak.
6. Pertahankan satu transaksi tes dengan `finish()` dan `rollback`; jangan membuat `commit`, transaksi baru di luar isolasi, cleanup eksternal atau data yang bertahan.

## Tidak termasuk

- Perubahan `apps/`, RPC, fungsi database, migrasi, skema, seed, konfigurasi Supabase atau kode aplikasi.
- Perubahan UI, PRD, aturan bisnis, hak akses aplikasi, akun/kunci, konfigurasi keamanan, biaya, Production, Staging atau data asli.
- Perluasan ke Faktur, Stok Terbuang, Penjualan CK, Void Opname, multi-batch, packing, QC atau perubahan tanggal Log.
- Assertion longgar seperti hanya `is not null`, hanya jumlah baris gabungan, atau hanya memeriksa salah satu item.
- Perubahan file lain, kecuali penyesuaian mekanis yang benar-benar diperlukan agar test runner resmi memilih tes ini; bila ada, jelaskan di DEV/QA.

## Keputusan Owner yang dipakai

- Kandidat ini berasal dari audit P113 dan merupakan regresi pelindung G2 yang jelas diperlukan sebelum G3.
- Pekerjaan teknis pendukung Night Plan boleh berjalan tanpa Lock per kandidat, selama tetap pada tes, DEV/QA, administrasi cabang/CI, review dan gerbang gabung.
- Fixture harus fiktif, database tes terisolasi dan transaksi di-rollback.
- Satu Log harus menguji bahan dan hasil dengan patokan opname final berbeda.
- Owner adalah superadmin aplikasi, tetapi tugas ini tidak mengubah hak akses dan tidak memerlukan aksi Owner di Production.

## Dependensi

- Basis kerja dan semua klaim harus diverifikasi dari `origin/main`, bukan checkout akar yang tertinggal. Saat brief disusun, `origin/main` adalah `1c45c8f1c51eeb1990edf126d6477a9f3ce430eb`.
- `supabase/tests/p9l_produksi.test.sql` pada `origin/main` sudah memiliki helper fixture produksi, skenario Telat Input bahan, assertion saldo opname, `ck_void_log`, `finish()` dan `rollback`.
- Kontrak bisnis ada di `docs/modul/produksi-ck/PRD.md` bagian 6.4: Log Produksi telat memakai bahan `+jumlah terpakai`, hasil `-jumlah hasil`, patokan fisik tetap menjadi saldo, dan Void dokumen telat mengembalikan Telat Input.
- P113 (`docs/brief/P113-g2-audit-aturan-bisnis.md` dan laporan DEV/QA) adalah dasar pemilihan celah, bukan pengganti kontrak PRD.
- Ikuti `docs/orchestrator/brief.md`, `docs/orchestrator/review.md`, dan `docs/orchestrator/agent.md`.

## Cara uji Owner

1. Periksa diff hanya memuat fixture/assertion regresi pada `supabase/tests/p9l_produksi.test.sql` dan, bila benar-benar diperlukan, perubahan mekanis runner yang dijelaskan.
2. Pastikan semua ID, nama, tanggal, nilai dan pengguna adalah fiktif; tidak ada `commit`, koneksi Staging/Production, data asli, kredensial atau operasi eksternal.
3. Jalankan test target memakai pemanggil pgTAP resmi yang ditemukan agent dari `origin/main`, lalu jalankan jalur CI resmi pada SHA cabang.
4. Pastikan hasil memuat lulus terpisah untuk Telat Input bahan dan hasil, tanda nilainya, tanggal `D1` dan `D2`, saldo fisik keduanya, serta seluruh assertion sesudah Void.
5. Jalankan ulang test target bila runner lokal mendukung untuk memastikan fixture tidak bergantung pada urutan atau data tes sebelumnya.
6. Tidak ada uji manual HP atau uji Production karena tidak ada perubahan layar/perilaku aplikasi. Tinjauan Owner selesai setelah diff, DEV/QA, CI cabang dan bukti gerbang gabung tersedia.

## Kriteria selesai

- Diff hanya menambah regresi pada file tes yang ditentukan.
- Test memakai database terisolasi dan berakhir dengan `finish()` lalu `rollback`.
- Satu Log terbukti berdampak pada bahan dan produk hasil.
- Tanggal opname bahan dan hasil berbeda serta muncul pada kartu item yang benar.
- Nilai dan arah Telat Input bahan dan hasil diverifikasi tepat.
- Saldo kedua item setelah Log tetap sama dengan patokan fisik masing-masing.
- Setelah Void Log, Telat Input kedua item menjadi nol berdasarkan `dokumen_id` Log.
- Setelah Void Log, saldo kedua item tetap sesuai patokan fisik.
- Test target lulus pada jalur resmi lokal dan CI.
- DEV/QA mencantumkan SHA dasar, perintah, jumlah assertion, fixture, batas, hasil dan `git diff --check`.
- Review Orchestrator selesai. Karena perubahan menyentuh database/test SQL, peninjau kedua independen aplikasi/DB wajib dilakukan sebelum siap gabung.
- Tidak ada perubahan aplikasi, migrasi, RPC, UI, aturan bisnis, data asli, akses, Production, akun, biaya atau security settings.

## Bukti wajib

- SHA `origin/main` dan SHA cabang yang diuji.
- Rujukan file:baris untuk fixture Telat Input Log yang sudah ada, `ck_simpan_log_masak`, `ck_void_log`, assertion saldo opname, `finish()`/`rollback`, dan pemanggil test resmi.
- Rujukan PRD 6.4 untuk arah tanda, tanggal patokan dan perilaku Void.
- Ringkasan fixture: `D1`, `D2`, nilai fisik, jumlah bahan, jumlah hasil dan hasil Telat Input per item.
- Output test target atau ringkasan runner dengan jumlah assertion dan status lulus.
- Bukti database terisolasi, tanpa Staging/Production, serta `git diff --check`.
- Status CI pada SHA tepat, hasil review Orchestrator dan peninjau kedua.
- Pernyataan eksplisit bahwa tidak ada aplikasi, migrasi, RPC, UI, data asli, akses, akun, kunci, konfigurasi keamanan atau Production yang diubah.

## Batas risiko

- Fixture dapat tanpa sengaja bergantung pada saldo/tanggal blok sebelumnya. Mitigasi: ID unik, setup lengkap, assertion per item dan rollback.
- Arah tanda dapat tertukar. Mitigasi: cocokkan PRD 6.4 dan assertion bahan/hasil terpisah.
- Tanggal patokan dapat tertukar. Mitigasi: `D1 != D2` dan assertion tanggal per item.
- Void dapat hanya membalik satu sisi. Mitigasi: assertion sebelum/sesudah Void untuk kedua item.
- Angka contoh bisa tidak cocok dengan validasi RPC. Agent wajib menelusuri implementasi aktual dan melaporkan perhitungan fixture tanpa mengubah kontrak.

## Fakta terverifikasi dari origin/main

- `supabase/tests/p9l_produksi.test.sql` memiliki fixture produksi fiktif, helper `pg_temp`, skenario `ck_simpan_log_masak`, assertion Telat Input bahan, assertion saldo opname, `ck_void_log`, serta transaksi `finish()` dan `rollback`.
- Tes yang ada membuktikan sisi bahan dan beberapa skenario Log, tetapi belum memiliki assertion eksplisit untuk satu Log yang menghubungkan bahan dan hasil dengan dua tanggal patokan opname final berbeda.
- PRD produksi CK bagian 6.4 menetapkan Log Produksi telat sebagai bahan `+jumlah terpakai` dan hasil `-jumlah hasil`, dengan saldo fisik sebagai patokan.
- P113 mencatat kandidat ini sebagai regresi pelindung pertama G2 dan melarang penggunaan data nyata/Staging.

## Yang wajib diverifikasi agent sebelum coding

- Angka konkret, jenis item hasil, nama kolom mutasi dan status harus mengikuti implementasi aktual; contoh angka tidak mengikat.
- Lokasi blok dan pemanggil CI resmi harus diambil dari `origin/main`.
- Jika ada perbedaan antara kontrak dokumen dan simbol kode, jangan mengubah kontrak; laporkan perbedaan dalam DEV/QA dan berhenti bila lingkup tidak lagi tes murni.
