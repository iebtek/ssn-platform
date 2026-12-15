# DEV P98 · Tanggal ambil PO

## Tahap 1 — Diagnosis

Acuan kode `367885b8`. Uji memakai data sintetis di Supabase lokal jalur 2 dan respons jadwal terkontrol di form PO. Tes SQL membatalkan transaksi setelah selesai. Pembacaan kasus Owner di Staging terbatas pada cerita di brief.

### Terbukti secara lokal

| Jadwal pada Selasa, 22 Desember 2026 | Hasil |
| --- | --- |
| Reguler Selasa (`hari: [2]`), tanpa Jadwal Khusus | Tanggal dapat dipilih. Rute efektif punya outlet dan validasi SQL menerima tanggal. |
| Reguler Selasa + **Tidak jalan** atau **Diganti** | Form menampilkan “Pilih tanggal hari rute Logistik.” Rute efektif kosong dan SQL menolak dengan pesan yang sama. |
| Reguler Selasa + **Tambah rute** berisi outlet | Form dan SQL menerima tanggal. Rute efektif menggabungkan outlet reguler dan tambahan. |
| Form menerima `hari: []`, tanpa Jadwal Khusus | Form menolak dengan pesan yang sama. Di SQL, kondisi tanpa baris reguler dan tanpa rute tambahan juga membuat rute kosong dan ditolak. |
| `hari: []` + **Tambah rute** berisi outlet | Form dan SQL menerima tanggal. |

- **Di form**, [`pengambilan.tsx:45–52`](../../../apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx#L45-L52) menolak pengecualian **Tidak jalan** dan **Diganti** sebelum memeriksa hari reguler. [Baris 159–165](../../../apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx#L159-L165) menampilkan penolakan langsung saat tanggal dipilih. `hrd_pengambilan_po` meneruskan opsi dari `hrd.opsi_ambil`, yang membaca nomor hari dari `hrd.rute_param` dan jenis Jadwal Khusus dari `hrd.rute_pengecualian`. [RPC opsi PO, migrasi 09108:28–47](../../../supabase/migrations/20261221009108_hrd_hak_bukti_pengambilan.sql#L28-L47) · [Penyusun opsi, migrasi 09103:171–179](../../../supabase/migrations/20261221009103_hrd_pengambilan_po.sql#L171-L179).
- **Saat simpan**, [`ck_simpan_po`, migrasi 09103:34–40](../../../supabase/migrations/20261221009103_hrd_pengambilan_po.sql#L34-L40) memanggil [`hrd.periksa_tanggal_ambil`, migrasi 09102:106–115](../../../supabase/migrations/20261221009102_hrd_jam_rute_per_outlet.sql#L106-L115). Fungsi ini mensyaratkan minimal satu outlet dalam rute efektif. Definisi terbaru `hrd.rute_logistik` di [migrasi 09115:2–31](../../../supabase/migrations/20261221009115_hrd_pertahankan_batas_khusus.sql#L2-L31) mengosongkan outlet untuk **Tidak jalan** atau **Diganti**. Migrasi 09116 dan 09117 mengubah baca/tulis Atur rute dan jam, jadi validasi ini tetap memakai definisi 09115.
- **Zona waktu.** Form menguji tanggal kalender sebagai UTC dan mendapat nomor hari 2. Uji browser memakai Asia/Jakarta. SQL memakai `extract(isodow from tanggal)` dan juga mendapat 2, meski sesi PostgreSQL memakai zona Amerika/Los_Angeles. Batas pergantian hari untuk validasi memakai WIB. Senin pukul 17.00 UTC sudah Selasa pukul 00.00 WIB. Rute reguler dan opsi `[2]` konsisten dengan pemetaan tersebut.

### Masih dugaan pada kejadian Owner

Data dan waktu munculnya pesan di Staging belum diketahui. Owner dapat membuka **Atur rute → Jadwal Khusus** lalu melihat apakah **22 Des 2026** memiliki entri **Tidak jalan** atau **Diganti**. Keduanya menjelaskan pesan itu bila memang tercatat, sesuai aturan pembatalan rute. Bila tanggal itu tanpa pengecualian pembatal, konfirmasi **Jadwal Reguler → Selasa** punya outlet dan catat apakah pesan muncul saat memilih tanggal atau baru saat menyimpan. Respons `hari: []` terbukti dapat memicu pesan pada form, tetapi percobaan itu tidak membuktikan bahwa respons Staging kosong atau usang.

### Usulan perbaikan untuk tinjauan PM

- Pakai hasil **rute efektif** sebagai acuan pilihan Otomatis dan Manual. Tampilkan alasan khusus saat tanggal dibatalkan oleh Jadwal Khusus. Untuk tanggal tanpa rute, jelaskan bahwa jadwalnya kosong dan tampilkan akses melihat atau memuat ulang jadwal. Simpan tetap memeriksa rute efektif di server untuk menangani perubahan jadwal sejak form dibuka.
- Jadikan **Checkpoint Logistik → Catat → Ambil barang** tempat kerja utama, dengan **Pantau → Riwayat ambil barang** untuk pemantauan. Daftar saat ini berasal dari RPC `hrd_daftar_ambil`. SQL menurunkan status **Tidak terambil** dari tanggal, dan Catat masih dapat menampilkan tugas lama yang belum dilaporkan bila boleh dilaporkan. Tahap 2 perlu menghitung tanggal efektif dan status baru di server, memastikan keduanya tetap dapat ditemukan di tabel bersama, dan mempertahankan hak Jadwalkan ulang pada jalur yang berwenang. [Status dan RPC daftar, migrasi 09103:123–146](../../../supabase/migrations/20261221009103_hrd_pengambilan_po.sql#L123-L146) · [Filter Catat, layar Ambil barang:165–197](../../../apps/web/app/head-office/ambil-barang/layar.tsx#L165-L197).
- Tahap 2 menunggu tinjauan PM atas diagnosis ini. Proses verifikasi dan batasnya dicatat di [QA-P98](QA-P98.md).
