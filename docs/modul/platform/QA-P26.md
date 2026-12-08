# QA P26 — CI susulan setelah penerusan

| Kriteria | Bukti |
| --- | --- |
| Merah → penerusan → push → CI susulan | Tes memakai Git lokal sementara, meniru proses Codex dan respons GitHub. Pemantau yang sama membaca run awal dan run susulan. Hanya hasil final muncul dan pemicu tercatat sekali. |
| Run untuk commit yang sama | Run yang sudah ada dipakai langsung. Permintaan yang sudah tercatat tidak dikirim ulang saat run belum terlihat. Simulasi putus sambungan tetap menemukan run yang sudah diterima. |
| Tanpa push, bertanya, atau gagal | Tes membuktikan TANYA untuk tanpa push dan laporan yang meminta keputusan, serta GALAT untuk proses Codex keluar gagal. Ketiganya tidak memicu CI. |
| Siaga dan laporan lama | Panel versi ringkas diuji dengan laporan giliran lama dan indikator TANYA tertinggal. Panel tetap Siaga dan tidak membaca sesi lama. Cek PM juga menampilkan SIAGA tanpa menandai laporan lama sebagai baru. |
| Regresi dan pemasangan | 52 tes Python lulus, termasuk P21h, P21i, P25, serta regresi panel/papan. Pemasangan lewat salinan dan cadangan `.bak-p26`. `tunggu-ci.sh --help` berhasil dari alat lokal. |

GitHub dan Codex sungguhan tidak dipanggil oleh tes. Berkas kerja `agents.json`, `papan.json`, dan `tugas-ok.json` tidak diubah saat uji. Typecheck, lint, tes unit, dan build lokal lulus. Playwright tidak relevan untuk alat PM. Ujung-ke-ujung pada run GitHub sungguhan dan notifikasi chat PM setelah hasil final masih menunggu CI yang dijalankan PM.

## Tambahan 9 Des — Verifikasi tahap Main

Data Git dan GitHub nyata menunjukkan ketiga kartu berubah dari `✗Main` akibat run terbaru `48129783144` menjadi `✓Main` dengan bukti sukses `48128727610`.

| Tugas | Commit gabungan | Run hijau saat gabung |
| --- | --- | --- |
| P21k | `000d79b` | `48110209784` |
| P22 | `dc9d289` | `47930562470` |
| P22b | `0517297` | `47975321852` |

Kotak CI global tetap menampilkan `✗ failed 89c8577` dari data yang sama. Tes tiruan memeriksa riwayat hijau disusul merah atau aktif, gagal pertama, antre/berjalan, serta run cancelled/skipped. Papan, status Done otomatis, dan cek PM ikut diperiksa. Hasil nyata diverifikasi lewat render lokal menggunakan snapshot API GitHub, tanpa memicu run.

56 tes Python lulus. Satu ekspektasi di suite lokal `tes_pantau.py` diperbarui agar kegagalan susulan tidak membatalkan status hijau. Pengujian untuk aturan baru disalin ke repo sebagai `tes_p26b.py`. Typecheck, lint, tes unit, dan build lulus. `cek-pm.sh` terpasang berhasil membaca data nyata dalam 8 baris.
