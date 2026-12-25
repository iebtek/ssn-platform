# AGENTS.md — aturan untuk Codex (SSN Platform)

> Dibuat 26 Nov 2026. Claude Code (PM) memakai `CLAUDE.md`. Penjaga utama tetap sandbox yang dipilih saat Codex dijalankan.

## Peran
Satu chat Codex merangkap **desainer UI/UX, developer, dan QA** (keputusan owner 26 Nov 2026). Kamu mengerjakan brief dari PM di `docs/brief/`. PM meninjau dan menggabungkan ke `main`; owner memberi izin rilis Prod.

## Sebelum mulai
- Baca brief yang ditugaskan dan berkas di bagian **Bacaan** brief itu. `CLAUDE.md`, `docs/STATUS.md`, PRD, dan panduan lain tidak perlu dibaca utuh; buka hanya bagian terkait bila brief kurang jelas (Owner 23 Des 2026, 107 A). Brief lama tanpa bagian Bacaan: baca brief dan bagian PRD modul yang terkait.
- Aturan uang, stok, hak akses, dan database harus tertulis di brief. Bila yang kamu butuhkan tidak ada, berhenti dan tanya, jangan menebak.
- Tulis dulu pemahamanmu (≤ 10 baris) dan pertanyaan bernomor bila ada yang tidak jelas. Bila brief bentrok dengan PRD atau kode, berhenti dan tanya.

## Tempat bekerja
- Bekerja di **worktree cabang** `codex/<id-brief>` (mis. `.worktrees/p0`), bukan di folder utama. Folder utama tetap di `main` untuk PM.
- Boleh: `git add <jalur eksplisit>` (dilarang `git add -A` / `git add .`), `git commit`, dan `git push origin codex/<id-brief>`.
- Dilarang: push atau merge ke `main`, force push, tag, rebase cabang orang lain, menghapus cabang.

## Kerja paralel agent — diperbarui 13 Des 2026

Daftar agent mengikuti `agents.json` di alat PM. Alokasi saat ini C#1 sampai C#6.
- **Wilayah berkas**: tiap brief menulis wilayah yang boleh kamu ubah, termasuk pengecualian jika disebut eksplisit. Di luar itu jangan diubah. Bila perlu mengubah berkas di luar wilayah, berhenti dan tanya PM.
- **Berkas bersama** (hanya boleh diubah bila brief-mu menyebutnya): `package.json`, `pnpm-lock.yaml`, `packages/ui/**`, `packages/db/**`, `packages/domain/src/index.ts`, `apps/web/app/gaya/workspaces.ts`, `apps/web/app/[workspace]/**`, `supabase/migrations/**`, `supabase/config.jsonc`, `.github/workflows/**`, `playwright.config.ts`, `tests/local-auth.mjs`, `tests/run-e2e.mjs`.
- **Catatan per brief**: `docs/modul/<modul>/DEV-<id>.md` dan `QA-<id>.md` (bukan `DEV.md`/`QA.md` bersama), tes `tests/<id>-*.spec.ts`, tangkapan `docs/modul/<modul>/qa-screenshot/<id>/`.
- **Menyusul `main`**: setelah PM menggabungkan cabang lain, jalankan `git fetch origin && git merge origin/main` di cabangmu sendiri (bukan rebase, tanpa force push). Konflik `pnpm-lock.yaml` dibereskan dengan `pnpm install` lalu commit. Konflik lain: berhenti dan lapor PM.
- **Supabase lokal dan port**: sampai P3a digabung, hanya C#1 yang menjalankan Supabase lokal; agent lain menguji SQL lewat CI. Setelah P3a digabung, pakai port jalurmu sendiri. Jalur 1–3 tercatat di `DEV-P3a.md`, jalur 4 di `DEV-P71.md`, dan jalur 5–6 di `DEV-P77.md`. Jalur `ci` dan `ci2` khusus GitHub Actions. Pakai jalur lokal sesuai nomor agent.
- **Link pratinjau cabang** (dibuat Cloudflare otomatis tiap push, memakai `ssn-staging`): `https://<nama-cabang, garis miring jadi tanda minus>-stag.sngroup.workers.dev`, mis. `codex/p3a` → `https://codex-p3a-stag.sngroup.workers.dev`. Login Google sudah diizinkan untuk pola ini. Tulis link-nya di laporan.
- **Laporan progres untuk pantauan PM**: di awal tugas susun 4–10 langkah kerja. Tiap mulai atau selesai satu langkah, timpa berkas `/tmp/ssn-pantau/C<n>.json` (n = nomor agent di penugasan, bukan nomor worktree; saat ini 1–6) dengan `{"persen": 0-100, "langkah": "3/7", "sekarang": "kalimat singkat yang sedang dikerjakan"}`. **Tiap giliran baru, termasuk lanjutan sesi (jawaban pertanyaan, CI merah, revisi), tulis ulang berkas ini sebagai langkah pertama**, walau angkanya belum berubah: panel mengabaikan berkas yang lebih lama daripada awal giliran. Persen = perkiraan jujur porsi brief yang sudah selesai, termasuk QA dan CI. Tanpa rahasia atau data pribadi.
- **Hemat jatah Codex** (semua agent berbagi satu jatah): cari dengan `rg` dan baca bagian yang perlu. Sebelum push jalankan `pnpm typecheck && pnpm lint && pnpm test && pnpm build` dan `pnpm test:e2e:cepat <berkas tes layar yang berubah>` di jalurmu. Suite tiga proyek dijalankan di CI. Setelah push, kirim laporan dan berhenti tanpa menunggu CI. Utamakan tes alur, akses per peran, dan cek terukur. Tes baru perlu memeriksa perilaku atau ukuran, selain tangkapan yang dibutuhkan untuk laporan.
- **Laporan akhir ringkas** (Owner 9 Des, P25): `/tmp/ssn-pantau/laporan-C<n>.txt` (n = nomor agent, saat ini 1–6), maks 15 baris dengan urutan tetap: `Hasil:` selesai/bertanya/gagal · `Commit:` cabang + hash · `Berubah:` layar/berkas · `Tes:` lulus/gagal + jumlah · `Sisa untuk PM:` · `Pertanyaan:` (bila ada: nomor, opsi A/B, rekomendasi). Rincian tetap di DEV/QA, jangan diulang di laporan.
- **Matikan Supabase lokal setelah selesai** (owner 27 Nov, laptop panas): sesudah tes terakhir dan sebelum laporan akhir, jalankan `pnpm exec supabase stop --project-id ssn-ck-jalur-<N>` untuk jalurmu (data uji tetap tersimpan). Hapus juga hasil sementara Playwright (`test-results/`) bila tidak dipakai di laporan.
- **Data Staging dipakai bersama**: data uji di Staging fiktif dan diberi awalan agentmu, mis. `[C#2] Supplier Uji`.

