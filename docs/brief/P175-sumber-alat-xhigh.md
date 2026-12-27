# P175 · Pilihan effort `xhigh` di sumber Alat Orchestrator (cabang `codex/p175`)

**Tujuan:** pilihan `xhigh`, yang sudah dipakai atas permintaan Owner, tidak hilang saat alat dipasang ulang dari repo. Salinan tes alat yang terpasang juga kembali sama dengan sumbernya (salinan lama punya satu tes gagal karena basi). Tugas Alat Orchestrator, tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi. Owner menyetujui 27 Des 2026.

## Keadaan sekarang

- Berkas terpasang `pantau_agent.py` sudah memuat `PILIHAN_EFFORT = (EFFORT_BARU, EFFORT_LAMA, "xhigh")` dan pesan galat `effort_agen` yang menyebut semua pilihan. Sumber repo `docs/brief/referensi-papan-tugas/pantau_agent.py` belum.
- Selain dua baris itu, sumber dan berkas terpasang `pantau_agent.py` sama.
- Sumber repo `tes_pantau_agent.py` lulus 59 dari 59.

## Butir (satu commit per butir)

1. Sumber repo: tambah `"xhigh"` ke `PILIHAN_EFFORT`; pesan galat `effort_agen` menyebut semua pilihan.
2. Tampilan: effort `xhigh` terbaca di `cek-pm.sh`, kartu panel web (`web-runner-ci.py`), dan panel terminal (`pantau-codex.py`), bukan `?` atau kosong.
3. Tes: `--effort xhigh` diterima `siapkan-tugas` dan `lanjut-tugas`, tersimpan di daftar agent, dan ikut di perintah `codex`; labelnya tampil. Tes baru gagal sebelum perubahan. Jalankan seluruh tes alat yang ada.
4. `DEV-P175.md` berisi langkah pasang dan balikkan, termasuk menyalin tes terbaru ke folder terpasang.

## Wilayah berkas

`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P175.md`, `docs/modul/alat-pm/QA-P175.md`. Jangan menyentuh folder alat yang terpasang, `~/.codex/`, atau konfigurasi magpie. Orchestrator memasang sesudah gabung.

## Di luar lingkup

Mengubah model atau effort bawaan, rantai cadangan, akun, kuota, aturan izin.

## Bacaan

`docs/brief/referensi-papan-tugas/pantau_agent.py`, `docs/brief/referensi-papan-tugas/tes_pantau_agent.py`, `docs/modul/alat-pm/DEV-P152.md`.

## Cara uji Owner

Tidak ada. Orchestrator memasang lalu mencocokkan sumber dengan berkas terpasang.
