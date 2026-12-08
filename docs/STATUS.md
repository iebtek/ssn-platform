# STATUS — SSN Platform

> Berkas ini hanya **kondisi sekarang** (maks ±60 baris). Riwayat lengkap s.d. 9 Des ada di [arsip](status-arsip/STATUS-sd-2026-12-09.md). Aturan menulis: entri baru ganti yang lama di bagian yang sama; yang sudah selesai pindah ke arsip bulan berjalan (`status-arsip/2026-12.md`), bukan ditumpuk di atas.

Terakhir diperbarui: 9 Des 2026 (PM#1).

## Sedang berjalan
| Agent | Tugas | Cabang | Chat |
|---|---|---|---|
| C#1 | P24 Sumber Dokumen per kategori (mockup di-ACC, brief butir 1-19) | `codex/p24` | PM#2 |
| C#2 | P26 CI otomatis setelah penerusan | `codex/p26` | PM#1 |
| C#3 | BUG-11 kartu ringkasan bergeser saat memuat (jawaban PM 1 A, 2 A di brief) | `codex/bug11` | PM#1 |

## Menunggu Owner
- **BUG-11** kartu bergeser: revisi `ba07238`, coba pratinjau https://codex-bug11-stag.sngroup.workers.dev lalu OK gabung. Catatan PO lama tetap di sebelah angka (Owner 1 A).
- **P21k** (resign = satu-satunya pintu akses) di Staging: tes Owner. Wajib sebelum Prod: cek akun pengelola/Owner tak tertaut tetap baca-saja.
- **P22/P22b**: menu Dokumen OK; kartu Onboarding di detail karyawan belum dites.
- **P24** Sumber Dokumen (PM#2): mockup di-ACC Owner 9 Des; agent C#1 jalan di `codex/p24` (brief butir 1-19, termasuk temuan peninjau kedua). Owner masih perlu: membuat akun robot Google (kunci jangan ditempel di chat) dan dokumen template SPK di Drive. Kolom baru SPK jangan dipakai di dokumen asli sebelum P24 selesai. Owner 9 Des (1 B): Manager juga melihat KTP penuh di salinan SPK, pembukaan dicatat (brief 19.3, PRD diperbarui). **PM#2: teruskan ke C#1 begitu putaran yang berjalan selesai.**
- Uji fisik printer XP-420B + bagikan PDF di HP asli.

## Ditahan / ditunda
- **M2 Pengajuan**: PRD `docs/modul/hrd/PRD-M2.md` + mockup siap, Owner menunda (9 Des 2 B).
- **Wallet**: tes nyata kedua + persiapan Prod dikerjakan saat naik Prod (backlog).
- **Rilis v1.0 Prod**: terkunci `PROD_AKTIF=false` sampai v1.2 dicek; buka kunci sebelum impor data; sisa langkah di arsip baris "Rilis v1.0".
- **P21j** runner VPS: blocked, mesin tambahan menunggu (backlog).
- **BUG-9** popup Atur dokumen: dihapus Owner 9 Des (modul Dokumen akan di-revamp).
- **Graphify**: batal (Owner 9 Des 3 A), diganti P25.

## Tindak lanjut terbuka
| Asal | Butir | Status |
|---|---|---|
| DEV-P9m C | 19 butir butuh keputusan, 27 butir butuh DB fase 2 | ikut skema fase 2 |
| DEV-P11a/c | Angka modal Bumbu Kencur belum terbukti (fixture belum lengkap) | tunggu fixture Owner |
| DEV-P11h | Persiapan resep impor hari-H (master produk, sub produk, kemasan, tinjau 25 Draf) | daftar hari-H (Owner/Manager) |
| DEV-P11p | Pindah menu pertama 0,45–1,4 dtk (target 0,5) | Owner nilai di HP asli |
| DEV-P11k | Tanggal mulai stok produksi tanpa layar Owner | PM isi saat rilis Prod |
| DEV-P11e | Riwayat Harga Jual tidak tampil | backlog (audit) |
| CI | WebKit-360 goyah saat laptop berat | pantau; mesin tambahan di backlog |
| Bersih-bersih | Worktree/cabang lama gabungan P10/P11 | belum |

## Urutan besar (Owner 4 Des)
v1.2 Finance → migrasi HRD dari Apps Script (M0/M1 → M2 → M4 → M5 live bersamaan, M3 menyusul) → modul baru (Inventory Outlet + POS atau Shopee/TikTok). Rincian: `docs/modul/hrd/peta-migrasi.md`.

## Keputusan pokok
Peran final Owner, Manager, HRD, Logistik, Inventory (26 Nov). Dasar stack `docs/kajian-stack.md` bagian 0 dan 10.12. Aturan kerja PM di `CLAUDE.md`.
