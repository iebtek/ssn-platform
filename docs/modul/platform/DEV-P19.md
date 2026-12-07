# DEV P19 — Pemilihan runner CI

Pemilih otomatis memakai GitHub bila semua runner laptop yang tersedia sedang sibuk, tidak ada runner laptop online yang kosong, atau ada antrean laptop, selama penggunaan Actions bulan UTC berjalan masih di bawah 1.500 menit. Laptop tetap dipilih bila ada kapasitas kosong tanpa antrean, batas sudah tercapai, atau data billing, runner, atau antrean tidak tersedia.

Batas dibandingkan langsung dengan menit yang dilaporkan API. Perhitungan cadangan pemilih, cadangan per run, dan jumlah run hosted aktif dihapus. Antrean tetap menghitung run CI dan Migrasi dengan job berlabel laptop. Ringkasan mencatat menit yang dilaporkan dan alasan pilihan, atau alasan angka tidak tersedia. `CI_RUNNER=github` tetap memaksa GitHub.

Keputusan memakai angka billing saat pemilih berjalan. Karena laporan bisa tertunda dan beberapa run bisa mulai berdekatan, ambang ini bukan batas penagihan mutlak. Pengaturan dan batas waktu workflow tetap seperti sebelumnya.