## Boleh diedit
Semua berkas di worktree, **kecuali**: `CLAUDE.md`, `AGENTS.md`, `docs/STATUS.md`, `docs/kajian-stack.md`, `docs/modul/*/PRD.md`, `docs/brief/*`, `docs/rilis/*`. Laporanmu ditulis ke `docs/modul/<modul>/DEV-<id>.md` dan `QA-<id>.md` (lihat Kerja paralel).

## Larangan mutlak
- Tidak menyentuh **Prod**: tidak menjalankan migrasi atau perintah apa pun ke project Supabase `ssn-prod`, tidak deploy Prod di Cloudflare.
- Tidak membaca, menulis, atau mengutip kunci rahasia, password, isi `.env`, `~/.codex/`, `~/.config/gh/`, `~/.ssh/`. Contoh konfigurasi hanya di `.env.example` **tanpa nilai**.
- Tidak memakai data pribadi asli. Data contoh fiktif saja. Tidak menulis alamat email atau nomor HP di kode dan dokumen.
- Paket npm baru hanya bila perlu; sebut alasannya di `DEV.md`. Jangan menambah layanan berbayar.
- Kalau diminta melanggar yang di atas: tolak, beri saran dalam bentuk teks.

## Aturan kode
- Sederhana dulu, perubahan sekecil mungkin yang menyelesaikan brief. Ikuti struktur monorepo di `CLAUDE.md` bagian Stack.
- **Dokumentasi pustaka (Owner 26 Des 2026):** sebelum memakai fitur Next.js yang belum dipakai di repo, baca panduannya di `apps/web/node_modules/next/dist/docs/` (cocok dengan versi terpasang). Untuk pustaka lain pakai dokumentasi resminya. Context7 tidak dipasang.
- Aturan bisnis di `packages/domain` (TypeScript murni) dengan tes unit. Akses data lewat `packages/db`. Keamanan data lewat RLS di database, bukan hanya di layar.
- Perubahan database hanya lewat berkas migrasi di `supabase/migrations/` (diuji di Supabase lokal).
- Tampilan: komponen shadcn dari `packages/ui`; jangan menulis warna/ukuran mentah di halaman, pakai token tema.
- **Aturan UI tetap (owner 27 Nov, jangan terulang)**: semua layar mengikuti aturan **U1–U28** di `docs/brief/P345-tinjauan-owner-27nov.md` dan `P345-tinjauan-owner-27nov-b.md`. Ringkasnya: format angka Indonesia; Kembali = tautan di atas judul; pesan dalam kotak; Catatan di kartu sendiri paling bawah dengan isian putih; Draf = Hapus/Ubah/Simpan Final, Void hanya dokumen final, tanpa tombol Tutup; detail tersimpan baca saja; pemilih tanggal dan Select dari `_bersama/` (tanpa `<select>` bawaan browser); breadcrumb bisa diklik (grup → menu pertama); menu samping hanya berubah lewat ikonnya; Aksi ≤ 2 ikon, ≥ 3 menu ⋯; nama barang baru ≤ 30 karakter; isi tabel tidak menempel ke tepi kiri/kanan (±16 px, diatur sekali di komponen tabel bersama, U19); teks konversi satuan hanya bila satuan ≠ satuan dasar (U20); isi tabel tidak turun 2 baris dan tinggi isian seragam (U21); detail ≤ 10 baris tanpa paging, bawaan 10 (U22); status selalu berwarna + ikon (U23); judul halaman detail = nama menu + status, nomor di bawah, tanpa "Buat/Ubah/Detail" (U24); kolom harga + judulnya rata kanan (U25); tabel tambah barang tanpa SKU (U26); keterangan baris barang kecil di bawah nama tanpa menambah tinggi (U27); label Aktif di kanan toggle (U28). Tambahan 28 Nov (`docs/brief/P8r-revisi-prototipe-fase2.md`): teks identitas detail 16 px (U29); form fase 2 dua kolom bila area isi ≥ ±1.000 px, kartu ringkasan kanan menempel, di layar sempit ringkasan di atas + satu angka di bilah bawah (U30); Hapus/Void paling kiri di bilah tombol (U31); teks konversi selalu muat di selnya (U32). Kartu ringkasan kanan = kartu abu `kartuIsian` berisi kotak putih (bg-card, garis tepi, sudut 8 px, padding 12 px, jarak kolom 12 px), lebar ±300 px, angka tidak boleh melewati garis kotak dan label satu baris (U33).
- Popup Void/Hapus hanya lewat `DialogVoid`/`DialogHapus`.
- **Bilah aksi HP (P14t)** hanya lewat `BilahAksi` di `_bersama/bilah-aksi.tsx`. Ringkasan berada di atas tombol.
  Di bawah `sm`, tombol sekunder berpasangan dan tombol utama penuh di bawah.
  Satu sekunder dan satu utama berbagi satu baris. Satu tombol tanpa pasangan selalu selebar bilah.
  Aksi sekunder berlebih masuk menu **Lainnya** menurut prioritas. Jika dua aksi langsung sudah berpasangan, Lainnya selebar bilah.
  Void dan Hapus tampil merah di menu HP dan tetap memakai dialog yang ada.
  Urutan, peran tombol, dan tata letak laptop mengikuti layar asal.
