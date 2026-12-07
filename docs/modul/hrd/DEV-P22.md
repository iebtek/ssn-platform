# DEV P22 — Kontrak database Onboarding dan Komunikasi

Tahap 1 memasang tiga migrasi berurutan. Tahap 2 bisa memakai RPC berikut melalui argumen Supabase `{ data: ... }`. Operasi tanpa input memakai `{ data: {} }`.

## Onboarding

| RPC | Isi `data` | Hasil |
| --- | --- | --- |
| `hrd_ringkasan_onboarding` | `{}` | `{ berjalan, kelompok_tanpa_sop }`. Setiap baris `berjalan` berisi `id, nama, outlet_id, outlet, kelompok, mulai, jumlah, yang_ditunggu`. `jumlah` adalah langkah tuntas. Prioritas segmen adalah `lewat_5_hari`, `menunggu_hrd`, lalu `menunggu_karyawan`. `kelompok_tanpa_sop` berisi kode kelompok unik dari karyawan yang masih berjalan. |
| `hrd_detail_onboarding` | `{ id }` ID karyawan | `null` jika tidak punya langkah. Selain itu `{ mulai, jumlah, selesai, langkah, spk, kelompok }`. `selesai` hanya terisi saat 7/7. `spk` adalah UUID salinan SPK atau `null`. Langkah berisi `langkah, mulai, selesai, tuntas, dibaca, total`. Kolom bacaan bernilai 0 saat langkah 2/3 belum punya dokumen, dan `null` pada langkah lain. |
| `hrd_centang_onboarding` | `{ id, langkah, batal? }`. Langkah 5–7, `batal: true` untuk membatalkan | Kosong. Perubahan mencatat waktu, pelaku, nomor langkah, dan keadaan sebelumnya/sesudahnya. Pengulangan dengan keadaan yang sama tidak menggandakan audit. |
| `hrd_pengingat_onboarding` | `{}`. Karyawan ditentukan dari sesi | `{ spk_belum: boolean, panduan_belum: number }`. Karyawan aktif tanpa langkah atau sudah tuntas mendapat `false` dan `0`. |

Ringkasan, detail, centang, dan batal centang untuk Owner, Manager, HRD. `hrd_daftar_onboarding` lama tetap tersedia untuk kebutuhan perpindahan layar. `hrd_detail_karyawan` meneruskan catatan baru lewat `riwayat` dengan bentuk P21b, termasuk `peran`, `pelaku_grup`, `waktu`, `aksi`, `sebelum`, dan `sesudah`. Kolom `status_onboarding` dipertahankan. Tahap 2 memakai progres hitungan langkah. RPC SPK yang sudah tersedia tetap dipakai untuk pratinjau, tanda tangan, dan salinan sesuai akses P21a.

## Perlu pengganti

| RPC | Isi `data` | Hasil |
| --- | --- | --- |
| `hrd_perlu_pengganti` | `{ outlet_id? }` | Daftar `{ id, nama, outlet_id, outlet_nama, tanggal_keluar, status }`. `status` adalah `Segera keluar` atau `Sudah keluar`. Legenda dapat dihitung per `outlet_id`. |
| `hrd_tandai_tidak_perlu_pengganti` | `{ id, alasan? }` | Kosong. Keputusan disimpan untuk tanggal keluar yang berlaku dan dicatat di riwayat. |
| `hrd_periksa_pengajuan` | Kontrak P21a. Untuk menyetujui `daftar_baru`, tambah `menggantikan_id` berupa ID kandidat atau string `bukan_pengganti` | ID karyawan. Server meminta pilihan jika ada kandidat di outlet pengajuan, menolak kandidat yang sudah hilang atau dari outlet lain, dan menyimpan `null` untuk pilihan Bukan pengganti. |

Daftar dan penandaan untuk Owner, Manager, HRD. Persetujuan tetap Owner/HRD. Batas daftar inklusif dari 1 Nov 2026 hingga hari ini WIB +30 hari. Tanggal keluar hari ini termasuk Sudah keluar. Persetujuan dan penandaan mengunci outlet terkait selama transaksi agar pilihan divalidasi ulang ketika dua keputusan masuk berdekatan. `hrd_periksa_pengajuan` berasal dari P21a dan `hrd_detail_karyawan` dari P21b.

## Dokumen, Panduan, dan Broadcast

- `hrd_daftar_dokumen({ target? })` mengembalikan daftar pengelolaan seperti semula, dengan target baru dan filter target opsional. `status` menunjukkan dokumen baru, sedangkan `wajib && berubah` menunjukkan dokumen yang perlu tinjauan perubahan.
- `hrd_atur_dokumen({ id, versi_terbaru_id, target, wajib?, ikut_onboarding?, perubahan?, catatan_perubahan? })` mempertahankan aturan tinjauan perubahan wajib dan Template. Target lama ditolak. `sasaran` boleh dihilangkan atau dikirim sebagai array kosong.
- `hrd_panduan({ id? })` tetap mengembalikan daftar versi publikasi milik kelompok sesi. Tambahan `target` dan `perlu_konfirmasi` membantu status Belum konfirmasi, termasuk bacaan onboarding nonwajib. Konfirmasi tetap memakai `hrd_konfirmasi_panduan({ id, versi_id })`.
- `hrd_broadcast_sasaran({ target, sasaran? })` tetap mengembalikan `{ outlet, jumlah }`. Target Broadcast tetap `semua | outlet | jabatan`. `hrd_kirim_broadcast` tetap memakai data awal.
- `dokumen-sinkron` mengenali subfolder Drive **SOP HO** dan menyediakannya juga dalam mode contoh. Tombol Drive memakai folder sumber sinkron yang telah dikonfigurasi. Tautan folder untuk layar diputuskan saat Tahap 2.

`hrd.kelompok_karyawan` memetakan outlet `00` ke `central_kitchen`, `HO` ke `head_office`, dan outlet lainnya ke `team_outlet`. Target dokumen `semua` tetap. Target lama selain `semua` menjadi kelompok CK untuk SOP CK, kelompok Outlet untuk SOP Outlet, atau `semua` untuk kategori lain. Array sasaran lama dikosongkan. Langkah 2 menghitung Peraturan SN dan langkah 3 menghitung SOP yang ikut onboarding serta berlaku untuk kelompok.
