# Panduan: sewa VPS IDCloudHost untuk runner CI

> **Ditunda (Owner 8 Des, 1 A):** tunggu hasil CI setelah P21g. Bila mesin tetap perlu, pilihan utama Mac mini M4 16 GB (tanpa perubahan CI); panduan VPS ini cadangan.

> PM 8 Des 2026, Owner 1 A: percobaan 1 bulan, Cloud VPS 4 inti / 16 GB. Tujuan: memindahkan sebagian tes otomatis dari Mac supaya Mac lebih ringan dan tes Safari tidak goyah karena laptop sibuk.

## Bagian Owner (sekali saja)
1. **Cek harga dulu** di idcloudhost.com → Cloud VPS. Pastikan 4 vCPU, 16 GB RAM, disk ≥ 80 GB, lokasi Jakarta, dan harga bulanannya masih di bawah ±Rp500 ribu. Catat apakah CPU *shared* atau *dedicated*.
2. **Daftar akun dan isi saldo/bayar.** (Email, password, kode verifikasi, dan pembayaran Anda kerjakan sendiri; jangan ditempel ke chat.)
3. **Buat VPS baru:**
   - Sistem operasi: **Ubuntu 24.04**.
   - Ukuran: 4 vCPU, 16 GB RAM, disk 80–120 GB.
   - Lokasi: Jakarta.
   - Nama: `ssn-runner-1`.
   - **Login/autentikasi: pilih "SSH key"**, lalu tempel kunci publik dari Mac. Cara menyalinnya: di Terminal ketik `pbcopy < ~/.ssh/ssn_runner_vps.pub`, lalu tempel (Cmd+V) di kolom SSH key. Kunci publik ini aman ditempel; kunci rahasianya tetap di Mac.
   - Bila hanya ada pilihan password: buat password apa saja, **jangan kirim ke chat**; PM akan memberi langkah memasang kunci lewat konsol web.
4. **Kirim ke chat PM hanya alamat IP publik** VPS-nya (contoh `103.x.x.x`).

## Bagian PM dan agent (setelah IP diterima)
1. PM masuk lewat SSH memakai kunci `~/.ssh/ssn_runner_vps`, mengamankan server (update, firewall hanya SSH, login password dimatikan).
2. Pasang Docker, Node/pnpm, Supabase CLI, browser Playwright (Chromium + WebKit Linux).
3. Daftarkan sebagai runner GitHub Actions dengan label `ssn-linux` (token pendaftaran diambil PM lewat `gh`, tidak lewat Owner).
4. Agent mengerjakan brief P21j: CI bisa memakai runner Linux ini sebagai runner tambahan.
5. Percobaan 1–2 minggu: bandingkan lama CI dan jumlah tes goyah. Bila tidak membantu, VPS dihapus (Owner menghapus di panel IDCloudHost supaya tagihan berhenti).
