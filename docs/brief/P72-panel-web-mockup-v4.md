# P72 — Panel web Runner CI sesuai mockup v4

**Tujuan:** Owner ingin memantau dari satu halaman web tanpa membaca terminal: tulisan lengkap, info modul dan epic, antrean agent, dan kapan orchestrator terakhir memeriksa. Ini tugas alat orchestrator (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

Mockup disetujui Owner 12 Des (versi 4). **Dijalankan setelah P71 digabung** (berkasnya sama).

## Acuan
[mockup-disetujui-v4.html](referensi-papan-tugas/runner-ci/mockup-disetujui-v4.html). Tampilan harus sama; data di dalamnya hanya contoh.

## Wilayah berkas
Brief ini mengizinkan `docs/brief/referensi-papan-tugas/**` (pengecualian atas aturan `docs/brief/*`), kecuali berkas mockup acuan, serta `docs/modul/alat-pm/DEV-P72.md`, `QA-P72.md`, dan tangkapan `docs/modul/alat-pm/qa-screenshot/p72/`. Folder `../alat-pm/` tidak disentuh; PM memasang hasilnya setelah gabung.

## Butir (satu commit per butir)
1. **Tampilan:** satu font sans sistem untuk semua teks (tanpa monospace); lebar halaman maks 1600 px; kolom Status 214 px; label lengkap: Agent, Push, Tes CI, Main, Staging, OK Owner, Produksi, "menit", "Selesai", "Belum dikerjakan", "Terhambat", "Menunggu Orchestrator meninjau dan menggabungkan"; angka antre "tengah / 9 dari 10" (bukan P50/P90); teks layar memakai "Orchestrator", bukan "PM"; tanpa label nama chat.
2. **Kepala halaman:** "Orchestrator Checkpoint <jam>" dari `pm-cek.txt` (waktu ubah berkas): ≤35 menit hijau dengan ✓, >35 kuning "⚠ sudah N menit", >60 merah, tanpa berkas "—".
3. **Kartu agent:** model dan effort dari `agents.json` ("GPT 6.2 Sol · High/Medium"; kosong = High untuk sesi lama), tag Modul (biru) dan Epic (ungu) dari `papan.json`, tahap dan baris kuning/hijau memakai bukti yang sama dengan panel terminal, Siaga bila kosong. 4 kartu sejajar di ≥1280 px, 2×2 di layar sedang, 1 kolom di HP, rapi bila kelak 6.
4. **Antrean agent (n):** tugas To Do dengan `antre_sejak` yang belum punya agent. `tunggu_aba` bukan antrean (status Ditahan). Urutan: `urgent` dulu, lalu yang antre duluan. Kosong: "Tidak ada antrean: semua tugas ACC sudah punya agent."
5. **Tab Tugas:** kolom Modul dan Epic (kosong "–"), status Antre bernomor dengan "Menunggu agent kosong · sejak <tanggal>", ada di filter status. Aturan tabel HP tetap: Kode beku, Status kolom ke-2, sisanya digeser, teks panjang dipotong dan lengkap saat diketuk.
6. **Panel terminal:** tulisan "PM cek" menjadi "Orchestrator Checkpoint" (aturan warna tetap). Perbarui tes yang menyebutnya.

## Batas
Panel tetap baca saja, hanya 127.0.0.1, tanpa email, data pribadi, kuota, atau tombol aksi.

## Uji
Tes Python alat tetap lulus; tambah tes untuk checkpoint (segar, lama, sangat lama, kosong), urutan antrean (urgent, tunggu_aba), modul/epic di kartu dan baris, serta effort kosong. Tangkapan mode contoh 360, 900, dan 1440 px berdampingan dengan mockup.

## Selesai bila
Butir 1–6 lulus tes, DEV-P72 memuat berkas yang perlu dipasang PM, QA-P72 terisi, sudah di-push ke `codex/p72`.
