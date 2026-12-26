# P167 · Absen pulang tetap bisa saat outlet ditutup (cabang `codex/p167`)

**Tujuan:** jam kerja dan gaji Crew tidak hilang karena outletnya ditutup di tengah shift. Owner `LOCK P167` 26 Des 2026.

## Keadaan sekarang (terbaca di kode, belum diuji di layar)

`hrd.p97_pelaku_absen()` (`20261221009700`) hanya mengembalikan karyawan bila `hrd.outlet.aktif`. Dipakai `hrd_absen_hari`, `hrd_catat_absen` / `hrd.p54_catat_absen_p46`, `hrd.p104_pelaku_shift` dan lainnya. Begitu outlet berstatus Tutup, Crew yang sudah absen masuk ditolak (`AKSES_DITOLAK`) saat absen pulang. `hrd_team_outlet()` tidak melihat status outlet, jadi layar Absen tetap bisa dibuka.

## Diminta

1. Crew dengan shift terbuka di outletnya sendiri (sudah absen masuk hari ini, belum pulang) tetap bisa **absen pulang** walau outlet sudah **Tutup**. Syarat foto, lokasi/radius, batas waktu, jam kerja dan aturan rekap/gaji sama dengan absen pulang biasa. Periksa seluruh jalurnya, bukan hanya satu fungsi: jam kerja efektif, titik lokasi, izin unggah foto di storage, pencatatan, rekap.
2. **Absenkan teman** untuk absen pulang subjek yang shiftnya terbuka tetap bisa, dengan syarat Absenkan teman yang berlaku sekarang. Pengecualian outlet tutup hanya untuk absen pulang subjek itu.
3. Layar Absen (dan kartu jam kerja di Beranda Crew) tetap bisa dibuka Crew itu sampai pulang tercatat, dengan pesan persis: **"Outlet sudah ditutup. Kamu masih bisa absen pulang untuk shift ini."** Pakai komponen pemberitahuan yang sudah ada. Sesudah absen pulang berhasil, tampilkan hasil suksesnya, jangan langsung berubah menjadi galat akses.

## Yang tetap ditolak (wajib diuji)

- Absen **masuk** baru di outlet Tutup, sebagai diri sendiri maupun lewat Absenkan teman.
- Crew tanpa shift terbuka di outlet itu, Crew outlet lain, karyawan keluar atau tidak "Tampil di Web".
- Sesudah pulang tercatat, akses kembali seperti sekarang.
- Outlet **Belum lengkap** yang belum pernah Buka: tidak berubah.

## Tidak termasuk

Dialog Tutup, koreksi jam manual, pindah outlet, Riwayat absen dan Jadwal (tetap seperti sekarang), Prod. Jangan melonggarkan hak selain yang tertulis di atas. Bila ada aturan bisnis lain yang perlu diputuskan, tulis pertanyaannya di laporan, jangan diputuskan sendiri.

## Teknis

- Migrasi baru dengan nomor lebih besar dari yang terakhir di `main` (sekarang `20261227030000`); jangan menyunting migrasi lama. Fungsi `security definer` tetap `set search_path=''` dan hak `revoke`/`grant` seperti semula.
- Jalankan pemeriksaan di bawah penguncian yang sama dengan pencatatan sekarang, supaya dua permintaan bersamaan tidak membuat dua absen pulang atau melewati status Tutup.

## Bukti wajib

- pgTAP: setiap butir "Diminta" 1–2 dan setiap butir "Yang tetap ditolak", termasuk pemanggilan RPC langsung dan izin unggah foto.
- Tes browser: Crew shift terbuka lalu outlet ditutup → pesan tampil, pulang berhasil, masuk baru ditolak; 360 dan 1280, terang dan gelap, dengan tangkapan layar data uji di `docs/modul/hrd/qa-screenshot/p167/`.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build`, tes database dan `pnpm test:e2e:cepat` berkas terkait di jalur 2. Matikan Supabase jalur setelahnya.
- `docs/modul/hrd/DEV-P167.md` dan `QA-P167.md`: hanya yang terbukti; tulis terus terang yang belum.
- Push sekali, lalu lapor.

## Cara uji Owner (Staging)

1. Akun Crew uji absen masuk.
2. Sebagai Owner, buka Daftar Outlet, ubah outlet itu menjadi **Tutup**.
3. Crew absen pulang: berhasil.
4. Crew coba absen masuk lagi: ditolak.
5. Ubah outlet menjadi **Buka** lagi.
