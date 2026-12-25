# DEV P156 · Sisa tampilan CK (BUG-78, BUG-82)

Cabang `codex/p156`. Perubahan hak akses, RLS, aturan status, dan aturan stok tidak berubah. Satu migrasi baru ditambahkan atas izin PM khusus BUG-82 butir 1.

## Commit 1 · BUG-78

- `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx` menambahkan prop `kosong?: KosongTabel` dan kelas `@container` pada pembungkus tabel `Tabel`, serta mengganti teks polos `Data kosong.` dengan `IsiTabelKosong`.
- `apps/web/app/central-kitchen/inventori-stok/page.tsx` meneruskan `kosong` dengan kalimat penjelas dan tombol `Hapus pencarian dan filter` saat pencarian atau saringan aktif.
- `apps/web/app/central-kitchen/stok-opname/rincian-opname.tsx` menambahkan prop `resetCari`, kelas `@container` di pembungkus non-cetak, dan mengganti `Data kosong.` dengan `IsiTabelKosong`.
- `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx` meneruskan `resetCari={() => cariDetail("")}` ke `RincianOpname`.
- `tests/p9r-inventori-stok.spec.ts` dan `tests/p5-ui.spec.ts` memperbarui asersi teks kosong lama (`Data kosong.`) ke teks `IsiTabelKosong`.

## Commit 2 · BUG-82 (butir 2–4, 6, dan Batas)

- **Butir 1 (diizinkan PM dengan migrasi)** `supabase/migrations/20261226010000_ck_riwayat_peran.sql` menambah kolom nullable `peran public.peran` dengan `default public.peran_saya()` pada `ck.riwayat_status` (pola sama dengan `20261202000900_ck_pembelian_peran_pembuat.sql`) dan mengeksposnya di view `public.ck_riwayat_status` (`security_barrier=true`, grant `select` tetap `authenticated`). Baris lama tetap `null` tanpa tebakan, peran tersimpan saat aksi dicatat sehingga perubahan peran akun di kemudian hari tidak mengubah baris riwayat lama. `packages/db/src/database.types.generated.ts` menambahkan kolom `peran`, dan `apps/web/app/central-kitchen/_bersama/status.tsx` menampilkan `· {labelPeran[s.peran]}` hanya bila `s.peran` terisi. Tes pgTAP ditambahkan di `supabase/tests/p156_riwayat_peran.test.sql`.
- **Butir 2** `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx` menampilkan pengingat `Periksa kembali stok tersedia sebelum menyetujui dokumen ini.` saat peran pemeriksa membuka rincian berstatus `Menunggu persetujuan`, memakai gaya kotak peringatan bersama (`bg-warning text-warning-foreground`) di atas kartu `Catatan` agar `Catatan` tetap di paling bawah.
- **Butir 3** `apps/web/app/central-kitchen/stok-opname/layar.tsx` menyegarkan `isi` bersama `docs` satu kali ketika `versiBerbeda`, serta menunggu keduanya selesai sebelum menampilkan galat versi.
- **Butir 4** `tests/p132-persetujuan-stok.spec.ts` menambah pemeriksaan peran pengingat stok, `isiDiminta === 2` pada tes `versiBerbeda`, tes `Perbaiki` dengan foto pengganti (memeriksa unggah ulang ke bucket `ck-terbuang-foto` pada path baris yang sama), dan tes popup `Setujui` berisi info `Telat Input` di 360×520.
- **Butir 5** seluruh 32 tangkapan layar `P132_BUKTI` (`kartu-tertutup`, `kartu`, `daftar`, `rincian`, `ditolak`, `ajukan`, `setujui`, `tolak` di 360 dan 1280, terang dan gelap) sudah diambil ulang di jalur 6 dan ditautkan di `docs/modul/central-kitchen/QA-P132.md`.
- **Butir 6** `docs/modul/hrd/DEV-P133.md` baris 19 dikembalikan dari `20261224013400` ke catatan aslinya `20261224010000`.
- **Batas (Owner 186 A)** `docs/modul/central-kitchen/DEV-P132.md` menambahkan catatan keputusan bahwa draf yang pernah ditolak tetap tidak bisa dihapus.
