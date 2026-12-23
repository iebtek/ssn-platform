# P137 · Menu samping 3 tingkat (cabang `codex/p137`)

**Tujuan:** menu lebih cepat ditemukan tanpa buka-tutup grup, dan tetap mudah dipakai saat menu diciutkan.

Status: **LOCK P137 oleh Owner 24 Des 2026** (170 B, 177 A, 178 B, 181 A, 182 B, 183 A), sampai Staging. **181 A mengganti 171 A:** saat ciut semua ikon menu tampil, bukan satu ikon per grup. Tanpa Production.

Dependensi: P135 (logo Snara) sudah digabung ke `main`.

## Cara uji Owner (Staging)
1. Laptop: buka Central Kitchen, Head Office, dan Crew. Semua grup langsung terlihat isinya; di Head Office, Absensi dan Gaji bisa dibuka-tutup.
2. Ciutkan menu. Semua ikon menu tampil, namanya muncul saat disorot, dan sekali klik langsung pindah. Di Head Office, ikon Absensi dan Gaji membuka popup.
3. HP: buka menu, gulir sampai bawah, lalu pindah halaman.
4. Buka pemilih ruang kerja dan baca deskripsinya.

## Mockup
Menu terbuka, ciut, dan laci HP:

![Menu 3 tingkat, terbuka dan ciut](../modul/ui/referensi-menu-samping/menu-tiga-tingkat.png)

Gambar diambil di layar tinggi supaya seluruh menu terlihat. Di layar biasa daftar menu digulir.

Kode mockup yang disetujui, hanya sebagai acuan: `docs/modul/ui/referensi-menu-samping/kode-mockup/`. Warna oranye di gambar dikerjakan di P138, bukan di sini.

## Bacaan (cukup ini)
- `apps/web/app/gaya/navigation.tsx` (`WorkspaceBrand`, `MenuLinks`) dan pemakainya `apps/web/app/_kerangka/workspace-shell.tsx`.
- `apps/web/app/gaya/workspaces.ts`: susunan grup, subgrup, dan `subtitle`.
- `apps/web/app/globals.css`: kelas `ssn-menu-*` dan `workspace-*`.
- Tes: `p35-menu`, `p6k-menu`, `p6k-cache`, `p14u-maskot-logo`, `area`, `logo`, `gaya`.

## Hasil diminta
1. **Terbuka:** judul grup jadi label, isi grup langsung tampil. Hanya Absensi dan Gaji yang bisa dibuka-tutup; subgrup berisi menu aktif terbuka sendiri.
2. **Ciut (laptop):** beranda lalu semua menu tampil sebagai ikonnya sendiri, urutannya sama dengan saat terbuka. Klik langsung pindah halaman; nama menu muncul sebagai tooltip saat disorot atau difokus. Antar grup ada garis tipis, tanpa label grup.
   - Hanya Absensi dan Gaji (menu bertingkat tiga) yang membuka popup berisi anaknya, tanpa tanda tambahan di ikonnya. Popup muncul saat disorot, diklik, atau lewat keyboard (Enter, Spasi, panah kanan). Klik menyematkan popup; Escape menutup dan mengembalikan fokus ke ikon. Kursor bisa berpindah ke popup tanpa popup tertutup. Ikonnya bertanda aktif bila menu aktif ada di dalamnya.
3. **Masih ada menu di bawah:** tepi bawah memudar dengan panah kecil, hilang saat sudah mentok. Menu aktif terlihat utuh saat halaman dibuka, saat ruang kerja diganti atau dipilih ulang, dan saat pindah lewat jejak halaman, juga di layar 1280x640.
4. **Jarak:** logo ke ruang kerja 8 px (bawaan `SidebarHeader`) saat terbuka dan di laci HP, 20 px saat ciut, sama untuk logo Snara dan Seblak Ngambek. Ruang kerja ke menu pertama 20 px. Jarak lain ikut mockup.
5. **Deskripsi ruang kerja:** Crew "Aktivitas karyawan", Central Kitchen "Operasional dapur", Head Office "Operasional kantor". Satu baris, tidak terpotong.
6. **Ikon Acuan Produksi** diganti `NotebookText`, karena topi koki kembar dengan ikon ruang kerja. Ikon menu lain tidak berubah.
7. **Hub** (`docs/panduan/design-system/index.html`): bagian ikon grup sidebar dan aturan subgrup diperbarui ke pola baru.

## Batas
- Isi menu, urutan, alamat, dan hak akses tiap peran tidak berubah. Menu yang tidak boleh dilihat tidak boleh muncul saat ciut maupun di popup.
- Pilihan buka atau ciut tetap diingat (`ssn-sidebar-aplikasi`). Jejak halaman, pencarian menu, dan menu akun tidak berubah.
- Pindah halaman tidak memuat ulang data atau membuat menu berkedip.
- Tanpa migrasi database dan tanpa pustaka baru.

## Tes
- Per peran (Owner, Manager, HRD, Finance, Purchasing, Inventory, Logistik, Crew): daftar menu sama persis dengan sebelum perubahan, terbuka maupun ciut.
- 1280x860, 1280x640, dan 360x780, terang dan gelap: menu aktif terlihat, petunjuk pudar benar, ikon ciut, tooltip, dan popup dengan mouse dan keyboard, fokus kembali setelah Escape.
- Tes lama yang membuka grup dengan klik disesuaikan karena perilakunya memang berubah; pemeriksaan hak aksesnya tidak dikurangi.

## Laporan
Berkas yang berubah, tes yang dijalankan, gambar per keadaan, dan yang belum teruji. HP asli diuji Owner.
