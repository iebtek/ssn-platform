# P82 · Antrean pesan ke agent yang sedang sibuk (cabang `codex/p82`)

**Tujuan:** pesan Orchestrator untuk agent yang sedang bekerja tidak hilang atau lupa dikirim. Tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

**Keputusan Owner (13 Des 2026):** antrean otomatis (bukan kirim ulang manual), tanpa pemeriksa di Mac di luar chat; lalu `LOCK P82`.

**Keadaan sekarang:** `siapkan-tugas.sh --lanjut` (fungsi `lanjut_tugas` di `pantau_agent.py`) gagal dengan "Sesi ... masih berjalan." dan pesannya terbuang.

## Butir (satu commit per butir)

1. **Simpan ke antrean.** `--lanjut` ke agent yang sesinya masih berjalan menyimpan pesan di berkas antrean (per agent dan cabang), mencetak satu baris jelas bahwa pesan **diantrekan, belum terkirim**, dan keluar tanpa error. Penulisan aman terhadap dua proses bersamaan (pakai pola kunci yang sudah ada).
2. **Kirim otomatis.** Begitu sesi itu selesai, pesan antrean dikirim ke sesi dan cabang yang sama, berurutan sesuai waktu masuk, masing-masing tepat sekali. Tidak boleh ada dua `codex exec resume` bersamaan untuk satu sesi, termasuk saat `tunggu-ci` sedang meneruskan CI merah. Laporan agent sebelum pesan antrean tidak boleh hilang tertimpa (Orchestrator masih harus bisa membacanya utuh).
3. **Gagal tidak diam.** Bila agent sudah dilepas, memegang cabang lain, atau pengiriman gagal: pesan **tidak** dikirim ke tugas lain, tetap tersimpan, dan pemantau mencetak alasannya supaya Orchestrator dibangunkan.
4. **Terlihat di pemeriksaan.** `cek-pm.sh` menampilkan pesan yang masih antre (agent, cabang, sejak jam berapa, baris pertama), juga bila tidak ada lagi pemantau yang hidup (mis. chat ditutup).
5. **Tes.** Di `tes_pantau_agent.py`, tanpa menjalankan Codex asli: agent sibuk, urutan dua pesan, terkirim sekali, agent dilepas atau cabang berganti, pengiriman gagal, bertabrakan dengan penerusan CI merah, dan antrean terbaca setelah pemantau mati.

## Wilayah berkas

`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P82.md`, `QA-P82.md`. Folder `../alat-pm/` yang terpasang tidak disentuh; Orchestrator memasang hasilnya setelah gabung (tulis langkah pemasangan di DEV-P82, termasuk berkas mana yang disalin).

## Di luar lingkup

Tampilan panel, pemeriksa di luar chat, penanganan chat macet, aturan izin, urutan antrean tugas, dan cara gabung.

## Dependensi

Tidak ada. Prioritas C#6 (alat PM).

## Cara uji Owner

Tidak ada yang perlu dicoba Owner. Orchestrator membuktikan lewat tes otomatis, lalu setelah dipasang mengirim satu pesan ke agent yang sedang sibuk dan melaporkan apakah pesan itu sampai.

## Selesai bila

Butir 1-5 lulus tes, DEV-P82 dan QA-P82 terisi, sudah di-push ke `codex/p82`. Laporkan jujur apa yang belum terbukti.
