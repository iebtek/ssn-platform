# DEV P164 · Workspace Outlet

- **Crew** memakai Beranda Crew, Aktivitas, dan Akun. **Outlet** memakai Data Utama dan Stok. Pilihan Outlet muncul bila peran memiliki menu di dalamnya. Crew hanya mendapat Inventori Stok. Owner dan Manager juga mendapat Daftar Outlet dan Bahan Baku. Purchasing dan Finance mendapat Bahan Baku dan Inventori Stok.
- Pemilih workspace, logo, dan jejak halaman Outlet menuju `/outlet/inventori-stok/`. Inventori Stok tampil sekali di grup Stok dan sekali di pencarian menu.
- Rute `/outlet/` menuju Beranda Crew. Daftar Outlet, Bahan Baku, dan Inventori Stok memilih kerangka Outlet berdasarkan rute menu yang diizinkan. Rute karyawan, termasuk pengumuman dan pintasan tersembunyi, memilih Crew. Pengingat wajib tetap tersedia saat anggota tim membuka rute Crew maupun Outlet.
- Pemilih outlet memakai komponen lama dan muncul di workspace Outlet kecuali pada Daftar Outlet, Supplier, dan Monitoring Inventory. Pilihan tersimpan tetap dibaca saat berpindah menu. Hak akses server dan database mengikuti P146 dan P146-1b.

## Acuan tampilan

Bilah samping, pemilih workspace, dan laci HP mengikuti P137 di Crew, Central Kitchen dan Head Office. Data Utama dan Stok mengikuti susunan grup P146-1b. Bilah atas memakai pemilih outlet P146, sedangkan warna workspace Outlet dan Crew lokasi 00 mengikuti design system P138.

## Sisa untuk PM

Saat menyambung `codex/p146-produk`, pindahkan pendaftaran grup Produk dari susunan Crew pada cabang itu ke definisi dan kelompok berizin Outlet di `apps/web/app/gaya/workspaces.ts`, setelah Stok. Ikuti hak lihat Produk dari P146 untuk Owner, Manager, dan Purchasing. Sesuaikan ekspektasi Produk di matriks unit dan tes P137. Halaman Produk tetap memakai rute `/outlet/...`.
