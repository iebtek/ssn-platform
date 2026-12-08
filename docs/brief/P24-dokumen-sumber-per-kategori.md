# P24: Sumber Dokumen per kategori (link folder Drive diatur dari layar)

> Owner 9 Des 2026 (1 A, 3 A, 4 A, 5 A; subfolder: sebagian kategori punya subfolder). Cabang `codex/p24` dari `origin/main`. Mengubah `apps/` dan database. Modul HRD, menu Dokumen (Head Office). **Menunggu mockup layar pengaturan disetujui Owner sebelum agent jalan.** Koordinasi: area ini juga dipegang PM#2.
> **Tujuan:** Owner memakai folder Drive yang sudah ada tanpa merombaknya, dan mengatur sumbernya sendiri dari layar tanpa menyentuh server.

1. **Pengaturan sumber:** tombol "Sumber dokumen" (hanya Owner) di halaman Dokumen membuka dialog dengan satu isian link folder Drive per kategori (Peraturan SN, SOP Outlet, SOP CK, SOP HO, Panduan aplikasi, Template). Isian boleh kosong. Validasi bentuk `https://drive.google.com/drive/folders/<id>`; ID disimpan di tabel database (bukan rahasia). Kunci akun robot tetap rahasia Edge, tidak lewat layar.
2. **Sinkron per kategori:** kategori dokumen ditentukan dari folder sumbernya, bukan dari nama subfolder. Folder kategori yang kosong dilewati. Pengaturan lama `DOKUMEN_FOLDER_ID` (satu folder utama dengan subfolder bernama kategori) tetap jalan sebagai cadangan bila tabel pengaturan kosong.
3. **Subfolder berlapis:** dokumen di subfolder dalam folder kategori ikut terbaca, dengan batas kedalaman 4 lapis dan batas jumlah dokumen yang wajar; kategorinya ikut folder induk. Hanya Google Docs yang dibaca.
4. **Pesan yang jelas:** link tidak valid, folder belum dibagikan ke akun robot (Pelihat), atau folder tidak ditemukan ditampilkan per kategori dengan bahasa awam. Satu aksi = satu pesan. Riwayat perubahan sumber dicatat (siapa, kapan).
5. **Aturan UI tetap 2:** tabel Dokumen tetap tabel bersama; tidak ada pesan hijau ganda.
6. **Tes:** SQL (hanya Owner yang bisa mengubah sumber, validasi link), tes fungsi sinkron memakai fixture (kategori ikut folder induk, subfolder, batas kedalaman), Playwright 360 dan 1280. Jangan melemahkan tes lama.
7. Tulis `docs/modul/hrd/DEV-P24.md` dan `QA-P24.md`. Commit dan push cabang.
