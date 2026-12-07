
# Backlog — ide yang ditunda Owner

Setiap kali Owner bilang "nanti aja", PM menambahkan satu baris di sini. Papan tugas (`alat-pm/papan-tugas.py`) membaca tabel ini. Saat agent menganggur dan tidak ada tugas lain, PM mengusulkan dari daftar ini. Butir yang diambil ke To Do dihapus dari tabel.

Format kolom: Judul | Modul | Jenis (ide/bug) | Tanggal | Catatan.

| Judul | Modul | Jenis | Tanggal | Catatan |
|---|---|---|---|---|
| Audit & rekam kinerja tim | Semua | ide | 2026-11-29 | Riwayat perubahan, catatan tidak bisa dihapus, kinerja tim Inventory/HO. Ditunda Owner 30 Nov. |
| Riwayat Harga Jual | CK | ide | 2026-11-30 | DEV-P11e, ikut bahasan audit. |
| Tulisan login Google "to continue to …supabase.co" | Platform | ide | 2026-11-29 | Owner 2 C: biarkan dulu. Opsi verifikasi merek Google atau domain kustom. |
| Daftar Acuan Packing ±241 permintaan | CK | ide | 2026-12-02 | Temuan P12j, Owner 1 B: dinilai dari pengalaman tim. |
| HRD M2 Pengajuan | HRD | ide | 2026-12-06 | PRD belum ada; sumber `docs/modul/hrd/peta-migrasi.md`. |
| Wallet: tes nyata kedua + persiapan Prod | Finance | tugas | 2026-12-07 | Owner 7 Des: ditahan, dikerjakan bersamaan saat naik ke Prod. Isi: (1) tes nyata Staging untuk format catatan BUG-8 dan metode Transfer (pasang, tahan, nyalakan lewat `!`, Owner tempel token, bayar Faktur TES Rp1.000, matikan; jangan `pulihkan`, 2 pembayaran uji lama tetap tertahan); (2) brief C#3: deploy `wallet-kirim` di `prod.yml` dan alat aktivasi Wallet untuk Prod; (3) rilis note Finance v1.2 (Prod terkunci sejak 3 Des, rilis dengan Wallet mati dulu). |
| Alat PM: CI merah otomatis kembali ke agent | Platform | ide | 2026-12-08 | Ide 1 riset. Prioritas, dikerjakan nanti (Owner 8 Des). Maks 2 percobaan lalu lapor. |
| Alat PM: status tugas dihitung otomatis | Platform | ide | 2026-12-08 | Ide 2 riset. Prioritas, dikerjakan nanti (Owner 8 Des). |
| Alat PM: kunci agent atomik ambil-agent.sh | Platform | ide | 2026-12-08 | Ide 3 riset. Prioritas, dikerjakan nanti (Owner 8 Des). |
| Alat PM: peninjau kedua untuk cabang apps/ dan database | Platform | ide | 2026-12-08 | Ide 4 riset. |
| Alat PM: rutinitas tahan chat ditutup (launchd) | Platform | ide | 2026-12-08 | Ide 5 riset. |
| Alat PM: deteksi agent menunggu jawaban | Platform | ide | 2026-12-08 | Ide 6 riset. |
| Brief: baris tujuan di tiap brief | Platform | ide | 2026-12-08 | Ide 7 riset. Rincian: docs/riset-orkestrator-agent.md. |
| CI: stabilkan tes Safari layar HP yang goyah | Platform | tugas | 2026-12-08 | CI main P21 gagal 2x di tes berbeda (p7k, bug-1-kirim-wa), lulus di ulangan ke-3; semua webkit-360 CK/PO. Owner 8 Des 1 A: ke backlog, dikerjakan setelah uji HRD. Cek juga beban laptop (agent + runner). |
