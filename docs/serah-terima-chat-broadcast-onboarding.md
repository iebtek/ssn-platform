# Serah terima: chat PM kedua (Broadcast, Dokumen/Panduan, Onboarding, SPK)

> Dibuat 8 Des 2026. Dua chat PM bekerja di satu proyek, satu panel, satu CI.

## Pembagian
| | Chat 1 (HRD revisi) | Chat 2 (Broadcast & Onboarding) |
|---|---|---|
| Topik | P21a, P21b, lalu M2 dan seterusnya | Broadcast, Dokumen & Panduan, Onboarding, SPK |
| Agent | C#2, C#3 | C#1 saja |

## Aturan chat 2
0. **C#1 sedang mengerjakan P21c (label papan, 8 Des, chat 1).** Pakai C#1 setelah P21c selesai (`alat-pm/agents.json` kembali "Siaga"). Epic tugas baru ditulis di kunci `epic` pada `papan.json`.
1. Awali dengan `/pm-mulai`, lalu baca berkas ini. Ia tidak perlu mengusulkan tugas untuk C#2 dan C#3.
2. Hanya menjalankan, melanjutkan, dan memantau agent miliknya. Pinjam agent lain: Owner yang menyampaikan.
3. Berkas bersama (`docs/STATUS.md`, `alat-pm/agents.json`, `papan.json`, `tugas-ok.json`): baca ulang tepat sebelum diubah, ubah hanya baris miliknya, jangan menimpa seluruh berkas.
4. Git di folder utama: `git add` jalur eksplisit, commit, `git pull --rebase --autostash origin main`, lalu push. Gabung ke `main` satu per satu; tunggu CI main chat lain selesai.
5. Selama P21a belum di `main`, jangan menyuruh agent mengubah `workspace-shell.tsx`, `workspaces.ts`, `apps/web/app/_hrd/**`, `outlet/**`. Diskusi, grill, dan mockup boleh langsung.
6. Kode brief: pakai P22 ke atas.

## Sudah diputuskan (jangan dibahas ulang)
- Pengumuman untuk Team Outlet lewat **lonceng** di kanan atas (dikerjakan P21a). Menu sidebarnya dihapus.
- Akun yang terhubung ke karyawan tetap punya fitur Team Outlet apa pun perannya (P21a).

## Temuan Owner yang ditunda ke chat 2
- Menu Onboarding muncul di akun karyawan, padahal menurut Owner seharusnya tidak ada.
- Tampilan Onboarding di detail karyawan kurang jelas.
- Menunggu jawaban Owner: akun robot Google untuk sinkron Dokumen.

Acuan: `docs/brief/P15b-hrd-broadcast-dokumen-onboarding.md`, `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` bagian "M1 Broadcast · Panduan · Onboarding".
