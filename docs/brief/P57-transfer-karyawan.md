# P57 · Transfer karyawan (cabang `codex/p57`)

**Tujuan:** Finance membayar gaji TF 1/TF 2, freelance, Seblak Berkah, dan kompensasi dari satu menu, dengan bukti dan catatan Wallet per orang, sehingga uang keluar di aplikasi selalu sama dengan buku Wallet dan Rekap gaji tahu siapa yang sudah dibayar.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, brief dan `docs/modul/finance/DEV-P44.md` (pengaturan akun/kategori transfer karyawan, biaya admin, antrean Wallet, Coba lagi, Tandai manual, Batalkan: **pakai, jangan dibuat ulang**). Mockup: layar di butir. Keputusan 29–31, 35–37, 56, 57, 63, 66, 74, 84–86, 90–97, 102, 104–106, 113.

## Keputusan Owner 13 Des 2026 (menang atas butir di bawah bila berbeda)

- **Freelance:** satu tagihan dan satu catatan Wallet **per shift**, akun = Outlet tempat bekerja. Aturan "satu baris/catatan per orang" tetap untuk jenis lain.
- **Kompensasi:** Finance **dan Owner** boleh unggah dan ganti bukti, sama seperti tab lain (server disesuaikan). Riwayat dan alur pembatalan P44 tetap.

## Butir (satu commit per butir)
1. **Data dan aturan.** Satu baris tagihan per orang per jenis (TF 1, TF 2, Freelance, Seblak Berkah per voucher, Kompensasi) diambil dari hasil P54 (TF 1/TF 2 per periode), P51 (freelance berstatus Menunggu pembayaran), P56 (voucher berstatus Layak), dan Kompensasi Disetujui (P37/P44). Nominal dibaca dari sumbernya, tidak diketik ulang. Akun Wallet (29): gaji dan Seblak Berkah = Outlet orangnya (01–05, CK, HO); freelance = Outlet tempat bekerja hari itu; Kompensasi = Outlet terkait. Kategori (31) dari tab Kategori transfer karyawan P44. Aturan di `packages/domain` + tes; RPC + RLS: Unggah/Ganti bukti = Finance dan Owner; Coba lagi dan Tandai manual = Finance dan Owner (84); Batalkan = Owner dan Manager, alasan wajib (104). Rekening kosong = baris tanpa aksi.
2. **Halaman Finance › Transfer karyawan** (`transfer`, `transfer-tf1`, `transfer-fl`, `transfer-berkah`, `transfer-komp`, `transfer-saring`, `transfer-kolom`): tab garis bawah Gaji TF 1 · Gaji TF 2 · Freelance · Seblak Berkah · Kompensasi (102); satu bilah filter di atas tab (Cari nama, Outlet, Status bayar, Status Wallet; Voucher hanya di tab Seblak Berkah), angka tab = baris perlu ditindak dan ikut filter (106). Kolom: Nama (jabatan · Outlet di bawah), Status bayar, Status Wallet, Nominal, Rekening (bank · nomor + salin, nomor disamarkan sesuai aturan M1), Biaya admin, Tgl TF, Aksi; Akun Wallet tersembunyi bawaan lewat menu Kolom (57). Total biaya admin baris yang tampil di bawah tabel (94). Tombol Pengaturan Wallet ke halaman P44.
3. **Unggah bukti / Ganti bukti** (`transfer-unggah`, `transfer-ganti`): dialog sama (56): berkas (foto/PDF, bucket privat), Tanggal TF bawaan hari ini, Biaya admin bawaan Rp0. Simpan = Sudah dibayar + satu catatan Wallet per orang (30) lewat `wallet-kirim`, biaya admin transaksi terpisah akun dan kategori sama, catatan `Biaya admin · <nomor>` (66, 90, 92). Ganti bukti boleh mengubah biaya admin dan catatan Wallet-nya ikut diperbarui; nominal tidak berubah (93). Unggah bukti dan Ganti bukti boleh dilakukan **Finance dan Owner** (Owner 11 Des, 122 B); Coba lagi untuk Finance dan Owner (84); Batalkan hanya Owner/Manager (104).
4. **Menu ⋯ dan pemulihan** (`transfer-menu`, `transfer-batal`): semua baris memakai ⋯ (105), hanya aksi yang berlaku: Unggah bukti, Lihat bukti, Ganti bukti, Coba lagi catat Wallet, Tandai sudah dicatat manual, Coba lagi hapus di Wallet, Tandai sudah dihapus di Wallet, Batalkan transfer. Status Wallet dan alur hapus memakai mesin P44 (Menunggu Wallet s.d. 24 jam, Gagal, Menghapus di Wallet…, Gagal hapus, Hapus manual di Wallet untuk Tercatat · manual) (86, 104). Batal = kembali Belum dibayar, bisa dibayar lagi, tanpa catatan ganda.
5. **Kompensasi pindah ke tab** (keterangan `komp`: "di M5 halaman ini pindah ke tab Kompensasi Transfer karyawan"): menu Finance › Kompensasi diarahkan ke tab Kompensasi; perilaku P44 (dialog, status, Batalkan) tetap sama, hanya tempatnya. Data dan riwayat Kompensasi lama tidak berubah.
6. **Sambungan balik**: Rekap gaji P54 (kolom Status 115), status freelance P51 dan voucher P56 membaca status bayar dari sini (satu sumber). Tutup periode tetap boleh dengan baris belum dibayar (63, milik P54).

