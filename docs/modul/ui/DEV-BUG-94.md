# DEV-BUG-94 · Penanda notifikasi belum dibaca

## Hasil

Baris pemberitahuan dan pengumuman yang belum dibaca kini memakai titik warna utama, latar lembut, judul tebal, serta teks `Belum dibaca`. Saat sudah dibaca, titik disembunyikan, latar kembali normal, dan teks penanda hilang. Atribut `data-belum-dibaca` hanya menjadi penanda uji pada baris yang belum dibaca.

Pemakai yang diperiksa adalah `apps/web/app/_hrd/lonceng-pengumuman.tsx` dan `WorkspaceShell`. RPC pembaca, hitungan gabungan, alamat tujuan, penerima, dan hak akses tidak diubah. Design Hub diperbarui mengikuti pola lonceng yang sama di semua akun.

Tes `tests/p35-lonceng.spec.ts` memeriksa penanda sebelum dibaca, navigasi, lalu muat ulang dan keadaan sesudah dibaca. Pola visual mengikuti mockup lonceng P21f dan aturan lonceng di Design Hub.
