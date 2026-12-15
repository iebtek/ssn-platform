# Alur 4: keputusan Owner atas feedback mockup V2 (14 Des 2026)

Status: mockup V3 (alur4-v3.html) **disetujui Owner 14 Des 2026**; brief dan penugasan diminta Owner (P91).

## Dari feedback langsung
- "Hari rute" menjadi **Jadwal Reguler**, "Pengecualian rute" menjadi **Jadwal Khusus**.
- **Berangkat** dihapus. Tepat waktu = tiba tidak lewat jam janji outlet itu (bukan menurut urutan kunjungan seperti aplikasi sekarang).
- Lokasi diambil otomatis saat kirim, tanpa tombol (CheckPoint dan Ambil barang).
- Foto tampil sebagai gambar kecil yang bisa diketuk untuk zoom.
- Dropdown dan tanggal memakai komponen design hub, bukan bawaan browser.
- Tabel tanpa garis pemisah vertikal.

## Jawaban grill (1 A, 2 A, 3 A, 4 B, 5 A, 6 A, 7 A)
1. Ambil barang satu halaman dengan CheckPoint: bagian "Antar ke outlet" dan "Ambil barang". Menu Ambil barang dihapus; riwayat dan koreksi pindah ke tab Pantau.
2. Lokasi gagal atau di luar radius: tetap bisa kirim, isi alasan, ditandai "Perlu dicek".
3. Pemilih jam baru di design hub (ketik atau pilih, pilihan menit per 5), dipakai di semua layar berisian jam.
4. Garis pemisah kelompok kolom di **Inventori Stok dipertahankan** (pengecualian).
5. Maintenance: kotak centang dan verifikasi massal dihapus; verifikasi satu per satu.
6. "Laporan outlet ini" tetap ada, diisi data contoh.
7. Tombol "Kelola kategori" tetap disamakan dengan "Pengaturan jadwal"; layar Dokumen dikeluarkan dari mockup.

## Diputuskan Orchestrator (mengikuti aturan yang sudah berjalan)
- Hak tidak berubah: Logistik mencatat dan melihat riwayat; Owner/Manager melihat dan mengoreksi pengambilan; Owner penuh (BUG-52).
- Catatan "Berangkat" lama tetap tersimpan, tidak ditampilkan lagi di layar dan Laporan CheckPoint.
- Aturan server pengambilan yang mensyaratkan jam berangkat disesuaikan menjadi "ada jadwal pada tanggal itu" (teknis).

- Review V3 (14 Des): CheckPoint perlu kondisi hari tanpa jadwal. Dibuat di alur4-v3.html (hari bukan jadwal dan jadwal khusus tidak jalan; antar di luar jadwal tetap bisa, ditandai Perlu dicek, sama seperti aplikasi sekarang).

## Keputusan grill pertama (Owner: 1 A sampai 10 A)
Jatuh tempo Maintenance tanggal saja; detail dua kolom; warna status dibedakan; batas tiba melekat pada outlet; urutan rute diatur manual dengan jam wajib berurutan; nama Checkpoint Logistik; rincian tampilan Checkpoint; data contoh ambil barang perlu izin terpisah; semua perubahan dimockup; **10 A: jadwal pengambilan hanya di Purchase Order**.

## Keputusan Owner 15 Des

- **9.** Rute hari ini di Catat dan Pantau memakai kartu progres bergradasi dan daftar tujuan bernomor pada HP dan laptop. Catatan server berciri centang, sedangkan antrean perangkat punya ikon offline tersendiri.
- **10.** Khusus tabel Jadwal Reguler di HP, outlet dan jam tampil satu pasangan per baris di dalam sel. Tampilan laptop tetap satu baris.
- **11.** Pemilih jam tetap menerima ketikan dan memakai tombol Terapkan jam. Saat dibuka, daftar Jam dan Menit bergulir ke pilihan yang tersorot.
