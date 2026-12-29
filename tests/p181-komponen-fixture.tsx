import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../packages/ui/src/components/button";
import { PopupPilihBarang, type BarisPopupPilih } from "../apps/web/app/central-kitchen/_bersama/popup-pilih-barang";
import { Pilihan } from "../apps/web/app/central-kitchen/_bersama/pilihan";
import { TableCell, TableRow } from "../apps/web/app/central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../apps/web/app/central-kitchen/_bersama/tabel-pilihan";

type BarangUji = { nama: string; sku: string; kategori: "Kering" | "Segar" };

const semuaBarang: BarisPopupPilih<BarangUji>[] = Array.from({ length: 18 }, (_, i) => {
  const no = i + 1;
  const kategori: "Kering" | "Segar" = no % 2 === 0 ? "Segar" : "Kering";
  return {
    id: "b" + no,
    teksCari: "Barang " + no + " SKU-" + String(no).padStart(3, "0"),
    isi: { nama: "Barang " + no, sku: "SKU-" + String(no).padStart(3, "0"), kategori },
  };
});

const opsiPemasok = [
  { value: "11111111-aaaa-4111-8111-111111111111", label: "Saus Pedas" },
  { value: "22222222-bbbb-4222-8222-222222222222", label: "Saus Pedas" },
  { value: "33333333-cccc-4333-8333-333333333333", label: "Minyak Goreng" },
];

function UjiP181() {
  const [buka, setBuka] = useState(false);
  const [pakaiPagination, setPakaiPagination] = useState(false);
  const [gagal, setGagal] = useState(false);
  const [terpilih, setTerpilih] = useState<string[]>(["b1"]);
  const [kategori, setKategori] = useState<"Semua" | "Kering" | "Segar">("Semua");
  const [halaman, setHalaman] = useState(1);
  const [pemasok, setPemasok] = useState(opsiPemasok[2]!.value);

  const tersaring = kategori === "Semua" ? semuaBarang : semuaBarang.filter((b) => b.isi.kategori === kategori);
  const perHalaman = 10;
  const totalHal = Math.max(1, Math.ceil(tersaring.length / perHalaman));
  const baris = tersaring.slice((halaman - 1) * perHalaman, halaman * perHalaman);

  return (
    <main className="space-y-4 p-4">
      <h1>Uji Komponen P181</h1>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setTerpilih(["b2"])}>
          Setel terpilih B2
        </Button>
        <Button type="button" onClick={() => setBuka(true)}>
          Buka popup
        </Button>
        <Button type="button" onClick={() => { setPakaiPagination(true); setGagal(true); setBuka(true); }}>
          Buka popup berhalaman
        </Button>
      </div>
      <p data-testid="terpilih">{terpilih.join(",")}</p>

      <PopupPilihBarang
        buka={buka}
        ubahBuka={setBuka}
        baris={pakaiPagination ? tersaring.map((b) => ({
          ...b, kelompok: { id: "bahan", judul: "Bahan uji" },
        })) : baris}
        terpilih={terpilih}
        ubahTerpilih={setTerpilih}
        kolom={["Pilih", "Barang", pakaiPagination ? { judul: "Kategori", className: "max-sm:hidden" } : "Kategori"]}
        pakaiPagination={pakaiPagination}
        tampilkanJumlah={pakaiPagination}
        bekukanKolom={pakaiPagination}
        galat={gagal ? { pesan: "Katalog gagal dimuat", coba: () => setGagal(false) } : undefined}
        pesanKosong={(cari, reset) => <Button type="button" onClick={reset}>Hapus pencarian {cari}</Button>}
        saringanKategori={
          <div role="group" aria-label="Saringan kategori" className="flex flex-wrap gap-2">
            {(["Semua", "Kering", "Segar"] as const).map((k) => (
              <Button
                key={k}
                type="button"
                size="sm"
                variant={kategori === k ? "default" : "outline"}
                onClick={() => {
                  setKategori(k);
                  setHalaman(1);
                }}
              >
                {k}
              </Button>
            ))}
          </div>
        }
        pagination={
          <div role="navigation" aria-label="Pagination popup" className="flex items-center justify-between gap-2 text-xs">
            <span>Halaman {halaman} dari {totalHal}</span>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" disabled={halaman <= 1} onClick={() => setHalaman((h) => h - 1)}>
                Sebelumnya
              </Button>
              <Button type="button" size="sm" variant="outline" disabled={halaman >= totalHal} onClick={() => setHalaman((h) => h + 1)}>
                Berikutnya
              </Button>
            </div>
          </div>
        }
        render={(item, pilih, ubah) => (
          <TableRow key={item.id}>
            <TableCell>
              <CentangTabel label={"Pilih " + item.isi.nama} terpilih={pilih} ubah={ubah} />
            </TableCell>
            <TableCell>
              <span className="font-medium">{item.isi.nama}</span>
              <span className="block text-xs text-muted-foreground">{item.isi.sku}</span>
            </TableCell>
            <TableCell className={pakaiPagination ? "max-sm:hidden" : undefined}>{item.isi.kategori}</TableCell>
          </TableRow>
        )}
      />

      <form className="max-w-xs space-y-2">
        <Pilihan
          cari
          name="pemasok"
          label="Pemasok"
          placeholder="Pilih pemasok"
          value={pemasok}
          ubah={setPemasok}
          opsi={opsiPemasok}
        />
        <p data-testid="pilihan-nilai">{pemasok}</p>
      </form>
    </main>
  );
}

createRoot(document.querySelector("#root")!).render(<UjiP181 />);
