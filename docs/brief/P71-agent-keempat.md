# P71 — Agent keempat (C#4) dan panel tanpa label orchestrator

**Tujuan:** Owner ingin 4 agent bisa jalan bersamaan, dan karena ke depan hanya ada satu orchestrator, label nama chat tidak perlu tampil lagi. Ini tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

Keputusan Owner 12 Des: agent ke-4 dibuat sekarang (Q4), susunan kartu 4 sejajar di layar lebar, 2×2 di layar sedang, 1 kolom di HP (Q3), label orchestrator dihapus dari panel (Q5).

## Wilayah berkas
Brief ini mengizinkan: `docs/brief/referensi-papan-tugas/**` (pengecualian atas aturan `docs/brief/*`, pola P70), `scripts/lokal/port.mjs`, `scripts/lokal/port.test.mjs`, `AGENTS.md`, serta `docs/modul/alat-pm/DEV-P71.md` dan `QA-P71.md`. Folder `../alat-pm/` tidak disentuh; PM memasang hasilnya setelah gabung.

## Butir (satu commit per butir)
1. **Skrip mengenal C#4.** `pantau_agent.py`: `AGEN`, `WORKTREE_BAWAAN` (C#4 → `.worktrees/p6`), pesan galat. Cari semua tempat lain yang mengasumsikan tiga agent (`ringkas_pm.py`, `cek-pm.sh`, peluncur, pemantau) dan sesuaikan. Berkas progres C#4 = `/tmp/ssn-pantau/C4.json`, laporan `laporan-C4.txt`. `agents.json` yang belum punya entri C#4 tidak boleh membuat panel galat; C#4 tampil Siaga.
2. **Jalur lokal 4.** `port.mjs` menerima `SSN_JALUR=4`: id `ssn-ck-jalur-4`, API 60601, pratinjau 4260, tes 4261. Jangan memakai angka 4/5 yang sudah dipakai jalur `ci`/`ci2`. Perbarui pesan galat dan tesnya. Pastikan `jalur.mjs` tidak perlu perubahan lain; bila perlu, tanyakan.
3. **Panel terminal** (`pantau-codex.py`): 4 kotak agent, sejajar bila lebar cukup untuk tetap terbaca, selain itu 2×2. Hapus tampilan label nama chat (`orchestrator#1`) di kotak agent, antrean, dan daftar tugas. Kolom data `chat` tetap ada karena dipakai skrip; hanya tidak ditampilkan. Label modul dan epic tetap.
4. **Panel web** (`web-runner-ci.py`, `runner-ci/`): sertakan C#4; 4 kartu sejajar di ≥1280 px, 2×2 di layar sedang, 1 kolom di HP. Kartu agent tanpa tugas bertulisan Siaga. Jangan mengubah gaya lain; revisi tampilan lain menunggu mockup disetujui.
5. **`AGENTS.md`:** 4 agent, jalur 1–4, berkas progres/laporan `C<1–4>`, kalimat jatah Codex disesuaikan.

## Di luar lingkup
Mengganti teks "PM cek", tag modul/epic di kartu web, antrean di web, perubahan font dan istilah (menunggu persetujuan mockup). Membuat worktree `p6` dan entri `agents.json` (tugas PM setelah gabung).

## Uji
Tes Python alat PM yang ada tetap lulus; tambahkan tes untuk: nama C#4 diterima, panel terminal 4 kotak tanpa label orchestrator, data web berisi 4 agent termasuk saat entri C#4 belum ada. `node --test scripts/lokal/port.test.mjs`. Tangkapan panel web 360 dan 1280 px (mode contoh).

## Selesai bila
Butir 1–5 lulus tes, DEV-P71 memuat langkah pemasangan untuk PM (berkas yang disalin, perintah membuat worktree `p6`, contoh entri `agents.json` C#4 tanpa data pribadi), QA-P71 terisi, sudah di-push ke `codex/p71`.
