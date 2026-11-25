# STATUS — SSN Platform

> Terakhir diperbarui: 26 Nov 2026 (T1 disiapkan PM).

## Posisi sekarang
| Tahap | Isi | Status |
|-------|-----|--------|
| T0 | Akun: Supabase `SN Group` (Free) dengan project `ssn-staging` dan `ssn-prod` (Singapore, RLS otomatis aktif, akses API tabel tidak otomatis); Cloudflare; repo private `iebtek/ssn-platform`; Docker Desktop di laptop | ✅ 26 Nov 2026 |
| T1 | Rumah proyek: `CLAUDE.md`, `AGENTS.md`, STATUS, salinan kajian + PRD CK + referensi Majoo, brief P0 | ✅ disiapkan PM 26 Nov 2026 |
| P0 | Codex: kerangka monorepo + Supabase lokal + CI + 3 opsi gaya tampilan (data contoh) | ⏳ menunggu dikirim ke Codex (`docs/brief/P0-kerangka-dan-opsi-gaya.md`) |
| — | Owner: sambungkan Cloudflare ke repo (setelah P0 ada kode) | ⏳ dipandu PM |
| — | Owner pilih gaya tampilan dari link pratinjau | ⏳ setelah P0 |
| P1 dst | Skema Postgres CK (PM tulis ulang bagian 4 PRD), login Google + peran, menu CK fase 1 | belum |
| — | Cadangan R2 aktif | wajib sebelum data asli masuk |

## Keputusan yang berlaku
Ringkasan di `docs/kajian-stack.md` bagian 0 dan 10.12. Urutan modul: CK → Inventory Outlet → POS + Promo → Shopee/TikTok → HRD.

## Catatan
- PRD CK di `docs/modul/produksi-ck/PRD.md` adalah salinan dari SN-Sistem: aturan bisnis berlaku, keputusan tampilan lama tidak berlaku, bagian Apps Script akan ditulis ulang.
- Belum dicek: apakah R2 wajib kartu; apakah salinan malam dihitung aktivitas sehingga project gratis tidak dijeda saat libur panjang.
