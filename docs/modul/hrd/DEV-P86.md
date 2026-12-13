# DEV P86 · Alur 2 Beranda HRD dan Jadwal

## Ringkasan

P86 dikerjakan di `codex/p86` dengan satu commit untuk setiap BUG. Perubahan mencakup Beranda HRD, status absensi per Outlet, Analisa tujuh hari, pembatalan rencana tanpa menghapus riwayat, salin versi, perubahan tanggal draf, angka pola, dan peringatan Outlet.

Tata letak mengikuti Beranda Central Kitchen, `TabelCK`, `TabelKartuRingkas`, `BilahAksi`, `PilihTanggal`, `AksiBaris`, dan dialog yang sudah ada. Contoh yang ditiru untuk bilah simpan dan susunan isian adalah Jadwal P76. Contoh kartu angka adalah Beranda Central Kitchen. Contoh tabel HP adalah Purchase Order dan tabel kartu ringkasan bersama. Design system hub diperbarui untuk opsi tinggi pemicu tanggal pada formulir Jadwal.

## Pemetaan commit

| Butir | Commit |
|---|---|
| BUG-31 · Beranda HRD | `b8405957` |
| BUG-32 · Analisa tujuh hari | `e0c59e59` |
| BUG-33 · Riwayat, pembatalan, audit, salin versi | `a4f786af` |
| BUG-34 · Kebutuhan | `946abad2` |
| BUG-35 · Perubahan tanggal dan posisi isian | `b889c1eb` |
| BUG-36 · Angka tujuh hari | `e8400985` |
| BUG-37 · Peringatan Outlet | `P86 BUG-37: Pisahkan peringatan berlaku dan simulasi` (commit yang memuat laporan ini) |

Tangkapan serta tes browser lintas butir disimpan bersama laporan pada commit BUG-37.

## Implementasi

- Beranda memakai RPC agregat khusus. Agregat mengambil jadwal efektif, roster aktif, jam kerja Outlet, kejadian absensi, izin yang disetujui, foto dan antrean pekerjaan. Nilai status membedakan Belum ada jadwal, Semua libur, Belum waktunya, Menunggu dan Lengkap. Kendala lokasi mengubah label status menjadi Perlu dicek, sementara catatan menyimpan fakta Semua libur.
- Beranda menampilkan empat kartu angka, empat panel pekerjaan dan tabel seluruh Outlet aktif. Tidak ada pencarian Outlet. Data gaji hanya berupa progres dan jumlah temuan tanpa nominal.
- Dashboard lama tetap dapat dibuka melalui rute `/head-office/dashboard-hrd/`. Judul dan menu tampil sebagai Beranda HRD.
- Analisa selalu memakai tujuh hari pola draf. Batas versi, sumber omzet, periode acuan, cakupan Jika disimpan dan Hanya simulasi ditampilkan terpisah. Nilai kosong tetap dibedakan dari nol.
- Pembatalan memakai migrasi baru `20261221008601_hrd_batalkan_jadwal.sql`. Versi disimpan dengan audit pelaku, waktu, alasan dan token revisi. RPC mengunci Outlet, memvalidasi ulang status dan revisi, lalu menolak data basi. Versi Dibatalkan tetap bisa dilihat. Versi Diganti pada tanggal yang sama tidak hidup kembali.
- Revisi aktif paling cepat besok WIB. Versi Diganti dan Berakhir dapat disalin ke draf baru. Salinan tidak mengubah snapshot sumber.
- Perubahan tanggal memakai permintaan bernomor agar respons lama tidak menimpa pilihan terakhir. Anggota, pola dan alasan tetap dipertahankan.
- Tabel pola dan Analisa memakai Terjadwal dan Kebutuhan untuk tujuh hari penuh. Tabel HP bergulir horizontal dengan kolom awal beku.
- Peringatan Outlet memakai rincian per hari, dua kolom di laptop dan label di atas isi pada HP. Hari yang berlaku dipisahkan dari simulasi.

## Migrasi dan akses

Migrasi baru hanya menambah pembaca agregat Beranda, metadata pembatalan, view versi sah, token revisi, dan RPC pembatalan. Tabel dasar tetap tanpa hak tulis klien. Beranda dan pembatalan dibatasi Owner, Manager dan HRD. Tes mencakup Finance, Crew dan anonim sebagai penolakan.

## Berkas utama

- `apps/web/app/head-office/dashboard-hrd/page.tsx`
- `apps/web/app/head-office/jadwal/**`
- `apps/web/app/gaya/workspaces.ts`
- `packages/domain/src/hrd/beranda.ts`
- `packages/domain/src/hrd/jadwal.ts`
- `supabase/migrations/20261221008600_hrd_beranda.sql`
- `supabase/migrations/20261221008601_hrd_batalkan_jadwal.sql`
- `tests/p86-beranda-jadwal.spec.ts`
- `supabase/tests/p86_jadwal_beranda.test.sql`

## Tindak lanjut review · Izin per Outlet

RPC `hrd_m2_ajukan` menyimpan Outlet pengaju saat pengajuan dibuat. Uji pgTAP mengirim izin Tidak masuk lewat RPC dari Outlet B, memindahkan Crew ke A, lalu membuktikan izin tetap tercatat di B. Keputusan 134 mengaitkan status absen lintas Outlet dengan Outlet kejadian. PRD M2 mencatat Outlet sebagai bagian dari pengajuan dan tidak menetapkan pengecualian global untuk ringkasan per Outlet.

Agregat Beranda memilih izin disetujui terbaru per Crew, Outlet, dan jenis pada hari WIB yang sama. Izin Tidak masuk hanya mengecualikan Belum masuk di Outlet roster tersebut. Masuk sebagian hanya mengubah patokan Telat di Outlet absen. Lembur hanya mengecualikan Di luar jadwal di Outlet absen masuk. Bila jam pulang tercatat di Outlet lain, pasangan absen tetap dinilai bersama sesuai pemeriksaan harian.

Beranda memakai `hrd.p48_hari(text,date,text)` untuk menerapkan cakupan Outlet pada temuan Di luar jadwal. Temuan lokasi, jam tidak wajar, putusan HRD, dan banding tetap mengikuti pembaca P48 lama. Pembaca baru hanya dipakai internal. `hrd.p48_hari(text,date)`, pembaca P48 lain, dan hasil yang dipakai penggajian tetap mengikuti aturan sebelumnya. Tidak ada perubahan pada hak akses atau aturan gaji.

## Catatan untuk PM

`origin/main` maju dengan brief P87 setelah cabang P86 dimulai. Saya melakukan merge biasa ke cabang P86 sesuai aturan. Tidak ada berkas atau workflow P87 yang diubah oleh P86.

Sisa verifikasi eksternal adalah CI GitHub dan uji Owner di Staging. Login Google nyata, iPhone asli, dan data Staging belum digunakan.
