# P74 · Panel Monitoring: status Backlog, To Do, dan Menunggu aba-aba

**Tujuan:** Owner bisa membedakan tugas yang belum final (Backlog) dari tugas yang sudah final dan menunggu agent (To Do), tanpa status yang artinya tumpang tindih, sehingga daftar Tugas di panel menjawab "apa yang perlu saya putuskan" dan "apa yang sedang antre" dengan jelas.

**Keputusan Owner (12 Des 2026, chat PM):** (1) "Antre" dan "Belum dikerjakan" digabung jadi satu status **To Do**; (2) status baru **Backlog** untuk tugas yang belum final; bug kecil tampungan masuk Backlog dan naik ke To Do saat Owner bilang "selesai tes" lalu dijadikan satu brief revisi; (3) status **Ditahan** tetap terpisah tetapi diganti nama jadi **Menunggu aba-aba**. Tanpa mockup: perubahan hanya label dan satu status baru, tata letak tidak berubah.

## Aturan status (hasil akhir)
| Status | Arti | Warna/ikon |
|---|---|---|
| **Backlog** (baru) | Belum final, perlu difinalkan dulu. Berasal dari (a) butir `docs/backlog.md` dan (b) kartu papan `jenis: "bug"` yang tidak punya agent, tidak `urgent`, dan belum punya `antre_sejak`. | netral, ikon daftar |
| **To Do** | Sudah final dan siap diambil agent. Gabungan status `queued` dan `todo` lama. Bila punya nomor antre, nomor itu tetap tampil seperti sekarang. | menunggu (kuning), ikon jam |
| **Menunggu aba-aba** | Dulu "Ditahan". Logika sama: judul diawali ⏸, `tunggu_aba`, atau `tahan_public`. Kolom "Menunggu siapa" tetap menampilkan Owner · Aba-aba atau Owner · ACC. | netral, ikon jeda |
Status lain tidak berubah: Berjalan, Mendesak, Menunggu Orchestrator, Menunggu Owner, Terhambat, Selesai.

## Butir dan cara uji
1. **Logika.** Di `web-runner-ci.py` (blok penentuan status sekitar baris 398-436, `URUTAN` baris 127) ubah penentuan status sesuai tabel. Butir backlog dari `docs/backlog.md` tampil sebagai baris tugas tanpa kode (tanda "–"), tanpa tautan dokumen, dengan modul dan catatan bila ada. Parser backlog yang sudah ada di `papan-tugas.py` (`baca_backlog`) boleh dipakai ulang sebagai acuan format; jangan ubah format `backlog.md`. Pemuatan backlog yang gagal tidak boleh menjatuhkan snapshot: tampilkan peringatan seperti galat sumber lain.
2. **Tampilan.** Di `runner-ci/panel.js` (`taskStatuses`, sekitar baris 100-110) ganti label dan tambah Backlog; opsi filter Status, kartu ringkasan, urutan baris, dan hitungan tab Tugas ikut. Filter hanya menampilkan satu opsi To Do dan satu opsi Menunggu aba-aba. Urutan tampil: ... Menunggu Owner, To Do, Menunggu aba-aba, Backlog, Terhambat, Selesai (sesuaikan `URUTAN`; Mendesak dan Berjalan tetap paling atas).
3. **Konsistensi.** Cari semua tempat lain yang menyebut label lama ("Antre" sebagai status tugas, "Belum dikerjakan", "Ditahan") di panel, `contoh.json`, `ringkas_pm.py`, `pantau-codex.py`, `cek-pm.sh` bila ikut membacanya, serta tes. "Antre" pada slot GitHub Actions/job CI **tidak berubah** karena itu status job, bukan status tugas.
4. **Tes.** Perbarui dan tambah tes Python (`tes_web_runner_ci.py` dan yang terkait): kartu antre dan kartu tanpa `antre_sejak` sama-sama To Do; bug tampungan jadi Backlog; bug dengan `antre_sejak` jadi To Do; bug `urgent` tetap Mendesak; butir `backlog.md` tampil sebagai Backlog; ⏸ jadi Menunggu aba-aba; sumber backlog rusak tidak menjatuhkan snapshot. Tangkapan Chrome laptop dan HP 360 px untuk tab Tugas dengan filter Status terbuka.

## Wilayah dan kriteria selesai
- Wilayah: `docs/brief/referensi-papan-tugas/**`; laporan `docs/modul/alat-pm/{DEV,QA}-P74.md` dan tangkapan di `docs/modul/alat-pm/qa-screenshot/p74/`. Jangan mengubah aplikasi, jangan memasang ke `alat-pm`, jangan menyentuh `papan.json`/`tugas-ok.json` asli, jangan membuka `data-sumber/`. PM yang memasang setelah CI hijau.
- Tes alat Python lulus, CI cabang hijau, tangkapan sesuai butir 4. Satu commit per butir. Laporkan jujur apa yang belum terbukti (mis. data live).
- Tidak ada data pribadi, nama orang, atau alamat email di tangkapan, dokumen, atau tes.

## Tambahan (Owner 12 Des)

5. **Logika dependensi.** Kartu papan menerima `menunggu_tugas` berupa daftar kode atau satu string kode. Selama ada dependensi yang belum masuk `main`, tampilkan **Terhambat** sebelum memeriksa aturan ⏸, `tunggu_aba`, dan `tahan_public`. Kolom Menunggu siapa berbunyi `Menunggu P49 digabung`. Tampilkan paling banyak tiga kode yang belum beres, pisahkan dengan koma, lalu tulis `+n` untuk sisanya. Kartu otomatis mengikuti aturan status semula begitu semua dependensi beres. Bukti gabung berasal dari daftar `prod`, status tugas Selesai, atau pemeriksaan bahwa kepala cabang tugas merupakan leluhur `origin/main`. Gunakan cabang dari metadata agent, dengan konvensi `codex/<kode-huruf-kecil>` sebagai cadangan. Kode tak dikenal tetap tercantum sebagai belum beres. Jika Git atau rujukan yang diperlukan gagal dibaca, tampilkan peringatan lokal dan pertahankan snapshot.
6. **Tes.** Uji status Terhambat dan pemulihannya ke Menunggu aba-aba atau To Do, beberapa dependensi dan batas tiga kode, kode tak dikenal, urutan status, dan kegagalan Git. Gunakan repo Git sementara untuk membuktikan pemeriksaan leluhur.
7. **Tampilan dan bukti.** Tambahkan satu kartu Terhambat karena dependensi ke data contoh. Simpan tangkapan Chrome 1280 dan 360 px, lalu perbarui DEV dan QA. Buat satu commit per butir 5–7 di `codex/p74`. PM mengisi `menunggu_tugas` pada papan asli sesudah pemasangan.
