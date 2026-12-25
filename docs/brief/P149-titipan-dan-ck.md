# P149 · Titipan dan tugas CK di Pengantaran barang (cabang `codex/p149`)

**Tujuan:** semua barang yang dibawa Logistik tercatat di satu tempat, termasuk yang bukan PO Supplier atau Mutasi. **LOCK P149** (Owner 25 Des 2026), sampai Staging. Production tidak disentuh.

## Aturan (lengkap, jangan ditafsirkan lain)
Sumber: `docs/modul/hrd/PRD-LOGISTIK-TITIPAN-PENJUALAN.md` (ACC 240 A, mockup 245 A).
- **Titipan:** tombol **Tambah titipan** di Head Office → Logistik → Pengantaran barang. Pembuat: Owner, Manager, Purchasing saja (server menolak peran lain). Isian: satu/beberapa baris barang (nama dan jumlah, ketik bebas), satu foto opsional, Ambil di, Antar ke (outlet, Central Kitchen, Head Office, atau alamat lain), Ambil kapan, catatan opsional. Tanpa persetujuan. Pembuat bisa membatalkan selama belum diambil. Tidak mencatat pembelian, pembayaran, atau stok.
- **Ambil kapan:** otomatis rute terdekat ke tujuan, bisa diganti; tujuan bukan outlet: otomatis hari ini (244 A).
- **Koreksi Dibatalkan pada Titipan:** sama dengan PO (P98). Barang tetap bisa diambil selama titipan belum dibatalkan pembuatnya. Owner boleh membatalkan titipan akun lain.
- **Foto titipan:** satu foto untuk satu pemakaian (tidak bisa dipakai sebagai bukti, dan sebaliknya), disimpan 60 hari sejak titipan dibuat.
- **Batalkan titipan:** lewat popup Void dengan alasan wajib. Tombolnya paling kiri di kaki rincian (U31).
- **Outlet Pembeli (Owner 25 Des, opsi A):** data Pembeli (menu Pembeli CK) punya isian opsional **Outlet**, lewat migrasi baru, dengan hak akses yang sama dengan Pembeli.
- **CK:** sakelar **Diantar Logistik** di Nota Penjualan hanya tampil bila pembelinya punya outlet, bawaan menyala. Simpan **Final** dengan sakelar menyala membuat tugas otomatis: ambil di Central Kitchen, antar ke outlet Pembeli **saat Nota disimpan Final**, barang mengikuti Nota. Sakelar mati: tanpa tugas. Simpan Draf: tanpa tugas. Simpan ulang tidak membuat tugas ganda.
- **Void Nota:** sebelum diambil: tugas batal; sesudah diambil: tugas ditandai Perlu dicek (243 A).
- Jenis tugas: Supplier, Mutasi (belum dibuat), **Titipan**, **CK**. Status, dua bukti, Tidak bisa diambil beserta konfirmasi, popup Catat tiba, dan foto mengikuti P139. Stok dan uang CK tidak berubah oleh tugas Logistik.
- Menu baris tidak memuat Sudah diambil, Tidak bisa diambil, Sudah diserahkan; dicatat dari popup rincian.
- PO tetap tersedia (P98) dan perilaku P139 tidak boleh berubah.

## Skenario wajib (pgTAP dan tes browser)
Lulus: titipan dua baris diambil lalu diserahkan; Nota Final sakelar menyala memunculkan satu tugas CK; filter Jenis dan Ambil di. Gagal yang harus ditolak: peran di luar tiga itu membuat titipan; batal sesudah diambil; sakelar mati memunculkan tugas; Void sesudah diambil membatalkan tugas; dua akun menyimpan tugas sama.

## Bacaan
PRD di atas, `docs/modul/hrd/referensi-titipan/kode-mockup/*.txt` (acuan tampilan, bukan kode jadi), `apps/web/app/head-office/pengantaran-barang/`, migrasi `supabase/migrations/20261225000100_p139_pengantaran_barang.sql` dan `ck_simpan_nota`/Void Nota terbaru. Cari pemakai status tugas sebelum mengubahnya.

## Aturan UI
Tabel bersama, Status di kanan sebelum Aksi, HP tabel geser, satu pesan per aksi, pagination bersama, Hub diperbarui bila komponen bersama berubah. Owner = superadmin. Data contoh sintetis. Migrasi baru bernomor lebih baru dari yang ada di main; jangan ubah migrasi lama.

## Cara uji Owner
1. Buat titipan dua baris, lalu ambil dan serahkan dari akun Logistik.
2. Simpan Nota Penjualan Final (sakelar menyala), tugasnya muncul. Ulangi dengan sakelar mati, tidak muncul.
3. Saring Jenis dan Ambil di, di laptop dan HP.

## Mockup
![Pengantaran](../modul/hrd/referensi-titipan/pengantaran-1280.png)
![Titipan HP](../modul/hrd/referensi-titipan/titipan-360.png)
![Nota](../modul/hrd/referensi-titipan/nota-1280.png)

## Selesai bila
pgTAP, typecheck, lint, tes unit, build, dan tes browser 360 dan 1280 lulus di laptop; DEV-P149 dan QA-P149 di `docs/modul/hrd/`; cabang di-push. Sebut yang belum teruji.