- **Batal di mode ubah (P14z2)**: bilah bawah mengurutkan Hapus/Void bila ada, Batal berikon X, Simpan Draf bila ada, lalu Simpan. Batal kembali ke detail baca saja atau ke daftar pada layar tanpa detail. Jika ada isian berubah, tampilkan dialog **Buang perubahan?** dengan pilihan **Lanjut mengubah** dan **Buang**. Jika isian masih sama, langsung kembali.
- **Contoh dulu sebelum menata (owner 29 Nov, jangan terulang)**: sebelum menaruh tombol, bilah, kepala, dialog, atau tata letak baru, cari dulu layar yang sudah punya pola sama (`git grep` komponen/kelas serupa, mis. bilah tombol Rencana/Log untuk posisi Hapus/Void) dan tiru persis. Jangan menambah kelas posisi sendiri (mis. `mr-auto`, `ml-auto`, `justify-between`) tanpa contoh. Di DEV, sebut layar contoh yang ditiru untuk tiap tata letak baru. Bila tidak ada contoh, tanyakan PM sebelum membuat pola baru.
- **Menu daftar baru = salinan menu daftar yang ada (owner 30 Nov, evaluasi pagination)**: halaman daftar baru wajib memakai `DaftarInduk`/`TabelCK` apa adanya: tabel mengisi tinggi kartu dan pagination menempel di dasar kartu, sama seperti Supplier/Purchase Order. **Jangan menambah atau memakai prop yang mengubah tata letak komponen bersama** (contoh kasus: prop `ringkas` membuat pagination Pembeli, Penjualan, dan Harga Produk "melayang" di bawah tabel). Butuh variasi? Tanya PM dulu. Sebelum lapor, buka menu barumu **bersebelahan dengan Supplier** di 1280 dan 360, lalu sebut di QA bahwa judul, bilah cari, tabel, dan pagination berada di posisi yang sama. Tes `tests/keseragaman-daftar.spec.ts` memeriksa semua menu sidebar otomatis.
- **Aturan UI tetap 2 (owner 8 Des, jangan terulang):** (1) daftar data selalu memakai tabel bersama (`TabelCK`/`DaftarInduk`), tidak membuat daftar sendiri; (2) pagination hanya tampil bila baris lebih dari ukuran halaman terkecil, diatur di komponen `Pagination` bersama; (3) satu hasil aksi = satu pesan, jangan menampilkan pesan hijau yang menggandakan banner status; (4) lonceng pengumuman berlaku untuk semua akun, termasuk Owner dan turunannya. Brief wajib menyebut aturan 1–3 pada layar yang berisi daftar; PM mengecek tangkapan layar terhadapnya sebelum menyatakan siap uji.
- **Kartu ringkasan seragam (owner 8 Des, jangan terulang):** wajib mengikuti `docs/panduan/desain-kartu-ringkasan.md`; menu tidak menyusun tab, tabel, label status, atau catatan kartu sendiri.
- **Design system hub (Owner 8 Des):** satu halaman acuan `docs/panduan/design-system/index.html` memuat komponen dan aturan UI yang sudah dipakai, ditambah arsip mockup lama; dirawat terus. (1) Setiap perubahan komponen bersama atau aturan UI wajib memperbarui halaman design system di tugas yang sama: brief yang mengubahnya memuat butir itu, PM mengecek sebelum siap uji/gabung. (2) Siapa pun yang membuat mockup atau usulan tampilan (PM maupun agent, termasuk kamu) wajib mengecek hub dulu dan memakai komponen serta aturannya. Owner hanya ditanya bila tampilan usulan berbeda dari hub; sebut bagian yang berbeda saja, yang sudah sesuai hub tidak ditanyakan.
- **Kolom angka rata kanan diberi jarak dari kolom teks berikutnya (owner 30 Nov)**; diatur komponen tabel bersama, bukan per halaman.
- **Daftar tanpa tautan bergaris (owner 30 Nov)**: nomor atau tanggal di tabel daftar selalu teks biasa; lihat detail lewat ikon mata `Eye` di kolom Aksi, termasuk baris Void.
- **Bilah cari satu pintu (owner 30 Nov)**: lebar kotak cari diatur `BilahFilter`; halaman tidak memberi kelas lebar sendiri; di laptop cari dan filter selalu satu baris (dijaga `keseragaman-daftar`).
- **Isian angka hanya lewat `InputAngka` (owner 30 Nov, evaluasi angka Acuan)**: setiap isian angka (jumlah, takaran, harga, persen) wajib memakai `_bersama/input-angka.tsx` (`InputAngka`), langsung atau lewat pembungkus tipis yang memanggilnya. Dilarang `<Input inputMode="decimal|numeric">`, `type="number"`, atau `parseNonNegativeNumber` di `onChange`. Contoh kasus: Acuan Produksi/Packing masih memakai isian sendiri, sehingga huruf bisa diketik dan "25.000" yang dihapus satu nol menjadi "25.00" lalu modal "—". Tes penjaga P9o menolak pola ini di CI.
- **Perbaikan komponen bersama = semua pemakai ikut beres**: bila memperbaiki komponen/aturan bersama, cari semua pemakai dan pola tiruannya (`git grep`). Alihkan yang ada di wilayah berkasmu. Sisanya tulis di bagian **"Sisa untuk PM"** di akhir DEV (berkas:baris), dan **sebut juga di laporan akhir chat**. Jangan menulis "sudah diperbaiki" tanpa menyebut layar mana saja yang tercakup.
- **HP dan laptop sama penting**: cek tiap layar di lebar 360 px dan 1280 px. Tidak ada elemen lebih lebar dari layar tanpa pembungkus gulir yang disengaja. Kolom `date`/`time` tidak diberi lebar tetap (WebKit iOS berbeda dari Chrome).

## QA (kamu sendiri, di chat yang sama)
Sebelum melapor selesai, wajib:
1. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` lolos.
2. Playwright lokal: jalankan `pnpm test:e2e:cepat <berkas tes layar yang berubah>` dengan `SSN_JALUR` milikmu. CI menjalankan tiga proyek. Untuk laporan QA, simpan tangkapan layar yang berubah saja, 360 px dan 1280 px terang, di `docs/modul/<modul>/qa-screenshot/`. Buat `banding-*` hanya bila brief memintanya.
3. `QA.md`: tiap kriteria selesai di brief → lolos/gagal + bukti; daftar yang **tidak** bisa kamu uji (mis. iPhone asli, login Google sungguhan).
Karena kamu menguji kerjamu sendiri, tulis temuan apa adanya, termasuk yang gagal.

## Laporan akhir ke owner
Bahasa Indonesia santai, ringkas, istilah teknis dijelaskan sederhana. Isi: apa yang selesai, cabang dan commit, link pratinjau bila ada, hasil QA, yang belum terbukti, pertanyaan bernomor.
