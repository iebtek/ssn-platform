import { useState } from "react";
import { Users } from "lucide-react";
import { formatNamaOrang, formatNumber, formatRupiah } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "../../gaya/b/_ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import {
  bagiPerOutlet, bagianAktual,
} from "../../../../../packages/domain/src/hrd/penyesuaian-gaji";
import type { PegawaiTersaji } from "../../../../../packages/domain/src/hrd/rekap-gaji";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { editRupiah, isiRupiah, kunciRencana, rencanaKosong, type PilihanBagi, type RencanaBagi } from "./data";

const labelJenis = { reward_checkpoint: "Reward Checkpoint", selisih_stok: "Selisih stok" };
const kolom = ["Nama", "Hari masuk", "Bagian (Rp)"];
const kolomAngka = kolom.slice(1);

type Bagian = ReturnType<typeof bagiPerOutlet>;
type Properti = {
  sibuk: boolean; outletAwal: string; outletOpsi: { value: string; label: string }[];
  orang: readonly PegawaiTersaji[]; checkpoint: Record<string, boolean>;
  pembagian: Record<string, RencanaBagi>;
  masukkan: (rencana: RencanaBagi, bagian: Bagian) => void;
};

export function berhakReward(orang: PegawaiTersaji) {
  return orang.hasil?.komponen.berhakTunjangan === 1;
}

export function BagiPerOutlet({ sibuk, masukkan, ...props }: Properti) {
  const [buka, aturBuka] = useState(false);
  const [terakhir, aturTerakhir] = useState<PilihanBagi>();

  return <Dialog open={buka} onOpenChange={aturBuka}>
    <DialogTrigger render={<Button type="button" variant="outline" disabled={sibuk || !props.outletOpsi.length}>
      <Users aria-hidden />Bagi per Outlet
    </Button>} />
    {buka && <DialogBagi {...props} awal={{
      jenis: terakhir?.jenis ?? "reward_checkpoint",
      outlet_id: props.outletAwal || terakhir?.outlet_id || props.outletOpsi[0]?.value || "",
    }} terapkan={(rencana, bagian) => {
      aturTerakhir({ jenis: rencana.jenis, outlet_id: rencana.outlet_id });
      masukkan(rencana, bagian);
      aturBuka(false);
    }} />}
  </Dialog>;
}

function DialogBagi({ awal, outletOpsi, orang, checkpoint, pembagian, terapkan }: Omit<Properti, "sibuk" | "outletAwal" | "masukkan"> & {
  awal: PilihanBagi; terapkan: Properti["masukkan"];
}) {
  const [pilihan, aturPilihan] = useState(awal);
  const [page, setPage] = useState(1);
  const [drafRencana, aturDrafRencana] = useState<Record<string, RencanaBagi>>({});
  const { jenis, outlet_id } = pilihan;
  const kunci = kunciRencana(pilihan);
  const rewardMati = jenis === "reward_checkpoint" && !checkpoint[outlet_id];
  const tim = orang.flatMap((o) => {
    if (rewardMati || o.outlet_id !== outlet_id || o.ringkasanHadir === null) return [];
    if (jenis === "reward_checkpoint" && !berhakReward(o)) return [];
    return [{ id: o.id, nama: formatNamaOrang(o.nama), hari: o.ringkasanHadir, berhakReward: berhakReward(o) }];
  });
  const rencana = drafRencana[kunci] ?? pembagian[kunci] ?? rencanaKosong(pilihan);
  const bagian = bagianAktual(bagiPerOutlet(jenis, rencana.total ?? 0, tim), rencana.manual);
  const aktual = bagian.reduce((n, b) => n + b.nominal, 0);
  const totalHari = tim.reduce((n, o) => n + o.hari, 0);

  function pilih(berikut: PilihanBagi) {
    aturPilihan(berikut);
    setPage(1);
  }

  function ubah(rencanaBaru: RencanaBagi) {
    aturDrafRencana((lama) => ({ ...lama, [kunci]: rencanaBaru }));
  }

  return <DialogContent className="max-h-[85dvh] min-w-0 grid-cols-1 overflow-y-auto sm:max-w-2xl">
    <DialogHeader>
      <DialogTitle>Bagi per Outlet</DialogTitle>
      <DialogDescription>Total Outlet dibagi ke tim sesuai hari masuk. Bagian tiap orang bisa diubah.</DialogDescription>
    </DialogHeader>
    <div className="grid min-w-0 gap-3">
      <div className="grid gap-1">
        <span id="p55-jenis" className="text-sm font-medium">Jenis</span>
        <ToggleGroup type="single" variant="outline" aria-labelledby="p55-jenis" value={jenis} className="flex-wrap"
          onValueChange={(v) => {
            if (v === "reward_checkpoint" || v === "selisih_stok") pilih({ jenis: v, outlet_id });
          }}>
          <ToggleGroupItem value="reward_checkpoint">Reward Checkpoint (+)</ToggleGroupItem>
          <ToggleGroupItem value="selisih_stok">Selisih stok (−)</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="grid min-w-0 gap-1">
          <label htmlFor="p55-outlet" className="text-sm font-medium">Outlet</label>
          <Pilihan id="p55-outlet" label="Outlet pembagian" value={outlet_id} opsi={outletOpsi}
            ubah={(v) => pilih({ jenis, outlet_id: v })} />
        </div>
        <div className="grid min-w-0 gap-1">
          <label htmlFor="p55-total" className="text-sm font-medium">Total {labelJenis[jenis]} Outlet</label>
          <InputAngka id="p55-total" className="bg-background text-right tabular-nums" desimal={0}
            disabled={rewardMati} value={rewardMati || rencana.total === 0 ? "0" : isiRupiah(rencana.total)} ubah={(teks) => editRupiah(teks, (total) => ubah({ ...rencana, total }))} />
        </div>
      </div>
    </div>
    <TabelCK judul="Pratinjau pembagian" kolom={kolom} kolomAngka={kolomAngka}
      toolbar={null} page={page} setPage={setPage} kosong={{ judul: rewardMati ? "Bonus checkpoint tidak aktif" : "Belum ada anggota yang bisa dibagi" }}
      rows={tim.map(({ id, hari, nama }, indeks) => ({ id, sel: [
        <TeksSel key="nama" className="max-w-28 sm:max-w-44" bukaSaatDiketuk>{nama}</TeksSel>, formatNumber(hari),
        <InputAngka key="bagian" aria-label={"Bagian " + nama} className="w-28 bg-background text-right tabular-nums"
          desimal={0} value={formatNumber(bagian[indeks].nominal)} ubah={(teks) => editRupiah(teks, (nominal) =>
            ubah({ ...rencana, manual: { ...rencana.manual, [id]: nominal } }))} />,
      ] }))} />
    <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
      Total aktual <strong className="tabular-nums">{formatRupiah(aktual)}</strong> · {formatNumber(totalHari)} hari masuk
      {!!tim.length && totalHari === 0 && " · Bagian otomatis Rp0"}
    </p>
    <DialogFooter>
      <DialogClose render={<TombolAksi type="button" aksi="batal">Batal</TombolAksi>} />
      <TombolAksi type="button" aksi="simpan" utama disabled={!bagian.length || rencana.total === null}
        onClick={() => terapkan(rencana, bagian)}>Masukkan ke tabel</TombolAksi>
    </DialogFooter>
  </DialogContent>;
}
