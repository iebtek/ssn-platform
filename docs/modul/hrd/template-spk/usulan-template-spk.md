# Usulan Template SPK untuk Google Docs (P24)

> Dibuat 9 Des 2026. Berdasarkan susunan surat yang Owner kirim (kop, nomor, dua pihak, data diri, penutup, tanda tangan), dengan data pribadi diganti kolom isian. Daftar kolom **disetujui Owner 9 Des (sepuluh kolom, termasuk nomor KTP)**; kolom baru baru aktif setelah P24 selesai, jadi jangan dipakai di dokumen asli sebelum itu (kolom tak dikenal tampil apa adanya di SPK).

## Cara memakai
1. Buka Google Docs milik Owner. Paling mudah: salin surat acuan (Berkas → Buat salinan) supaya kop dan tata letaknya terbawa, lalu ganti isinya dengan teks di bawah. Hapus semua data orang di surat acuan.
2. Tulis kolom isian persis seperti di bawah, huruf kecil semua, dua kurung kurawal: `{{nama}}`.
3. Bagikan dokumen ke akun robot sebagai **Pelihat** (setelah akun robot dibuat).
4. Di aplikasi: Dokumen → Kelola kategori → kategori Template SPK → tempel link dokumen → Uji link.

## Yang terbawa ke aplikasi (dan yang tidak)
Aplikasi membaca **teks, judul, daftar, tabel, dan gambar** dari Google Docs. **Tidak terbawa**: huruf tebal/miring, rata kiri-kanan-tengah, kop di header/footer, nomor halaman, jarak spasi/tab.
- Data berlabel (Nama : ...) tulis sebagai **tabel dua kolom**, bukan spasi/titik dua sejajar.
- Kop surat (nama usaha dan alamat) tulis sebagai baris biasa di awal isi dokumen, bukan di header.

## Isi template

Seblak Ngambek
[alamat usaha]

# SURAT PERJANJIAN KERJA

Yang bertanda tangan di bawah ini:

**Pihak Pertama** (tabel dua kolom)
| Nama | [nama Direktur Utama] |
| Jabatan | Direktur Utama |
| Alamat | [alamat usaha] |

Dengan ini mengikat perjanjian kerja dengan:

**Pihak Kedua** (tabel dua kolom)
| Nama | {{nama}} |
| ID Karyawan | {{id}} |
| No. KTP | {{no_ktp}} |
| Tempat dan tanggal lahir | {{tempat_lahir}}, {{tanggal_lahir}} |
| Alamat | {{alamat}} |
| Jabatan | {{jabatan}} |
| Penempatan | {{outlet}} |
| Mulai bekerja | {{tgl_mulai}} |

[Pasal-pasal perjanjian: ditulis Owner/HRD sendiri. Contoh judul: Pasal 1 Tugas dan tanggung jawab, Pasal 2 Jam kerja, Pasal 3 Upah dan pembayaran, Pasal 4 Kerahasiaan, Pasal 5 Berakhirnya perjanjian.]

Dibuat di : [kota]
Tanggal : {{tgl_surat}}

Pihak Pertama,
[Direktur Utama]

Pihak Kedua,
(tanda tangan karyawan digambar di aplikasi)

## Kolom isian
| Kolom | Sumber di aplikasi | Status |
|---|---|---|
| `{{nama}}` | Nama lengkap karyawan | sudah ada |
| `{{id}}` | ID karyawan | sudah ada |
| `{{jabatan}}` | Jabatan | sudah ada |
| `{{outlet}}` | Outlet penempatan | sudah ada |
| `{{tgl_mulai}}` | Tanggal tercatat karyawan | sudah ada |
| `{{tempat_lahir}}` | Data diri (langkah 1 onboarding) | baru, disetujui Owner |
| `{{tanggal_lahir}}` | Data diri (langkah 1 onboarding) | baru, disetujui Owner |
| `{{alamat}}` | Data diri (langkah 1 onboarding) | baru, disetujui Owner |
| `{{tgl_surat}}` | Tanggal karyawan menandatangani | baru, disetujui Owner |
| `{{no_ktp}}` | Data diri, tersimpan di tabel rahasia | baru, disetujui Owner (syarat pengamanan di brief butir 17) |
