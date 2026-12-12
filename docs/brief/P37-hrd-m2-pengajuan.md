# P37 · M2 Pengajuan (C#2, cabang `codex/p37`)

**Tujuan:** perizinan, banding, dan kompensasi diajukan karyawan dengan akunnya sendiri, aturannya ditegakkan server, dan hasilnya siap dibaca absensi (M4) serta gaji (M5).

Baca: `docs/brief/P35-P38-aturan-bersama.md`, `docs/modul/hrd/PRD-M2.md` (versi 10 Des). Perilaku lama: `SN-Sistem/docs/modul/pengajuan/PRD.md` (baca saja).

## Butir (satu commit per butir)
1. **Aturan di `packages/domain`** + tes: Perizinan (Alasan Sakit / Izin pribadi, penanda, kuota sakit per bulan), Banding, Kompensasi.
2. **Database** + RLS + RPC; foto bukti privat; pengaturan dengan nilai awal. Perhatikan: `hrd.pengajuan_data` dan `hrd.pengajuan_foto_riwayat` sudah dipakai Data Karyawan, jangan dipakai ulang atau ditabrak namanya.
3. **Crew** (`menuPeng`, `ajuansaya`, `izin`, `banding`, `komp`).
4. **Verifikasi pengajuan** (`verif`, `verifJenis`, `tolak`): satu daftar tiga jenis, kolom Jenis dua baris, filter Jenis + Rincian, catatan wajib saat Tolak, detail memuat bukti foto.
5. **Finance › Kompensasi** (`komptf`): Tandai Sudah TF dengan bukti transfer wajib.
6. **Wallet per outlet**: di Pengaturan Wallet tambah bagian "Wallet outlet untuk Kompensasi HRD" (mockup `docs/modul/finance/referensi-mockup/mockup-pengaturan-wallet-v3.html`, dua kolom per baris): satu akun per outlet (01–05). Kategori Wallet **tidak dipilih di layar**: selalu **Beban Karyawan** (kategori induk, bukan subkategorinya; Owner 10 Des, acuan `docs/modul/finance/referensi-kompensasi/kategori-beban-karyawan.png`; cari kategorinya menurut nama di daftar kategori Wallet, bila tidak ketemu catatan gagal dengan pesan jelas, jangan pakai kategori lain). Saat Sudah TF, catat sebagai pengeluaran di akun outlet penerima memakai pola `supabase/functions/wallet-kirim` (status tercatat/belum/gagal, coba ulang tanpa catatan ganda). Akun outlet tidak muncul di dialog Bayar supplier. **Tanpa cek saldo, tanpa peringatan.** Uji hanya dengan Wallet tiruan; pembayaran supplier yang ada tidak boleh berubah perilakunya.
7. **Pemberitahuan** lonceng: pengajuan baru → Owner/Manager/HRD; disetujui, ditolak, ditransfer → pengaju.

## Bergantung M4 (jangan dibuat-buat)
Panel "Absen tanggal ini" di Banding dan "Cek jadwal" di Kompensasi tidak ditampilkan. Kolom Cek sistem di Verifikasi menampilkan "Menunggu data absen". Tanggal banding diisi manual. "Kembali" pada Banding menuju Pengajuan saya.

## Wilayah berkas
`apps/web/app/outlet/{pengajuan-saya,perizinan,banding,kompensasi}/**`, `head-office/{verifikasi-pengajuan,kompensasi}/**`, `_finance/pengaturan-wallet.tsx`, `supabase/functions/wallet-kirim/**`, `packages/domain` (berkas baru pengajuan), `supabase/migrations/` (rentang P37), tipe database, tes, hub bila ada pola baru.

## Selesai bila
- Kriteria `PRD-M2.md` bagian 9 lulus di tes server.
- Satu kompensasi tidak bisa tercatat dua kali di Wallet; tes pembayaran supplier tetap lulus.
- `docs/modul/hrd/DEV-P37.md`, `QA-P37.md`.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Pengajuan saya — Team Outlet

[![Mockup Pengajuan saya — Team Outlet](../modul/hrd/referensi-mockup/p37/ajuansaya.png)](../modul/hrd/referensi-mockup/p37/ajuansaya.png)

### Verifikasi pengajuan — HRD

[![Mockup Verifikasi pengajuan — HRD](../modul/hrd/referensi-mockup/p37/verif.png)](../modul/hrd/referensi-mockup/p37/verif.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v3-m0-m3.html) — GitHub menampilkan kode sumbernya.
