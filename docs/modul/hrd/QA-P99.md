# QA P99

## 1. Perbandingan Checkpoint dengan mockup

| Bagian | Perbandingan dengan mockup | Bukti |
|---|---|---|
| Catat laptop dan HP | Form kiri pada laptop dan di atas pada HP. Rute di kanan atau di bawah. | Tes geometri di `p91-checkpoint-aman.spec.ts`. |
| Kepala Antar ke outlet | Tombol di kepala bagian sebelum kolom, hanya saat tujuan di luar jadwal tersedia. | Tes membuka form luar jadwal dari kepala bagian. |
| Form | Judul, pilihan outlet, batas dan status, Foto tiba, Keterangan, petunjuk, dan tombol sesuai urutan. Jarak mengikuti kartu aktif dan pemilih foto tetap memakai BuktiLogistik. | Perbandingan sumber. |
| Luar jadwal | Label Keterangan (wajib) dan tombol Batal tetap tersedia. | Tes label dan tes alur P91. |
| Pantau | Daftar tujuan tetap bernomor. Ambil barang tetap tabel. Pemilih Periode mengikuti komponen aktif. | Tes daftar Pantau dan perbandingan sumber. |

## 2. Beranda HRD

`tests/p99-beranda-hrd.spec.ts` menguji lencana foto, Verifikasi, Pengajuan, Banding, Freelance, dan Perlu pengganti pada jumlah nol dan positif. Warna latar, teks, dan ikon dibandingkan dengan token tema yang dihitung browser. Tes juga memeriksa ikon Outlet tanpa jadwal dan Karyawan, serta warna positif Rekap gaji dan baris Onboarding.
