
# Backlog — ide yang ditunda Owner

Setiap kali Owner bilang "nanti aja", PM menambahkan satu baris di sini. Papan tugas (`alat-pm/papan-tugas.py`) membaca tabel ini. Saat agent menganggur dan tidak ada tugas lain, PM mengusulkan dari daftar ini. Butir yang diambil ke To Do dihapus dari tabel.

Format kolom: Judul | Modul | Jenis (ide/bug) | Tanggal | Catatan.

| Judul | Modul | Jenis | Tanggal | Catatan |
|---|---|---|---|---|
| Kebijakan pemeriksaan atribut dan denda | HRD | ide | 2026-12-13 | Owner Alur 3: pembahasan aturan atribut, bukti, dan dampak ke gaji ditunda. Permintaan sekarang: sembunyikan fitur lintas modul, tanpa menghapus riwayat. Jangan aktifkan kembali tanpa keputusan Owner. |
| Audit & rekam kinerja tim | Semua | ide | 2026-11-29 | Riwayat perubahan, catatan tidak bisa dihapus, kinerja tim Inventory/HO. Ditunda Owner 30 Nov. |
| Riwayat Harga Jual | CK | ide | 2026-11-30 | DEV-P11e, ikut bahasan audit. |
| Tulisan login Google "to continue to …supabase.co" | Platform | ide | 2026-11-29 | Owner 2 C: biarkan dulu. Opsi verifikasi merek Google atau domain kustom. |
| Daftar Acuan Packing ±241 permintaan | CK | ide | 2026-12-02 | Temuan P12j, Owner 1 B: dinilai dari pengalaman tim. |
| HRD M2 Pengajuan | HRD | ide | 2026-12-06 | PRD belum ada; sumber `docs/modul/hrd/peta-migrasi.md`. |
| Wallet: tes nyata kedua + persiapan Prod | Finance | tugas | 2026-12-07 | Owner 7 Des: ditahan, dikerjakan bersamaan saat naik ke Prod. Isi: (1) tes nyata Staging untuk format catatan BUG-8 dan metode Transfer (pasang, tahan, nyalakan lewat `!`, Owner tempel token, bayar Faktur TES Rp1.000, matikan; jangan `pulihkan`, 2 pembayaran uji lama tetap tertahan); (2) brief C#3: deploy `wallet-kirim` di `prod.yml` dan alat aktivasi Wallet untuk Prod; (3) rilis note Finance v1.2 (Prod terkunci sejak 3 Des, rilis dengan Wallet mati dulu); (4) uji Wallet asli P44 (bayar, batal, hapus catatan, bayar ulang) sesuai `docs/modul/finance/QA-P44.md` bagian "Uji Owner di Staging". Owner 11 Des 1 B: ditunda, uji tampilan P44 dulu. |
| Mesin tambahan untuk runner CI | Platform | ide | 2026-12-08 | Owner 1 A: tunggu P21g digabung dan CI terlihat. Bila masih sering ulang: beli Mac mini M4 16 GB (±Rp10 jt, CI tanpa perubahan); cek harga/model terbaru saat itu. VPS (panduan `docs/panduan-vps-runner.md`, brief P21j) hanya cadangan. |
| Bilah navigasi hub di halaman Kartu ringkasan lama | Design system | ide | 2026-12-08 | Owner 1 B: biarkan; tambahkan saat halaman `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html` dirombak. |
| Gaji HO + monitoring KPI | HRD | ide | 2026-12-10 | Owner 10 Des (review mockup M4–M6): layar Gaji HO (skema Tetap/Akumulasi, jam tugas, tunjangan KPI) dikeluarkan dari M5, dibahas sprint berikutnya bersama monitoring KPI (M7). Acuan: mockup-hrd-v3-m4-m6.html layar Gaji HO, `docs/modul/hrd/referensi-review-m4/owner-187.png`. |
| Teks petunjuk kotak cari aplikasi | UI | ide | 2026-12-11 | Owner 11 Des (keputusan 117, 2 B): teks seperti "Cari nomor, supplier, atau…" di Laporan Pembayaran/PO dibiarkan dulu; cek terpotong di HP saat ada tugas UI berikutnya. |
| Altare (hosting gratis, wilayah Jakarta) | Platform | ide | 2026-12-11 | Owner 11 Des 1 A: tidak dipakai sebagai runner CI (kontainer tanpa Docker, 1¼ inti/4 GB, bisa dihentikan tanpa kabar, tak menanggung data). Opsi kelak hanya untuk tugas latar ringan tanpa data pribadi
| Panel PM pindah penuh ke web | Alat PM | ide | 2026-12-12 | Owner 12 Des 2 B: setelah P68 (web Runner CI) jadi, pindahkan isi panel terminal `pantau-codex.py` (agent C#1–C#3, papan, CI, kuota) ke halaman web lokal yang sama; `pantau_agent.py` (mesin) tetap. |
| Tes CI `main` sering diulang (UT-1 s.d. UT-4) | Platform | utang teknis | 2026-12-29 | Audit di `docs/tech-debt-ci.md`; kamera sudah jadi tugas TES-KAMERA |
