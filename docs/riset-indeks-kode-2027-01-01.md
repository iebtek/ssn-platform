# Uji alat indeks kode: Graphify dan codebase-memory (1 Jan 2027)

## Keputusan
Keduanya **tidak terbukti hemat token** dan sudah dihapus atas permintaan Owner. Cara kerja tetap tanpa alat indeks.

## Yang dibandingkan
| Alat | Indeks kode? | Catatan |
|---|---|---|
| codebase-memory MCP 0.13.0 | Ya | Lewat MCP dan hook |
| Graphify 0.9.139 | Ya | Lewat perintah terminal dan hook. Diindeks kode + SQL saja |
| Obsidian | Tidak | Aplikasi catatan, tidak diuji |

## Cara uji
- Soal tetap, hanya baca, commit `b63e7f62`: pemakai `<BilahAksi>`, fungsi database yang dipanggil Kirim Mutasi, tabel yang ditulisnya.
- Kunci: 50 berkas, 8 fungsi, 14 tabel (dari pencarian dan penelusuran teks, bukan dijalankan di database).
- Codex GPT-6.2 Sol dan Claude Sonnet 5.6, effort medium, 3 kali per jalur, salinan repo terpisah.

## Hasil (angka tengah)
Setara biaya = masukan baru + 0,1 x baca cache + 5 x keluaran. Perkiraan, bukan tagihan.

| | Tanpa alat | Graphify | codebase-memory |
|---|---|---|---|
| Codex, setara biaya | 84 ribu | 85 ribu | 159 ribu |
| Codex, total token | 348 ribu | 367 ribu | 677 ribu |
| Claude, setara biaya | 216 ribu | 204 ribu | 235 ribu |
| Claude, total token | 811 ribu | 903 ribu | 1.015 ribu |
| Jawaban benar | 6/6 | 6/6 | 6/6 |

## Batas
- Satu soal, 3 kali per model. Soal ini mudah dijawab dengan pencarian teks.
- Claude tidak pernah memanggil alat codebase-memory, jadi angkanya menggambarkan beban alat terpasang, bukan pemakaiannya.
- Indeks Graphify untuk dokumen dan gambar tidak dibuat (perkiraan 12 sampai 150 juta token).

## Catatan teknis
- Codex tidak memuat `.codex/hooks.json` di folder git worktree (cocok dengan openai/codex issue 27133, belum dikonfirmasi dokumentasi resmi).
- Installer codebase-memory menulis ke banyak alat di laptop. Penghapus bawaannya meninggalkan hook dan entri MCP, yang harus dicabut manual.
- Graphify tanpa tambahan `sql` melewati semua berkas `.sql`.

## Sisa di laptop
- `uv` (dipasang lewat Homebrew) masih ada.
- Catatan "folder dipercaya" dan sidik hook uji di `~/.codex/config.toml` sudah dihapus.
- Data hasil uji dan cadangan pengaturan: `alat-pm/privat/uji-indeks-*` (di luar repo).
