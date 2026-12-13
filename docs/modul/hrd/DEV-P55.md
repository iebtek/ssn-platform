# DEV P55 · Tunjangan dan penyesuaian

**Head Office › Gaji › Tunjangan/Penyesuaian** menampilkan satu baris per karyawan di periode gaji P54. HRD bisa menyimpan. Owner bisa membaca. Periode tertutup bisa dibaca. Manager, Finance, dan Crew mengikuti pembatasan akses rincian dan penulisan penyesuaian.

## Pembagian dan simpan

- Pembagian memakai Outlet asal dan Hari masuk sah dari Rekap P54. Reward memakai kelayakan tunjangan P53. Tim kosong tidak menghasilkan baris. Tim dengan total hari nol mendapat bagian awal Rp0. Hitung pecahan menggunakan bilangan bulat, bulatkan ke bawah, lalu bagikan sisa Rp1 ke pecahan terbesar. Seri mengikuti urutan ID.
- Total aktual mengikuti bagian yang sudah diedit. Masukkan ke tabel memperbarui draf pada satu kolom. Dialog menyimpan bagian manual untuk dibuka lagi pada layar yang sama. Batal menutup dialog tanpa menulis draf. Simpan di layar induk mengirim semua baris draf, termasuk yang tersembunyi oleh filter.
- Nominal masukan berupa rupiah utuh, maksimal Rp999.999.999.999 per isian. Bonus atau Potongan lain di atas Rp0 memerlukan Catatan berisi teks, maksimal 500 karakter. Hanya yang terisi menyertakan baris dengan nominal atau Catatan.
- Migrasi `20261219005500` menambah catatan dan revisi baris di `hrd.p54_penyesuaian`. `hrd_p55_simpan` memakai kunci bulan P54, memeriksa peran dan data di server, lalu menyimpan perubahan beserta riwayat dalam satu transaksi. Kiriman identik aman diulang. Revisi baris mencegah draf lama menimpa penyimpanan terbaru.
- P54 membaca empat nominal lewat kontrak `hrd.p54_masukan` yang sudah ada. Migrasi `20261219005501` memakai status P56 untuk menetapkan Reward efektif Rp0 ketika status mati. Saat status menyala, nilai manual kembali berlaku. P53 menerapkan tanda ke TF 2 dan P54 mempertahankan TF 1 beku. Tab Rekap gaji tetap memakai P54. Koreksi setelah tutup berada di luar P55.
- P58 dapat membaca `hrd.p55_riwayat_penyesuaian` dari server. Baris berpenanda `perlu_revisi_slip` menunjukkan perubahan nominal ketika slip sudah ada. P58 memakai kunci bulan P54, membandingkan hasil hitung dengan versi slip terakhir, lalu menerbitkan Revisi saat hasil berubah. Jalur ini mempertahankan slip terbit dan nomor versi lama.

## Acuan layar

- Layar induk memakai tabel, pencarian, dan filter Rekap gaji dan Supplier. Isian per baris dan bilah Simpan mengikuti Pengaturan gaji › Per karyawan. Posisi kolom Nama beku, jarak sel, pemotongan teks, dan pagination mengikuti TabelCK. Peringatan catatan memakai pola tooltip ketuk dan arahkan pada teks sel.
- Dialog memakai ukuran dan tabel bersama dari Tambah orang di Jadwal. Pilihan jenis memakai ToggleGroup seperti pada dialog Laporan CheckPoint. Seluruh nominal menggunakan InputAngka.

## Tindak lanjut CI 49045899082

Penjaga bilah sekarang membuka Tunjangan/Penyesuaian sebagai HRD dengan periode contoh terbuka. Posisi bilah Simpan memakai tata letak formulir Pengaturan gaji agar menempel di dasar kartu, termasuk saat tabel kosong.

## Perlu keputusan Owner

Kedua butir berikut sudah diputuskan Owner pada 13 Des.

1. **Reward Checkpoint.** HRD menentukan total per Outlet dan bulan. Status aktif dibaca dari P56. Status mati memberi Reward efektif Rp0. Nominal sebelumnya tetap disimpan.
2. **Tunjangan KPI, maintenance, dan logistik (K7/K20).** Ditunda dari P55 sesuai keputusan Owner terbaru.

## Cara uji Owner di HP

Pakai akun dengan peran HRD. Buka **Tunjangan/Penyesuaian**, pilih bulan contoh, lalu buka **Bagi per Outlet**. Pilih **Selisih stok** dan Outlet, isi total, ubah satu bagian, lalu ketuk **Masukkan ke tabel**. Buka ulang untuk memeriksa bagian manual. Isi Bonus tanpa Catatan, ketuk ikon peringatan, lalu lengkapi Catatan dan ketuk **Simpan**. Buka **Rekap gaji** dan periksa TF 2 serta TF 1 yang sebelumnya telah dibayar. Geser tabel ke kanan dan lihat bahwa Nama tetap di kiri.
