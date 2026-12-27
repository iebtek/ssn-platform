# BUG-84 · Garis fokus subkelompok menu samping

Garis fokus keyboard (Tab) pada tautan subkelompok menu samping terpotong sekitar 2 px di sisi kanan karena pembungkus `overflow-hidden` di `apps/web/app/gaya/menu-ciut.tsx`. Masalah ini hanya terlihat pada pengguna keyboard.

Syarat perbaikan:

- Ring fokus harus utuh.
- Tinggi subkelompok tertutup tetap 0.
- Isi tidak boleh tumpah selama gerak buka-tutup.
- Tambahkan tes pada tengah transisi.
- Jangan memakai `overflow: visible` begitu `data-open` menyala.