Kirim ke WA dan terbitnya payslip **bukan** di sini (P58); sisakan tempat butir menu itu di tab Gaji TF 2.

## Bergantung
P44 digabung (pengaturan Wallet, biaya admin, Batalkan), P51, P54, P56. Uji hanya Wallet tiruan; mode tes Staging (`fin.wallet_tes_staging`) tetap membatasi akun.

## Wilayah berkas
`apps/web/app/head-office/transfer-karyawan/**`, `head-office/kompensasi/page.tsx` (pengalihan), menu Finance, `_finance/` hanya bila memakai ulang komponen P44 tanpa mengubah perilakunya, `supabase/functions/wallet-kirim/**` (jenis kiriman baru), `packages/domain` (berkas baru transfer), migrasi rentang P57, tipe database, tes, hub bila ada pola baru.

## Selesai bila
- Lima tab tampil sesuai mockup di 360 dan 1280 px; aturan Wajib 1–2 lulus, termasuk `tests/keseragaman-daftar.spec.ts`.
- Tes server per peran: Crew/HRD tidak bisa membayar; Manager hanya Batalkan; Finance tidak bisa Batalkan.
- Tes Wallet tiruan: satu catatan per orang + biaya admin terpisah; respons putus, klik ganda, batal saat antrean berjalan, bayar ulang setelah batal = tidak ada catatan ganda.
- Tes pembayaran supplier dan Kompensasi P44 tetap lulus.
- `docs/modul/hrd/DEV-P57.md`, `QA-P57.md`.

## Cara uji Owner
Staging, akun Finance: buka tab Gaji TF 1, unggah bukti satu orang dengan biaya admin Rp2.500 → status Sudah dibayar dan dua catatan muncul di Wallet tes. Ganti bukti, ubah biaya admin → catatan biaya admin ikut berubah. Masuk sebagai Owner, Batalkan dengan alasan → kembali Belum dibayar dan kedua catatan hilang di Wallet tes. Ulangi di HP: tabel digeser ke samping, menu ⋯ terbuka.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar. Keputusan Owner 13 Des 2026 di atas juga berlaku jika berbeda dengan gambar.

### Tab Gaji TF 2 — Transfer karyawan

[![Mockup Tab Gaji TF 2 — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer.png)](../modul/hrd/referensi-mockup/p57/transfer.png)

### Tab Gaji TF 1 — Transfer karyawan

[![Mockup Tab Gaji TF 1 — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-tf1.png)](../modul/hrd/referensi-mockup/p57/transfer-tf1.png)

### Tab Freelance — Transfer karyawan

[![Mockup Tab Freelance — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-fl.png)](../modul/hrd/referensi-mockup/p57/transfer-fl.png)

Teks lama di mockup menyebut satu catatan Wallet per orang. Khusus Freelance, keputusan Owner menetapkan satu tagihan dan satu catatan Wallet per shift, memakai akun Outlet tempat bekerja.

### Tab Seblak Berkah — Transfer karyawan

[![Mockup Tab Seblak Berkah — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-berkah.png)](../modul/hrd/referensi-mockup/p57/transfer-berkah.png)

### Tab Kompensasi — Transfer karyawan

[![Mockup Tab Kompensasi — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-komp.png)](../modul/hrd/referensi-mockup/p57/transfer-komp.png)

Hak unggah dan ganti bukti di tab ini mengikuti keputusan Owner. Finance dan Owner sama-sama boleh melakukannya.

### Filter Outlet aktif — Transfer karyawan

[![Mockup Filter Outlet aktif — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-saring.png)](../modul/hrd/referensi-mockup/p57/transfer-saring.png)

### Menu Kolom terbuka — Transfer karyawan

[![Mockup Menu Kolom terbuka — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-kolom.png)](../modul/hrd/referensi-mockup/p57/transfer-kolom.png)

### Dialog Unggah bukti — Transfer karyawan

[![Mockup Dialog Unggah bukti — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-unggah.png)](../modul/hrd/referensi-mockup/p57/transfer-unggah.png)

### Dialog Ganti bukti — Transfer karyawan

[![Mockup Dialog Ganti bukti — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-ganti.png)](../modul/hrd/referensi-mockup/p57/transfer-ganti.png)

Contoh Ganti bukti tidak memperlihatkan kolom Tanggal TF. Brief menetapkan kedua aksi memakai dialog yang sama dengan kolom Tanggal TF.

### Menu aksi terbuka — Transfer karyawan

[![Mockup Menu aksi terbuka — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-menu.png)](../modul/hrd/referensi-mockup/p57/transfer-menu.png)

Kirim ke WA terlihat sebagai acuan tempat di menu. Implementasinya masuk P58.

### Dialog Batalkan transfer — Transfer karyawan

[![Mockup Dialog Batalkan transfer — Transfer karyawan](../modul/hrd/referensi-mockup/p57/transfer-batal.png)](../modul/hrd/referensi-mockup/p57/transfer-batal.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
