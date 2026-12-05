# P14y: AI nota — penyebab gagal terlihat, jawaban AI tidak terpotong, hasil kurang yakin tetap tampil

> Dibuat PM 5 Des 2026 dari uji owner di Staging (keputusan owner 1 A, 2 A). Perbaikan atas P14b; hanya ke Staging. Cabang `codex/p14y` dari `origin/main`. Gambar acuan: `docs/modul/finance/referensi-uji-staging-5des/`.

## Temuan
Owner menguji AI asli di Staging (FP-20261205-003, nota tulisan tangan "10 telur 220.000") dua kali, sekitar 17.13 dan 17.21 WIB. Hasilnya selalu "Nota belum terbaca", dan baris CK-Telur Ayam "Tidak terbaca". [01-cek-harga-nota-belum-terbaca.png](../modul/finance/referensi-uji-staging-5des/01-cek-harga-nota-belum-terbaca.png), [02-nota-telur-tulisan-tangan.png](../modul/finance/referensi-uji-staging-5des/02-nota-telur-tulisan-tangan.png)

Hasil cek PM:
- Secret `ANTHROPIC_API_KEY` ada di ssn-staging. `NOTA_AI_MODE` tidak ada, jadi mode asli aktif.
- Log Edge `nota-baca` hanya mencatat POST 200/202 tanpa pesan galat. Penyebabnya, `supabase/functions/nota-baca/index.ts` menelan semua galat: `catch { hasil = null }`. Kunci kosong, foto gagal diambil, API menolak, jawaban terpotong, JSON rusak, dan `yakin < 0.5` semuanya berakhir sebagai "Nota belum terbaca".
- **Penyebab pasti belum terbukti.** Dugaan kuat: (a) `max_tokens: 4096`, padahal `claude-haiku-5-5` selalu berpikir dulu (adaptive thinking, effort bawaan `medium`). Jatah token bisa habis sebelum JSON keluar, lalu `stop_reason` ≠ `end_turn` dan dibuang. (b) Tulisan tangan menghasilkan `yakin < 0.5`, lalu dibuang.

## 1. Penyebab gagal dicatat
- Golongkan hasil baca ke satu penyebab: `kunci_kosong`, `foto_gagal`, `ai_ditolak` (HTTP bukan 2xx), `ai_terpotong` (`stop_reason` `max_tokens` atau lainnya selain `end_turn`, termasuk `refusal`), `json_rusak`, `kosong` (0 baris), `yakin_rendah`, `berhasil`.
- Tulis **satu baris log** `console.error`/`console.log` JSON berisi: id upaya, penyebab, status HTTP, `error.type` + `error.message` dari API (dipotong ±300 karakter), `stop_reason`, model, `usage` token, ukuran foto (byte) dan jumlah foto. **Jangan** pernah mencatat kunci, header, atau isi base64 foto.
- Simpan penyebab di catatan nota (`nota_selesai` → kolom yang ada atau kolom baru `penyebab`) supaya layar dan PM bisa membacanya tanpa membuka log.

## 2. Pesan layar per penyebab
Kotak kuning Cek harga menyebut penyebab dengan bahasa awam, tombol **Baca ulang** tetap ada:
- kunci_kosong: "AI belum aktif: kunci AI belum dipasang."
- foto_gagal: "Foto nota tidak bisa dibuka. Unggah ulang fotonya."
- ai_ditolak / ai_terpotong / json_rusak: "AI gagal membaca nota (kode: <penyebab>). Coba Baca ulang."
- kosong: "AI tidak menemukan baris barang di foto."
- yakin_rendah: lihat bagian 4.

Mode Contoh tidak berubah (P14v).

## 3. Permintaan ke AI
- Naikkan `max_tokens` menjadi 16000 dan set `output_config.effort: "low"`. Tugasnya hanya menyalin nota, jadi berpikir panjang tidak perlu. Tetap pakai `output_config.format` json_schema dan model `claude-haiku-5-5`.
- Cocokkan bentuk skema dengan dokumentasi structured outputs terbaru, terutama `type: ["number","null"]`. Bila tidak didukung, pakai `anyOf`. Tulis rujukannya di DEV.
- Periksa ukuran foto yang diunggah aplikasi dan batas gambar API. Bila foto HP bisa melewati batas, kecilkan di sisi aplikasi sebelum diunggah (sisi panjang maks ±1600 px, JPEG). Pastikan pengubahan base64 tidak melewati batas CPU Edge Function.

## 4. Hasil kurang yakin tetap tampil (owner 2 A)
- Hasil dengan `yakin < 0.5` **tidak dibuang**. Jumlah dan harga nota tetap tampil di kolom Jml nota/Harga nota dengan label **"AI kurang yakin, cek manual"** di kotak status, dan tanda kecil di baris yang angkanya meragukan.
- Faktur seperti ini **selalu** masuk Perlu cek harga, tidak pernah otomatis Siap dibayar, walau angkanya cocok.
- Pencocokan baris (`cocokkanNota`) tetap jalan untuk hasil kurang yakin. Baris yang tidak bisa dicocokkan tetap "Tidak terbaca".

## Uji
- Tes unit Edge/domain dengan `fetch` tiruan untuk tiap penyebab: kunci kosong, foto 404, API 400/401/429/529, `stop_reason` `max_tokens` dan `refusal`, JSON rusak, 0 baris, yakin 0,3, berhasil. Pastikan log tidak memuat kunci atau base64.
- SQL bila skema catatan nota berubah.
- Playwright Chromium 360/1280 + WebKit 360 (1 worker): pesan per penyebab, label "AI kurang yakin, cek manual" + Faktur tetap Perlu cek harga.
- Tangkapan Cek harga 1280 + 360 (berhasil, kurang yakin, gagal) → `docs/modul/finance/qa-screenshot/p14y/`.
- DEV memuat langkah PM membaca log Edge `nota-baca` di Staging setelah owner mencoba ulang, supaya penyebab nota telur terbukti.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/finance/DEV-P14y.md` + `QA-P14y.md`. Commit, push `codex/p14y`, lapor singkat, berhenti.
