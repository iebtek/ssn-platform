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

- `hrd_daftar_dokumen({ target? })` mengembalikan `{ dokumen, folder_url }`. Daftar memakai target baru dan filter target opsional. Tautan mengikuti sinkron terakhir, termasuk saat folder kosong. `status` menunjukkan dokumen baru, sedangkan `wajib && berubah` menunjukkan dokumen yang perlu tinjauan perubahan.
- `hrd_atur_dokumen({ id, versi_terbaru_id, target, wajib?, ikut_onboarding?, perubahan?, catatan_perubahan? })` mempertahankan aturan tinjauan perubahan wajib dan Template. Target lama ditolak. `sasaran` boleh dihilangkan atau dikirim sebagai array kosong.
- `hrd_panduan({ id? })` tetap mengembalikan daftar versi publikasi milik kelompok sesi. Tambahan `target` dan `perlu_konfirmasi` membantu status Belum konfirmasi, termasuk bacaan onboarding nonwajib. Konfirmasi tetap memakai `hrd_konfirmasi_panduan({ id, versi_id })`.
- `hrd_broadcast_sasaran({ target, sasaran? })` tetap mengembalikan `{ outlet, jumlah }`. Target Broadcast tetap `semua | outlet | jabatan`. `hrd_kirim_broadcast` tetap memakai data awal.
- `dokumen-sinkron` mengenali subfolder Drive **SOP HO** dan menyediakannya juga dalam mode contoh. Tombol Drive memakai folder sumber sinkron yang telah dikonfigurasi. Setelah sinkron selesai, fungsi mencatat tautan folder sumber melalui RPC yang sama. Mode contoh mencatat null.

`hrd.kelompok_karyawan` memetakan outlet `00` ke `central_kitchen`, `HO` ke `head_office`, dan outlet lainnya ke `team_outlet`. Target dokumen `semua` tetap. Target lama selain `semua` menjadi kelompok CK untuk SOP CK, kelompok Outlet untuk SOP Outlet, atau `semua` untuk kategori lain. Array sasaran lama dikosongkan. Langkah 2 menghitung Peraturan SN dan langkah 3 menghitung SOP yang ikut onboarding serta berlaku untuk kelompok.

## Tahap 2 — Layar HRD

- Data Karyawan memuat ringkasan dan daftar pengganti secara terpisah dari tabel utama. Tab mengikuti Ringkasan Faktur, isi yang dapat dilipat memakai KartuRingkasHariIni, dan tabel ringkas mengikuti pola Faktur dengan bagian gulir sendiri. Tab dan keadaan buka/tutup tersimpan di perangkat.
- Kartu detail memakai gaya kartu Data Karyawan dan mengambil langkah dari `hrd_detail_onboarding`. Setelah centang atau batal, layar memuat langkah serta riwayat lagi. Ringkasan diperbarui ketika kembali ke daftar. Kolom Onboarding membaca hitungan dari daftar karyawan, termasuk status selesai.
- Persetujuan membaca kandidat pengganti berdasarkan outlet pengajuan dan membatasi pilihan pada hasil yang masih tersedia. Server memeriksa ulang pilihan ketika menyimpan. Dialog mengikuti pola dialog persetujuan dan dialog tindakan Data Karyawan.
- Tiga alamat Onboarding lama masih dikenali penjaga akses dan mengarah ke Data Karyawan atau Beranda Team Outlet. Sidebar serta pencarian menu tidak menampilkan ketiganya. SPK pindah ke `/outlet/spk/` dengan form, tanda tangan dan salinan yang sama seperti sebelumnya.
- Pengingat Beranda mengikuti pola kartu pengingat Team Outlet dan membaca `hrd_pengingat_onboarding`. Daftar Panduan memakai `perlu_konfirmasi`. Layar baca Panduan, Wajib dibaca, lonceng, dan Pengumuman tetap memakai alur sebelumnya.
- Dokumen menampilkan empat target, kategori SOP HO, template, serta peringatan dari daftar dokumen dan onboarding. Pengelolaan Template SPK membuka filter Template dan memakai dialog Atur yang sama. Broadcast menjaga kode target dan payload pengiriman serta mengganti daftar centang dengan chip.
- Tes P15b memakai pilihan chip dan target dokumen baru, menandatangani SPK dari Beranda, lalu memeriksa hak HRD dan pembatalan centang di detail. Fixture P21a memiliki langkah SPK agar pengingat yang diperiksa sesuai keadaan karyawan. Penjaga bilah mengikuti rute SPK yang baru.

## Revisi setelah tinjauan PM

Migrasi `20261209001300_hrd_folder_spk_progres.sql` menambah catatan sumber sinkron, RPC salinan SPK bagi pengelola, dan hitungan langkah langsung di daftar.

| RPC | Isi `data` | Hasil |
| --- | --- | --- |
| `hrd_simpan_sinkron_dokumen` | `{ folder_url }` untuk catatan akhir. Bentuk lama `{ drive_id, judul, kategori, isi }` tetap berlaku per dokumen. Hanya layanan server. | `false` untuk catatan sumber karena tidak ada versi dokumen baru. Mode contoh mengirim `null`. Tautan hanya boleh memakai pola URL folder Google Drive. |
| `hrd_daftar_dokumen` | `{ target? }` seperti sebelumnya. | `{ dokumen, folder_url }`. Owner dan HRD. Tombol Drive muncul bila sinkron sungguhan terakhir memberi tautan. |
| `hrd_spk_karyawan` | `{ id }` ID karyawan. | Bentuk sama dengan `hrd_spk_saya` yaitu `{ id, isi, png, ditandatangani, sidik }` atau null. Owner, Manager dan HRD bisa membaca salinan. |
| `hrd_daftar_karyawan` | Tanpa argumen. | Tambahan tiap karyawan `onboarding_jumlah` (angka atau null) dan `onboarding_selesai` (boolean). Owner, Manager, dan HRD mendapatkan hitungan yang sama dari langkah. |

Dialog Lihat SPK memakai pratinjau yang juga digunakan Data diri. Dialog Setujui menampilkan ringkasan nama dan outlet serta menyebut kandidat sesuai outlet. Kartu selesai berada setelah Riwayat. Saat dibuka, langkah terlihat tanpa bilah progres. Dialog di HP mengikuti pola dialog Bayar yang menempel ke bawah, dengan susunan tombol sesuai mockup. Beranda memakai pola kartu pengingat dengan tombol satu baris penuh di HP. Peringatan Dokumen digabung dalam satu kotak seperti mockup.
