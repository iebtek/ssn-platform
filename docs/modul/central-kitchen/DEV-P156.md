# DEV P156 · Sisa tampilan CK (BUG-78, BUG-82)

Cabang `codex/p156`. Tanpa migrasi database, tanpa perubahan hak akses, dan tanpa perubahan aturan stok.

## Commit 1 · BUG-78

- `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx` menambahkan prop `kosong?: KosongTabel` dan kelas `@container` pada pembungkus tabel `Tabel`, serta mengganti teks polos `Data kosong.` dengan `IsiTabelKosong`.
- `apps/web/app/central-kitchen/inventori-stok/page.tsx` meneruskan `kosong` dengan kalimat penjelas dan tombol `Hapus pencarian dan filter` saat pencarian atau saringan aktif.
- `apps/web/app/central-kitchen/stok-opname/rincian-opname.tsx` menambahkan prop `resetCari`, kelas `@container` di pembungkus non-cetak, dan mengganti `Data kosong.` dengan `IsiTabelKosong`.
- `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx` meneruskan `resetCari={() => cariDetail("")}` ke `RincianOpname`.
- `tests/p9r-inventori-stok.spec.ts` dan `tests/p5-ui.spec.ts` memperbarui asersi teks kosong lama (`Data kosong.`) ke teks `IsiTabelKosong`.

## Commit 2 · BUG-82 (butir 2–4, 6, dan Batas)

- **Butir 1 (dilewati, dilaporkan ke PM)** `ck.riwayat_status` dan view `public.ck_riwayat_status` hanya menyimpan kolom `oleh` (UUID `auth.users`), tanpa kolom `peran` dan tanpa view atau RPC publik yang memetakan UUID ke peran. P156 melarang migrasi database dan meminta butir yang butuh migrasi dilaporkan ke PM.
- **Butir 2** `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx` menampilkan pengingat `Periksa kembali stok tersedia sebelum menyetujui dokumen ini.` saat peran pemeriksa membuka rincian berstatus `Menunggu persetujuan`, memakai gaya kotak peringatan bersama (`bg-warning text-warning-foreground`) di atas kartu `Catatan` agar `Catatan` tetap di paling bawah.
- **Butir 3** `apps/web/app/central-kitchen/stok-opname/layar.tsx` menyegarkan `isi` bersama `docs` satu kali ketika `versiBerbeda`, serta menunggu keduanya selesai sebelum menampilkan galat versi.
- **Butir 4** `tests/p132-persetujuan-stok.spec.ts` menambah pemeriksaan peran pengingat stok, `isiDiminta === 2` pada tes `versiBerbeda`, tes `Perbaiki` dengan foto pengganti (memeriksa unggah ulang ke bucket `ck-terbuang-foto` pada path baris yang sama), dan tes popup `Setujui` berisi info `Telat Input` di 360×520.
- **Butir 5 (belum dijalankan di lokal)** konfigurasi tangkapan layar `P132_BUKTI` di `tests/p132-persetujuan-stok.spec.ts` diperluas mencakup `setujui`, `ajukan`, `ditolak`, dan `daftar` untuk tema terang dan gelap. Pengambilan gambar dan pembaruan tautan di `QA-P132.md` menunggu lingkungan Supabase lokal atau CI berjalan.
- **Butir 6** `docs/modul/hrd/DEV-P133.md` baris 19 dikembalikan dari `20261224013400` ke catatan aslinya `20261224010000`.
- **Batas (Owner 186 A)** `docs/modul/central-kitchen/DEV-P132.md` menambahkan catatan keputusan bahwa draf yang pernah ditolak tetap tidak bisa dihapus.
