# DEV-P170 · Gerak halus dan dropdown resep

## Hasil perubahan

- Menu samping desktop memakai **satu pohon DOM** (`<nav className="ssn-sidebar-nav">`) yang berubah bentuk lewat CSS tanpa mengurutkan ulang DOM. Lebar panel, baris menu, judul kelompok, kartu ruang kerja, lebar dan tinggi logo, serta kaki menu bergerak dalam 280 ms dengan kurva `cubic-bezier(.4,0,.2,1)`.
- Tulisan menu, teks kartu ruang kerja, chevron subgrup (`.ssn-subgrup::after`), dan kaki menu memudar selama 90 ms saat menciut, lalu muncul kembali setelah jeda 90 ms selama 170 ms saat melebar. Judul kelompok memudar menjadi garis pemisah 32 px saat ciut, kecuali kelompok beranda.
- `SubgrupMenu` di `apps/web/app/gaya/menu-ciut.tsx` menangani daftar inline saat lebar dan popover/tooltip saat ciut. State popover direset saat status ciut atau ruang kerja berubah lewat `usePanelSubgrup(ciut, space.slug)`.
- Logo memakai `alt=""` dan tanpa `data-logo` pada varian nonaktif agar tidak terbaca ganda oleh pembaca layar maupun tes. Laci HP hanya merender satu logo (`!isMobile`).
- Kaki menu (`apps/web/app/_kerangka/workspace-shell.tsx` dan `apps/web/app/gaya/workspace-shell.tsx`) memakai kelas `ssn-sidebar-copy` agar ikut memudar saat menciut tanpa melompat lewat `sr-only`/`hidden`.
- `apps/web/app/gaya/navigation.tsx` memakai `LabelGrup` agar teks judul kelompok hanya terpasang saat melebar atau sedang memudar keluar (`getAnimations()`), sehingga tetap satu pohon dengan transisi 90 ms / 170 ms (`@starting-style`) dan tidak tertinggal di DOM saat ciut.
- `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx` menjaga kolom rincian tetap terpasang sampai transisi tutup selesai (`useLayoutEffect` dan `getAnimations()`), lalu melepasnya. Selama menutup, sel rincian diberi `aria-hidden`. Garis pemisah kelompok badan tabel dihitung dari `kolomTampak` sehingga tetap ada saat rincian tertutup. Lebar `Min`, `Awal`, `Akhir` tetap `80 px` (`w-20 min-w-20`), kolom angka grup (`Total`) tetap `96 px` (`w-24 min-w-24`), dan subkolom rincian memakai `112 px` (`w-28 min-w-28`) agar tampilan tertutup tetap muat di 1280 px tanpa geser samping.
- Kerangka muat (`KerangkaMuat`) di Inventori CK dan Outlet menyaring subkolom rincian sehingga hanya menampilkan kolom utama saat memuat.
- `prefers-reduced-motion: reduce` mematikan semua transisi pada `.ssn-sidebar-motion`, turunannya, `*::after`, `.p170-kolom`, dan `.ssn-subgrup::after`.
- Select kosong pada `Pilihan` memiliki satu item pesan nonaktif agar popup tetap dapat dibuka. Produk Utama, Produk Ekstra, dan Master Resep memakai `PenyuntingResep`. Produk Paket memakai pemilih isi paket sendiri.
- Design Hub tidak lagi menyebut gerak menu sebagai "menunggu dipasang".
- `tests/p170-gerak-halus.spec.ts` membekukan transisi CSS di 140 ms (`ambilTengah`) untuk mengukur panel, lebar/tinggi logo, kartu ruang kerja, baris menu, judul kelompok, kaki menu, serta kolom Faktur Inventori CK dan Outlet saat buka/tutup, memeriksa satu `<nav>`, `data-baris-uji` tetap, sisa ruang bawah nav ciut (`<= 8 px`), lebar tetap `Min`/`Awal`/`Akhir`/`Total`, dan `prefers-reduced-motion: reduce`.

## Berkas dan pola yang ditiru

- Animasi menu mengikuti panel Usulan pada `docs/panduan/design-system/menu-samping-gerak.html` dan `animasi-transisi.html`.
- Animasi kolom diterapkan di `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx`, komponen tabel bersama yang dipakai halaman Inventori Stok CK dan Outlet.
- Penantian animasi pada tes menu mengikuti pola `getAnimations().map((animasi) => animasi.finished)` yang sudah ada di tes P137/P165/P166.

## Commit

- `9db7bf50` fix(P170): tampilkan dropdown resep kosong
- `bcd649da` feat(P170): gerakkan kolom rincian stok
- `bfae14e7` feat(P170): haluskan gerak menu samping
- `2727d873` docs(P170): perbarui status animasi design hub
- `1112e972` test(P170): tunggu transisi menu selesai
- `e47c0793` fix(P170): silang menu desktop saat menciut
- `891c89b9` fix(P170): jaga tata letak akhir dan ukur gerak di browser
- `016b579f` docs(P170): catat pengukuran dan bukti browser lokal
- `26251dd9` Merge remote-tracking branch 'origin/main' into codex/p170 (membawa P172 `91a988e3`)
- Commit Koreksi 2 pada push ini menggabungkan perbaikan satu pohon menu, aksesibilitas kolom rincian, logo nonaktif, lebar tetap Inventori, kerangka muat, tes tengah gerak, tangkapan, dan pembaruan DEV/QA.

