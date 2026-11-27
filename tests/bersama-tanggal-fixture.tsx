import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { KartuCatatan } from "../apps/web/app/central-kitchen/_bersama/kartu-catatan";
import { RentangTanggal, type Periode } from "../apps/web/app/central-kitchen/_bersama/rentang-tanggal";
import { AksiBaris } from "../apps/web/app/central-kitchen/_bersama/aksi-baris";

function Uji() {
  const semua = new URLSearchParams(location.search).has("semua");
  const [nilai, aturNilai] = useState<Periode>(semua ? ["", ""] : ["2026-11-01", "2026-11-30"]);
  const [aksi, aturAksi] = useState("");
  return (
    <main className="space-y-4 p-4">
      <h1>Komponen Central Kitchen</h1>
      <RentangTanggal nilai={nilai} ubah={(mulai, sampai) => aturNilai([mulai, sampai])} semuaTanggal={semua} />
      <KartuCatatan bacaSaja defaultValue="Dokumen tersimpan" />
      <AksiBaris
        nama="Bahan uji"
        jumlahMaks={3}
        tindakan={[
          { nama: "Lihat", ikon: Eye, jalankan: () => aturAksi("Lihat") },
        ]}
      />
      <AksiBaris
        nama="Bahan lengkap"
        jumlahMaks={3}
        tindakan={[
          { nama: "Lihat", ikon: Eye, jalankan: () => aturAksi("Lihat") },
          { nama: "Ubah", ikon: Pencil, jalankan: () => aturAksi("Ubah") },
          { nama: "Hapus", ikon: Trash2, jalankan: () => aturAksi("Hapus") },
        ]}
      />
      <p role="status">{aksi}</p>
    </main>
  );
}

createRoot(document.querySelector("#root")!).render(<Uji />);
