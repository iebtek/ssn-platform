# P85 · Diagnosis akses Staging P83

**Tujuan:** melacak penolakan HTTP 403 pada tahap `Storage P83 / Management API` tanpa mengisi atau menghapus data dan tanpa memperluas izin. Perbaiki hanya kesalahan teknis klien yang terbukti.

**LOCK P85 · Owner 13 Des 2026:** publikasi brief ke GitHub, penugasan C#1, perbaikan teknis dan satu diagnosis baca saja di Staging oleh Orchestrator sesudah CI dan tinjauan lolos. Tidak ada persetujuan mengubah izin, mengganti kredensial, mengulang pengisian, atau mengakses Production. Izin `isi` satu kali telah dipakai.

## Fakta dan acuan

- Pada `main` versi `9af4a64c`, pemeriksaan DB saja #49129558918 sukses, sedangkan pengisian #49131402144 gagal sebelum unggah maupun penulisan DB. HTTP 403 saja tidak menunjukkan penyebab pasti. Tes lokal P83 memakai respons tiruan pada bagian ini.
- Baca `docs/brief/P83-data-contoh-staging.md`, `.github/workflows/data-contoh-staging.yml`, `scripts/data-contoh/` dan fungsi terkait di `scripts/finance/pasang-wallet-staging.py`. Jangan ubah Wallet. Acuan resmi: [izin akses](https://supabase.com/docs/guides/platform/personal-access-tokens) dan [GET kunci proyek](https://supabase.com/docs/reference/api/v1-get-project-api-keys). Jangan menganggap izin lihat metadata proyek sama dengan izin melihat rahasia.

## Lingkup (satu commit per butir)

1. Audit kontrak permintaan P83 terhadap dokumentasi. Bila ada cacat klien yang dapat dibuktikan, perbaiki secara terbatas di P83 dan uji regresi. Jika tak terbukti, jangan menebak atau mengganti jalur akses. Pisahkan kegagalan HTTP, respons tidak sesuai, dan kekurangan konfigurasi dengan pesan tetap yang aman. Pertahankan batasan pemakaian kredensial P83.
2. Tambahkan aksi manual `diagnosis` yang benar-benar terpisah dari `cek`, `isi` dan `hapus` pada workflow Staging tersebut. Aksi bawaan tetap `cek`. Diagnosis hanya memakai akses Management API yang sudah tersedia. Batasi env langkah diagnosis: tidak menerima koneksi DB, sertifikat DB atau kredensial Storage. GitHub Actions dari `refs/heads/main` saja, wajib cocok dengan ref Staging di repo sebelum permintaan. Hanya GET HTTPS ke host resmi, tanpa redirect, timeout terbatas, tanpa retry otomatis. Cek akses metadata proyek spesifik dan izin daftar metadata kunci proyek dengan `reveal=false` saja. Jangan minta atau gunakan nilai kunci apa pun; abaikan isi respons sukses tanpa membaca/menyimpan body. Tidak boleh `reveal=true` pada diagnosis. Jika kontrak tidak memungkinkan pemeriksaan aman, hentikan bagian itu dan laporkan keterbatasannya. Tidak ada akses proyek lain, daftar organisasi, DB, Storage, unggah/hapus/isi, jalur cadangan, perluasan izin, atau upaya mengakali penolakan. Jangan meneruskan opsi izin dampak ke diagnosis. Jangan mengubah perilaku tiga aksi lama. Jangan menyimpulkan izin membuka rahasia dari izin metadata atau menganggap 403 pada satu endpoint membuktikan endpoint lain juga ditolak.
3. Repo dan semua log publik. Keluaran diagnosis hanya nama tahap statis, kode HTTP numerik tervalidasi dan kategori aman dari daftar terbatas. Jangan keluarkan nilai input, URL, ref, identitas, kredensial, header, body mentah, pesan server bebas, traceback, berkas, artefak atau nilai ke langkah lain. Bila tidak dapat dibedakan, tulis penyebab belum diketahui. Pastikan kegagalan tidak dilaporkan sebagai sukses penuh. Tes positif dan negatif dengan transport tiruan, termasuk 401/403/429/5xx, kegagalan jaringan, redirect, ref salah, non-main, akses kosong, respons berisi penanda rahasia sintetis, dan bukti tidak ada panggilan tulis, pembacaan isi sukses, permintaan membuka rahasia atau koneksi DB/Storage. Tes harus berjalan di CI cabang tanpa akses sungguhan. Sertakan regresi aksi lama dan cek workflow.

## Batas dan kriteria selesai

- Agent hanya bekerja lokal dengan data sintetis, commit dan push `codex/p85`. Tidak memicu workflow manual, tidak membuka akun/rahasia atau terhubung ke Staging/Prod. Jangan menyunting aplikasi, migrasi, aturan bisnis, izin pengguna, maupun data. Bila akses baru diperlukan, berhenti dan laporkan, bukan menambahnya.
- Tulis `docs/modul/hrd/DEV-P85.md` dan `QA-P85.md`: bukti, hasil tes, batas kesimpulan tiap status, dampak perubahan, dan kebutuhan keputusan yang tersisa. CI hijau; Orchestrator meninjau perubahan sebelum gabung.

## Cara uji Owner

Tidak ada uji layar. Setelah gabung, hanya Orchestrator menjalankan `diagnosis` satu kali dari `main` dan memeriksa hasil aman. Jika perlu mengubah akses atau mengisi contoh, minta izin Owner terpisah. Tidak mengirim rahasia di chat.