## Catatan

Koreksi 2 memakai Supabase lokal `SSN_JALUR=5` dan pintasan `pnpm` sementara di `/tmp/p170-bin` yang menjalankan binari repo. Data produk dan stok di tes P170 memakai fixture Playwright. `pnpm` tidak ada di PATH sehingga typecheck dan tes unit dijalankan langsung di paket terkait. Impor `MenuGroup` yang tidak terpakai di `navigation.tsx` ikut dibersihkan.

## Sisa untuk PM

- Penyebab keluhan dropdown resep berisi di Staging belum terbukti karena reproduksi lokal pada 1280, 1000, dan 360 px tetap terbuka normal.
- Tangkapan akhir menu samping dibanding `8b9b0944` masih memiliki beda piksel tipis antialiasing dan 2 piksel `maxD=6-7` di ikon bawah `ck-ciut.png` (rincian di `QA-P170.md`).

## Perbaikan CI 52013837409

Tes P167 yang memeriksa antrean tersimpan saat data Absen ditolak menyimulasikan koneksi putus untuk pengiriman ulang `hrd_catat_absen`. Ini mengikuti pola tes P46 untuk RPC putus saat online dan menjaga entri IndexedDB yang sengaja disiapkan untuk asersi judul dan tautan pengumuman.

## Koreksi 3 · Butir 1

`PenyuntingResep` kini membedakan sumber kosong dari semua sumber sudah terpilih. Bahan aktif tetap memakai pesan `Belum ada bahan baku. Tambah di menu Bahan Baku.`, sedangkan bahan aktif yang seluruhnya sudah ada di resep memakai `Semua bahan baku sudah ditambahkan`. Master Resep memakai pasangan pesan yang sama, yaitu `Belum ada Master Resep.` atau `Semua Master Resep sudah ditambahkan`. Perubahan ini mencakup pemakai `PenyuntingResep` di Produk Utama, Produk Ekstra, dan Master Resep. Tes P170 menambahkan bahan dan Master Resep lalu memeriksa pesan disabled pada dropdown berikutnya.

## Koreksi 3 · Butir 2

Daftar inline subkelompok memakai wrapper `.ssn-subgrup-daftar` dengan transisi `grid-template-rows` 280 ms dan kurva sidebar yang sama. Saat ciut, wrapper tetap terpasang sampai transisi selesai lalu dilepas. Saat lebar, wrapper dipasang sebelum transisi buka. Wrapper tertutup memakai `aria-hidden` dan `inert`, sehingga tautan di dalamnya tidak bisa difokus. Popover saat ciut tetap dirender melalui `PopoverContent` yang sama.

## Koreksi 4 · Butir 1

Item grid `.ssn-subgrup-daftar` sekarang hanya `min-h-0 overflow-hidden`. Margin, padding, dan border berada pada elemen anak di dalam item grid, sehingga baris tertutup benar-benar setinggi 0 tanpa garis kiri. Pola ini berlaku untuk menu lebar dan laci HP.

## Koreksi 4 · Butir 2

Asersi tes gerak subkelompok kini menunggu dan mewajibkan wrapper `Gaji` benar-benar dilepas setelah transisi, bukan hanya menerima jumlah wrapper paling banyak satu.

## Koreksi 5 · Butir 2

Saat subkelompok terbuka, item grid membolehkan overflow terlihat agar outline fokus keyboard tautan tidak terpotong. Saat tertutup, overflow tetap tersembunyi sehingga tinggi tetap 0 dan tidak mengembalikan celah.

## Koreksi 5 · Butir 1

Pengukuran `SidebarInset` kini dilakukan dalam satu `page.evaluate`: klik tombol, force reflow, ambil semua `CSSTransition` dari `document.getAnimations()`, jeda semuanya pada 0 ms, ukur tepi `<main>`, lalu selesaikan animasi. Pengukuran lain di `p170-gerak-halus.spec.ts` hanya mengukur animasi descendant wrapper menu atau tabelnya sendiri dan tidak bergantung pada spacer sibling.

## Koreksi 4 · Butir 3

Asersi tepi `SidebarInset` menjeda `CSSTransition` pada 0 ms sebelum mengukur posisi, lalu menyelesaikan animasi. Ini menjaga pengukuran deterministik dan tetap mendeteksi loncatan margin saat transisi tidak ada.

## Koreksi 3 · Butir 3

`SidebarInset` dipakai oleh dua `WorkspaceShell` aplikasi. Kelas `.ssn-sidebar-inset` menambahkan transisi margin 280 ms dengan kurva sidebar yang sama. Aturan reduced motion mematikan transisi itu.
