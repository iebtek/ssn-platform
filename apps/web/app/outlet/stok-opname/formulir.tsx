import { useCallback, useEffect, useRef, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { DialogHapus, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian as IsianField, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { formHalaman } from "../../central-kitchen/_bersama/tabel";
import { useHP } from "../../central-kitchen/_bersama/tabel-geser";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { hariIni, type Barang } from "../../central-kitchen/inventori-stok/data";
import { RincianOpname } from "../../central-kitchen/stok-opname/rincian-opname";
import { jumlah, type Isian } from "../../central-kitchen/stok-opname/transaksi";
import { rpcOutlet } from "../_bersama/data-outlet";
import { alamatOpname, jadwalOpname, rincianOpname, rpcOpname, type DetailOpname, type OpsiOpname } from "./data";
import { KartuBarangHP } from "./kartu-barang-hp";
import { PemilihBarang } from "./pemilih-barang";

type BarangDihitung = { opsi: OpsiOpname; isian: Isian };

function barisKosong(opsi: OpsiOpname): BarangDihitung {
  return { opsi, isian: { id: opsi.id, jenis: "bahan", rincian: {}, qty: "", satuan: "", alasan: "", catatan: "" } };
}

const ambilOutlet = () => rpcOutlet("outlet_pilihan");

export function Formulir({ awal, outletAwal, outletAktif, crew, isiJadwal, kembali, selesai }: {
  awal: DetailOpname | null; outletAwal: string; outletAktif: string; crew: boolean; isiJadwal: boolean;
  kembali: () => void; selesai: (id: string,pesan: string) => void;
}) {
  const hp = useHP();
  const { batal, dialog: dialogBatal } = useBatalUbah();
  const [outlet,setOutlet] = useState(awal?.outlet_id ?? outletAwal);
  const [tanggal,setTanggal] = useState(awal?.tanggal ?? hariIni);
  const [catatan,setCatatan] = useState(awal?.catatan ?? "");
  const [baris,setBaris] = useState<BarangDihitung[]>(() => {
    if (!awal) return [];
    const rincian = rincianOpname(awal);
    return awal.baris.map((b,i) => ({
      isian: rincian.baris[i].row,
      opsi: { id: b.bahan_id, nama: b.nama, sku: "", satuan_dasar: b.satuan_dasar, satuan: b.satuan },
    }));
  });
  const [dialog,setDialog] = useState<"barang" | "outlet" | "final" | "hapus" | null>(null);
  const [tujuan,setTujuan] = useState("");
  const [galat,setGalat] = useState("");
  const [sibuk,setSibuk] = useState(false);
  const menyimpan = useRef(false);
  const jadwalDimuat = useRef("");
  const permintaan = useRef<{ muatan: string; id: string } | null>(null);
  const snapshot = JSON.stringify([outlet,tanggal,catatan,baris.map((b) => b.isian)]);
  const semula = useRef(snapshot);
  const outletList = useMuatDaftar(ambilOutlet);
  const ambilBarang = useCallback(() => !outlet ? Promise.resolve([]) : rpcOpname("outlet_opsi_opname",{
    outlet_id: outlet, tanggal, ...(awal ? { id: awal.id } : {}),
  }), [outlet,tanggal,awal]);
  const opsiBarang = useMuatDaftar(ambilBarang);
  const katalog = opsiBarang.data ?? [];
  const pilihan = (outletList.data?.pilihan ?? []).filter((o) => o.id !== "00" && o.id !== "HO" && (o.aktif || o.status === "Belum lengkap") && o.status !== "Tutup");
  const outletNama = awal?.outlet_nama ?? outletList.data?.pilihan.find((o) => o.id === outlet)?.nama;
  const peta = new Map<string, Barang>(baris.map(({ opsi }) => [opsi.id,{
    id: opsi.id, jenis: "bahan", nama: opsi.nama, sku: opsi.sku, kategori: "", dasar: opsi.satuan_dasar,
    satuan: opsi.satuan, saldo: 0, min: null, monitor: false, bolehPilih: true,
  }]));
  const saldo = crew || opsiBarang.menyegarkan ? undefined
    : new Map(katalog.flatMap((o) => o.stok_sistem == null ? [] : [[o.id,o.stok_sistem]]));
  const stokAwal = saldo && new Set(katalog.filter((o) => o.awal).map((o) => o.id));
  const perubahanSatuan: Record<string,string> = {};
  if (opsiBarang.data && !opsiBarang.menyegarkan) {
    for (const { opsi } of baris) {
      const baru = katalog.find((o) => o.id === opsi.id);
      if (!baru) perubahanSatuan[opsi.id] = "Barang sudah tidak berlaku di outlet. Keluarkan dari dokumen.";
      else if (opsi.satuan.some((s) => !baru.satuan.some((n) => n.id === s.id && n.nama === s.nama && n.faktor === s.faktor))) {
        perubahanSatuan[opsi.id] = "Satuan berubah. Keluarkan barang, lalu pilih dan hitung ulang.";
      }
    }
  }

  useEffect(() => {
    if (!isiJadwal || !outlet || !opsiBarang.data || opsiBarang.menyegarkan || jadwalDimuat.current === outlet) return;
    let aktif = true;
    const barang = opsiBarang.data;
    void jadwalOpname(outlet).then((jadwal) => {
      if (!aktif) return;
      jadwalDimuat.current = outlet;
      const perlu = new Set(jadwal.baris.filter((b) => b.status === "belum" || b.status === "terlewat").map((b) => b.item_id));
      setBaris((lama) => [...lama,...barang.filter((o) => perlu.has(o.id) && !lama.some((b) => b.opsi.id === o.id)).map(barisKosong)]);
    }).catch((e: Error) => { if (aktif) setGalat(e.message); });
    return () => { aktif = false; };
  }, [isiJadwal,outlet,opsiBarang.data,opsiBarang.menyegarkan]);

  function pilihOutlet(baru: string) {
    if (baru === outlet) return;
    setGalat("");
    if (!baris.length) setOutlet(baru);
    else { setTujuan(baru); setDialog("outlet"); }
  }
  function ubahBaris(id: string, patch: Partial<Isian>) {
    setBaris((lama) => lama.map((b) => b.opsi.id === id ? { ...b,isian: { ...b.isian,...patch } } : b));
  }
  function hapusBaris(id: string) {
    setBaris((lama) => lama.filter((b) => b.opsi.id !== id));
  }
  function pilihBarang(ids: string[]) {
    setBaris(ids.flatMap((id) => {
      const lama = baris.find((b) => b.opsi.id === id);
      const opsi = katalog.find((o) => o.id === id);
      return lama ? [lama] : opsi ? [barisKosong(opsi)] : [];
    }));
    setDialog(null);
  }
  function keluar() {
    batal(snapshot !== semula.current,kembali);
  }

  async function simpan(final: boolean) {
    if (menyimpan.current) return;
    setDialog(null);
    if (!outlet) { setGalat("Pilih outlet terlebih dahulu."); return; }
    if (!tanggal) { setGalat("Isi tanggal dokumen."); return; }
    if (Object.keys(perubahanSatuan).length) { setGalat("Periksa barang dan satuan yang berubah."); return; }
    menyimpan.current = true;
    setSibuk(true);
    setGalat("");
    try {
      const muatan = {
        ...(awal ? { id: awal.id,revisi: awal.revisi } : {}),
        outlet_id: outlet,tanggal,catatan,final,baris: baris.map(({ opsi,isian }) => ({
          bahan_id: opsi.id,catatan: isian.catatan,satuan: opsi.satuan.map((s) => ({
            ...s,jumlah: jumlah(isian.rincian[s.nama] ?? ""),
          })),
        })),
      };
      const data = JSON.stringify(muatan);
      if (permintaan.current?.muatan !== data) permintaan.current = { muatan: data,id: crypto.randomUUID() };
      const hasil = await rpcOpname("outlet_simpan_opname",{ ...muatan,permintaan: permintaan.current.id });
      const pesan = final ? "Opname disimpan final." : "Draf disimpan.";
      selesai(hasil.id,outletAktif && outletAktif !== "semua" && outletAktif !== hasil.outlet_id
        ? pesan + " Dokumen berada di luar filter outlet aktif." : pesan);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Opname gagal disimpan.");
    } finally {
      menyimpan.current = false;
      setSibuk(false);
    }
  }

  async function hapus() {
    if (!awal || menyimpan.current) return;
    menyimpan.current = true;
    setSibuk(true);
    try {
      const muatan = "hapus:" + awal.id + ":" + awal.revisi;
      if (permintaan.current?.muatan !== muatan) permintaan.current = { muatan,id: crypto.randomUUID() };
      await rpcOpname("outlet_hapus_opname",{ id: awal.id,revisi: awal.revisi,permintaan: permintaan.current.id });
      selesai("","Draf dihapus.");
    } catch (e) {
      setDialog(null);
      setGalat(e instanceof Error ? e.message : "Draf gagal dihapus.");
    } finally {
      menyimpan.current = false;
      setSibuk(false);
    }
  }

  return <section className={formHalaman + " print:hidden"}>
    <KepalaDetail judul="Stok Opname" status="Draf" identitas={awal?.nomor}
      kembali={<KembaliInduk judul={awal ? "Detail Stok Opname" : "Stok Opname"} href={alamatOpname} kembali={keluar} />} />
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Informasi Dokumen</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <IsianField label="Outlet *">{awal || crew
          ? outletNama && labelOutlet(outlet,outletNama)
          : <Pilihan cari label="Outlet" value={outlet} disabled={sibuk || !outletList.data}
              opsi={pilihan.map((o) => ({ value: o.id,label: labelOutlet(o.id,o.nama) }))} ubah={pilihOutlet} />}</IsianField>
        <IsianField label="Tanggal *"><PilihTanggal id="tanggal" nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></IsianField>
      </div>
      {outletList.galat && <GalatMuat galat={outletList.galat} coba={outletList.muat} ulangGalatBiasa />}
    </Card>
    <Card className={kartuIsian + " min-w-0"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Barang Dihitung</h2>
        <TombolAksi aksi="ubah" disabled={sibuk || !outlet || !opsiBarang.data || opsiBarang.menyegarkan}
          onClick={() => setDialog("barang")}>Atur Barang</TombolAksi>
      </div>
      {opsiBarang.galat && <GalatMuat galat={opsiBarang.galat} coba={opsiBarang.muat} ulangGalatBiasa />}
      {hp ? <KartuBarangHP barang={peta} rows={baris.map((b) => b.isian)} saldo={saldo} stokAwal={stokAwal} galat={perubahanSatuan}
        sembunyikanSistem={crew} ubah={ubahBaris} hapus={hapusBaris} />
        : <RincianOpname barang={peta} rows={baris.map((b) => b.isian)} saldo={saldo} stokAwal={stokAwal} galat={perubahanSatuan}
          sembunyikanSistem={crew} ubah={ubahBaris} hapus={hapusBaris} />}
    </Card>
    <KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} disabled={sibuk} />
    <BilahAksi label="Tombol bawah" pisahkanAksi={!!awal} sekunder={[
      awal && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") },
      { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: keluar },
      { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => void simpan(false) },
    ]} utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog("final")}>Simpan Final</TombolAksi>} />
    {dialogBatal}
    {awal && <DialogHapus open={dialog === "hapus"} nama="draf stok opname"
      identitas={[{ label: "Nomor", value: awal.nomor }]} deskripsi="Draf dihapus permanen. Nomornya tidak dipakai ulang."
      sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={hapus} />}
    {dialog === "barang" && <PemilihBarang katalog={katalog} nilai={baris.map((b) => b.opsi.id)}
      tutup={() => setDialog(null)} terapkan={pilihBarang} />}
    <AlertDialog open={dialog === "outlet" || dialog === "final"} onOpenChange={(o) => { if (!o && !sibuk) setDialog(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{dialog === "outlet" ? "Ganti outlet?" : "Simpan final?"}</AlertDialogTitle>
          <AlertDialogDescription>{dialog === "outlet" ? "Barang dan angka hitungan untuk outlet lama akan dikosongkan."
            : "Dokumen final memperbarui saldo stok."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel>
          {dialog === "outlet" ? <Button onClick={() => {
            setOutlet(tujuan); setBaris([]); setDialog(null);
          }}>Ganti outlet</Button> : <Button disabled={sibuk} onClick={() => void simpan(true)}>Ya, simpan</Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}
