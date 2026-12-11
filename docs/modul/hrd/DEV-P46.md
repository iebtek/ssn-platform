# DEV P46 · Absen

## Kontrak untuk P50

- `hrd.jam_kerja_outlet` memakai kunci `(outlet_id, berlaku_mulai)`. Kolom aturan `jam_masuk`, `jam_pulang` (jam WIB, presisi menit), `toleransi_telat_menit`, `batas_pulang_cepat_menit`, `mode_lembur` (`per_hari` atau `per_jam`) dan `nominal_lembur` (rupiah per satuan). Kolom audit `diubah_oleh` dan `diubah_pada`. Jam pulang berada di hari kerja yang sama dan sesudah jam masuk.
- Panggil `public.hrd_jam_kerja_efektif(outlet_id, tanggal)`. RPC mengambil versi terakhir yang berlaku pada tanggal itu. Tanggal kosong berarti hari ini di WIB. Respons berisi kunci dan keenam kolom aturan, atau null jika jam belum tersedia. Crew hanya membaca Outlet sendiri. Owner, Manager, dan HRD dapat membaca semua Outlet. P47/P49/P53 dapat memakai fungsi internal `hrd.jam_kerja_efektif(outlet, tanggal)` dari RPC server yang berizin.
- P50 membuat RPC ubah dengan akses sesuai keputusan PM/Owner. Gunakan tabel yang sama, validasi seluruh isian dan izin di server, dan simpan versi bertanggal beserta pelaku dan waktu server secara atomik. Untuk revisi dengan tanggal efektif sama, tangani pasangan kunci yang sama dan simpan jejak audit di P50. Tentukan tanggal efektif di RPC P50. Tanggal yang lebih awal tetap membaca versi sebelumnya. P50 mengisi baris jam Outlet baru sebelum fitur absennya dipakai.
- P46 menyediakan nilai awal untuk 00–05. Outlet kerja adalah Outlet karyawan, termasuk 00 (CK). Rujukan radius berasal dari `hrd.titik_logistik`. Outlet dengan jam kerja dan tanpa titik tetap dapat absen, dengan alasan lokasi dan penanda untuk HRD.

## Kontrak kejadian untuk P47, P48, dan P54

`hrd.absen_kejadian` menyimpan satu baris per subjek, tanggal WIB, dan jenis. Kolom `waktu` adalah waktu kejadian yang dipakai menghitung durasi. `diterima_pada` adalah jam server saat menerima kiriman, sementara `waktu_hp` menyimpan jam asli hanya untuk absen offline. `foto` adalah jalur objek di bucket privat `hrd-absensi`. Akses foto lewat kebijakan Storage dan tautan berumur pendek. P54 dapat menyaring foto lewat `tanggal` dan `foto` setelah periode gaji ditutup. P48 dapat memakai `perlu_dicek` dan alasan yang disimpan untuk pemeriksaan.
