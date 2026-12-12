# P68 · Panel web lokal: runner CI, agent, dan daftar tugas (cabang `codex/p68`)

> orchestrator#1, 12 Des 2026. Owner: mockup disetujui (12 Des, "1 A") dan P68 **urgent** ("buat task ini urgent, jadi proses cepatnya"). Tugas teknis alat PM, tidak menyentuh `apps/`, `supabase/`, atau perilaku aplikasi.

**Tujuan:** Owner memantau runner CI GitHub, agent, dan daftar tugas dari satu halaman web di browser (laptop dan HP), tanpa membaca terminal PM, tanpa memakai token model.

## Acuan wajib (sudah disetujui Owner, jangan diubah rancangannya)
- `docs/brief/referensi-papan-tugas/runner-ci/mockup-disetujui.html` + tangkapan `mockup-hp-360.png` dan `mockup-laptop-1280.png`. Tampilan akhir **sama dengan mockup**: banner "Perlu Anda", tiga kartu agent C#1–C#3, tab Slot GitHub / Riwayat job / Per jenis job / Tugas. Hanya data yang berubah dari contoh menjadi nyata.
- Cek `docs/panduan/design-system/index.html` dulu. Aturan UI tetap: daftar = tabel; di HP tabel melebar ke samping (kolom pertama beku, Status kolom ke-2, teks panjang dipotong satu baris); pagination hanya bila baris lebih dari ukuran halaman terkecil; satu hasil aksi satu pesan.

## Keputusan Owner yang berlaku
1. **Hanya memantau.** Tanpa tombol aksi (lanjutkan agent, ganti akun, batalkan CI, dsb.). Halaman tidak menulis ke `papan.json`, `agents.json`, atau GitHub.
2. **Tanpa sisa jatah/akun Codex, tanpa alamat email, tanpa data pribadi** di halaman maupun log. Nama login GitHub aktor (bila ada di respons `gh`) tidak ditampilkan.
3. **Hanya slot GitHub.** Tidak ada laptop, tidak ada macOS. Runner laptop sudah dimatikan (12 Des). GitHub tidak membuka nama mesin per job, jadi "slot" = lajur logis: job mulai di lajur kosong pertama, maksimal 20 lajur (batas job bersamaan repo public).
4. Slot kosong menulis persis "Tidak ada job". Baris slot aktif menampilkan kode tugas + judul, nama job, cabang, lama berjalan.
5. Tab **Tugas** = tabel dari `../alat-pm/papan.json`. Kolom: Kode, Judul, Status, Agent, Menunggu siapa. Urutan: Berjalan, Urgent, Menunggu Owner, Ditahan (⏸/`tunggu_aba`/`tahan_public`), Blocked, To Do. Filter status. Done dilipat, 5 terbaru. To Do ringkas ("Tampilkan N lagi").
6. Kartu agent: kode, kode+judul tugas, cabang, status berlabel (Berjalan, Menunggu CI, Bertanya ke PM, Berhenti, Siaga; ikon + label), progres dari `/tmp/ssn-pantau/C<n>.json` (persen, langkah, kalimat "sekarang"), jam pembaruan terakhir, penanda **Basi** bila agent tidak berjalan dan berkas progres lebih lama dari 30 menit, CI cabang terakhir (status, lama, nomor run).
7. Banner "Perlu Anda" dihitung dari data (tugas Menunggu Owner, pertanyaan agent), bukan teks tetap.

## Yang perlu dibuat
1. Server web lokal **hanya Python standar** (`http.server`, tanpa paket baru), mengikat **127.0.0.1** saja, satu berkas di salinan alat PM `docs/brief/referensi-papan-tugas/web-runner-ci.py` (+ aset halaman). Mengikuti pola kode alat lain di folder itu.
2. Sumber data nyata: `gh run list` dan `gh api repos/<repo>/actions/runs/<id>/jobs` (24 jam terakhir), `agents.json`, `C<n>.json`/`laporan-C<n>.txt` di `/tmp/ssn-pantau/`, `papan.json`. Nama repo dibaca dari `git remote`, bukan dikodekan.
3. **Ringan untuk laptop:** hasil `gh` disimpan sementara (cache 30–60 detik) dan dibagi ke semua tab; halaman memperbarui lewat satu permintaan JSON berkala (±30 detik, berhenti saat tab tersembunyi); tidak ada proses latar bila server tidak dijalankan; tidak ada autostart. Catat pemakaian CPU/RAM server saat jalan di DEV.
4. Skrip peluncur `web-runner-ci.sh` (mulai/berhenti, mencetak alamat `http://127.0.0.1:<port>`; port bawaan mudah diingat, tidak bentrok dengan port jalur lokal `scripts/lokal/port.mjs`).
5. **Satu baris** di panel terminal (`papan-tugas.py`) yang menyebut alamat web bila server hidup. Jangan ubah tata letak panel lain.
6. Penanganan galat jelas: `gh` belum login/limit API → halaman menulis keadaan itu dengan bahasa Indonesia, bukan layar kosong; data terakhir yang berhasil tetap tampil dengan jam pembaruan.
7. Label **"Data contoh"** hanya muncul bila server dijalankan dengan `--contoh` (memakai data mockup) untuk pengujian; mode normal memakai data nyata.

## Tes
Pola tes alat pantau yang ada (`tes_pantau_agent.py`), tanpa memanggil `gh` atau GitHub sungguhan (fixture JSON): pembagian lajur, hitungan ringkasan, urutan tugas, status agent + Basi, banner, penyamaran (tidak ada email/aktor di keluaran), server hanya 127.0.0.1, galat `gh`. Tangkapan layar 360 dan 1280 px dari data fixture, cocokkan dengan mockup (PM membandingkan berdampingan).

## Tidak termasuk
Tombol aksi, akses dari luar laptop (`--lan`, tunnel), autostart launchd, pindah seluruh panel PM ke web (sudah di `docs/backlog.md`), mengubah `pantau-codex.py` selain satu baris butir 5.

## Selesai bila
Tes lulus; DEV/QA di `docs/modul/alat-pm/` (DEV-P68, QA-P68) memuat cara menjalankan, tangkapan layar, dan angka CPU/RAM; halaman dengan data nyata tampil benar di 360 dan 1280 px. Setelah digabung, PM memasang berkas ke `../alat-pm/` (pola P66).
