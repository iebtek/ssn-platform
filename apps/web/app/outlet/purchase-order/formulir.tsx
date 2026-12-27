import { useCallback, useRef, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { DialogHapus, DialogVoid, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { KepalaDetail, nomorOtomatis } from "../../central-kitchen/_bersama/kepala-detail";
import { Isian, KembaliInduk, PesanInduk, galat as bacaGalat } from "../../central-kitchen/_bersama/induk";
import { formatRupiah, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { LampiranWhatsApp, tanggalPesanWA } from "../../central-kitchen/_bersama/kirim-wa";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { RiwayatStatus } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { PanelPengambilan, usePengambilan } from "../../central-kitchen/faktur-pembelian/pengambilan";
import { TabelCetakPembelian } from "../../central-kitchen/purchase-order/cetak";
import { Card } from "../../gaya/b/_ui/card";
import { tanggalHariIniWIB } from "../_bersama/data-bahan";
import { rpcOutlet } from "../_bersama/data-outlet";
import { BarangDipesan } from "./barang";
import { aksiPO, hargaAwal, muatanPO, rpcPO, subtotal, teksAngka, type AksiPO, type DetailPO, type IsianPO } from "./data";

const muatOutlet = () => rpcOutlet("outlet_pilihan");
const modeDialog = ["hapus","final","void","cetak","wa"] as const;
type Mode = typeof modeDialog[number];
function jenisDialog(aksi: AksiPO): aksi is Mode {
  return modeDialog.some((v) => v===aksi);
}

function CetakPO({ p }: { p: DetailPO }) {
  return <TabelCetakPembelian kelas="po-cetak" judul="Purchase Order" unit="Outlet" merek="seblak-ngambek"
    tandaTangan={["Dibuat","Disetujui"]} isian={[
      ["Nomor",p.nomor], ["Tanggal",formatTanggal(p.tanggal)], ["Status",p.status], ["Supplier",p.supplier_nama],
      ["Outlet tujuan",labelOutlet(p.outlet_id,p.outlet_nama)], ["Dibuat oleh",p.pencatat ?? "—"],
      ["Catatan",p.catatan], ...(p.alasan_void ? [["Alasan Void",p.alasan_void] as [string,string]] : []),
    ]} baris={p.baris.map((r) => ({ nama:r.nama, jumlah:r.qty ?? 0, satuan:r.satuan,
      harga:r.harga_satuan ?? 0, subtotal:r.subtotal ?? 0 }))} total={p.total} />;
}

function KirimPO({ p, tutup }: { p: DetailPO; tutup: () => void }) {
  const ambil = useCallback(() => rpcPO("outlet_izin_kirim_po",{ id:p.id }), [p.id]);
  const izin = useMuatDaftar(ambil);
  if (!izin.data) return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent><DialogHeader><DialogTitle>Kirim WhatsApp</DialogTitle>
      <DialogDescription>{p.nomor}</DialogDescription></DialogHeader>
      {izin.galat ? <GalatMuat galat={izin.galat} coba={izin.muat} ulangGalatBiasa /> : <GarisMemuat />}
      <DialogFooter><Button variant="outline" onClick={tutup}>Batal</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
  return <LampiranWhatsApp tutup={tutup} dokumen={{
    judul:"Kirim " + p.nomor + " ke WhatsApp", namaPenerima:p.supplier_nama, telepon:izin.data,
    pesan:"Halo " + p.supplier_nama + ",\nberikut Purchase Order " + p.nomor + " tanggal " + tanggalPesanWA(p.tanggal) +
      " (" + p.baris.length + " barang, total " + formatRupiah(p.total) + ").\nMohon dikonfirmasi. Terima kasih.\n— Seblak Ngambek",
    berkas:p.nomor.replaceAll("/","-") + ".pdf", tampilanCetak:".po-cetak",
  }} />;
}

export function Formulir({ awal, aksiAwal, outlet, bolehUbah, pesan, kembali, selesai }: {
  awal: DetailPO | null; aksiAwal: AksiPO; outlet: string; bolehUbah: boolean; pesan: string;
  kembali: () => void; selesai: (id: string, pesan: string) => void;
}) {
  const tindakan = awal ? aksiPO(awal,bolehUbah) : [];
  const [edit, setEdit] = useState(() => bolehUbah && (!awal || tindakan.includes("ubah") && aksiAwal==="ubah"));
  const [dialog, setDialog] = useState<Mode | null>(() => jenisDialog(aksiAwal) && tindakan.includes(aksiAwal) ? aksiAwal : null);
  const [isianAwal] = useState<IsianPO>(() => ({
    outlet_id:awal?.outlet_id ?? (outlet==="semua" ? "" : outlet), tanggal:awal?.tanggal ?? tanggalHariIniWIB(),
    supplier:awal ? awal.supplier_id ?? "CK" : "", catatan:awal?.catatan ?? "",
    baris:awal?.baris.map((r) => ({ bahan:r.bahan_id, satuan:"", qty:teksAngka(r.qty), harga:teksAngka(r.harga_satuan), asal:r })) ?? [],
  }));
  const [isian, setIsian] = useState(isianAwal);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [sukses, setSukses] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const sedangSimpan = useRef(false);
  const permintaan = useRef({ isi:"", id:"" });
  const [gantiOutlet, setGantiOutlet] = useState<string>();
  const batal = useBatalUbah();
  const outlets = useMuatDaftar(muatOutlet);
  const kebutuhanKatalog = edit || dialog==="final" ? isian.outlet_id : "";
  const ambilOpsi = useCallback(() => rpcPO("outlet_opsi_po",{ outlet_id:kebutuhanKatalog || undefined }), [kebutuhanKatalog]);
  const opsi = useMuatDaftar(ambilOpsi);
  const ck = isian.supplier==="CK";
  const pengambilan = usePengambilan(false,!!isian.outlet_id && !!isian.supplier,awal?.id ?? "",!edit,undefined,isian.outlet_id);
  const katalog = opsi.data?.bahan ?? [];
  const pemasok = opsi.data?.supplier ?? [];
  const pilihanOutlet = outlets.data?.pilihan ?? [];
  const tersedia = pilihanOutlet.filter((o) => (o.aktif || o.status==="Belum lengkap") && o.status!=="Tutup");
  const namaOutlet = pilihanOutlet.find((o) => o.id===isian.outlet_id)?.nama ?? awal?.outlet_nama;
  const namaSupplier = pemasok.find((s) => s.id===isian.supplier)?.nama ?? awal?.supplier_nama;
  const total = !edit ? awal?.total ?? 0 : isian.baris.reduce((n,r) => {
    const satuan = katalog.find((b) => b.id===r.bahan)?.satuan.find((u) => u.id===r.satuan || (!r.satuan && u.nama===r.asal?.satuan));
    return n+(subtotal(ck ? { ...r,harga:hargaAwal(satuan,true) } : r) ?? 0);
  },0);
  function ubah(p: Partial<IsianPO>) { setIsian((v) => ({ ...v,...p })); setGalat(""); setSukses(""); }
  function tutup() { if (!sedangSimpan.current) { setDialog(null); setAlasan(""); } }
  function kembaliDariUbah() {
    batal.batal(JSON.stringify(isian)!==JSON.stringify(isianAwal) || pengambilan.perubahan!==undefined,() => {
      if (awal && aksiAwal!=="ubah") { setEdit(false); setIsian(isianAwal); setGalat(""); }
      else kembali();
    });
  }
  function terapkanOutlet(id: string) {
    if (pengambilan.nilai?.tujuan===isian.outlet_id) pengambilan.ubah({ ...pengambilan.nilai,tujuan:id });
    ubah({ outlet_id:id,baris:[] });
    setGantiOutlet(undefined);
  }
  function validasi(final: boolean) {
    if (!isian.outlet_id) return "Pilih outlet tujuan.";
    if (!isian.tanggal) return "Tanggal dokumen wajib diisi.";
    if (!isian.supplier) return "Pilih supplier.";
    if (!ck && pengambilan.galatSimpan) return pengambilan.galatSimpan;
    if (final && !isian.baris.length) return "Final perlu minimal satu barang.";
  }
  function bukaFinal() {
    const salah = validasi(true);
    if (salah) setGalat(salah);
    else { setGalat(""); setDialog("final"); }
  }
  async function aksi(mode: "draf" | "final" | "hapus" | "void") {
    if (sedangSimpan.current || !bolehUbah) return;
    sedangSimpan.current = true;
    setSibuk(true); setGalat(""); setSukses("");
    try {
      if (mode==="hapus" || mode==="void") {
        if (!awal) return;
        const data = { id:awal.id,revisi:awal.revisi };
        if (mode==="hapus") {
          await rpcPO("outlet_hapus_po",data); selesai("",awal.nomor + " dihapus.");
        } else {
          await rpcPO("outlet_void_po",{ ...data,alasan }); selesai(awal.id,"");
        }
      } else {
        const final = mode==="final";
        const salah = validasi(final);
        if (salah) throw new Error(salah);
        const data = muatanPO(isian,katalog,awal,final,"",pengambilan.perubahan);
        const isi = JSON.stringify(data);
        if (permintaan.current.isi!==isi) permintaan.current = { isi,id:crypto.randomUUID() };
        const simpan = await rpcPO("outlet_simpan_po",{ ...data,permintaan:permintaan.current.id });
        const aktif = outlet==="semua" || outlet===isian.outlet_id;
        selesai(simpan.id,aktif ? "" : simpan.nomor + " tersimpan di luar filter outlet yang aktif.");
      }
      setDialog(null);
      setEdit(false);
    } catch (e) {
      setDialog(null);
      setGalat(bacaGalat(e));
    } finally {
      sedangSimpan.current = false;
      setSibuk(false);
    }
  }

  const kegagalan = opsi.galat || outlets.galat;
  return <section className={formHalaman + " min-w-0 [&>*]:shrink-0"}>
    <KepalaDetail kembali={<KembaliInduk judul="Purchase Order" href="/outlet/purchase-order/" kembali={edit ? kembaliDariUbah : kembali} />}
      judul="Purchase Order" status={awal?.status} identitas={awal?.nomor ?? nomorOtomatis} />
    {awal?.alasan_void ? <PesanInduk menunggu>Alasan Void · {awal.alasan_void}</PesanInduk>
      : (sukses || pesan) && <PesanInduk>{sukses || pesan}</PesanInduk>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian + " min-w-0"}>
      <h2 className="font-semibold">Informasi Dokumen</h2>
      {edit && kegagalan && <GalatMuat galat={kegagalan} coba={() => { opsi.muat(); outlets.muat(); }} ulangGalatBiasa />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Isian label="Outlet tujuan *">{edit && !awal ? <Pilihan label="Outlet tujuan" value={isian.outlet_id}
          disabled={sibuk || !outlets.data} placeholder="Pilih outlet tujuan"
          opsi={tersedia.map((o) => ({ value:o.id,label:labelOutlet(o.id,o.nama) }))}
          ubah={(id) => { if (id && id!==isian.outlet_id) { if (isian.baris.length) setGantiOutlet(id); else terapkanOutlet(id); } }} />
          : <span>{namaOutlet ? labelOutlet(isian.outlet_id,namaOutlet) : "—"}</span>}</Isian>
        <Isian label="Tanggal *">{edit ? <PilihTanggal nilai={isian.tanggal} ubah={(tanggal) => ubah({ tanggal })}
          disabled={sibuk} /> : <span>{formatTanggal(isian.tanggal)}</span>}</Isian>
        <Isian label="Supplier *">{edit ? <Pilihan label="Supplier" value={isian.supplier}
          disabled={!isian.outlet_id || sibuk || !opsi.data} placeholder={isian.outlet_id ? "Pilih supplier" : "Pilih outlet lebih dulu"}
          opsi={pemasok.filter((s) => s.status==="aktif" || s.id===isian.supplier).map((s) => ({ value:s.id,label:s.nama }))}
          ubah={(supplier) => {
            if (!supplier) return;
            if (supplier==="CK" && pengambilan.nilai) pengambilan.ubah(null);
            ubah({ supplier,baris:isian.baris.map((r) => {
              const u = katalog.find((b) => b.id===r.bahan)?.satuan.find((s) => s.id===r.satuan || (!r.satuan && s.nama===r.asal?.satuan));
              return { ...r,harga:hargaAwal(u,supplier==="CK") };
            }) });
          }} /> : <span>{namaSupplier ?? "—"}</span>}</Isian>
      </div>
    </Card>
    <Card className={kartuIsian + " min-w-0"}>
      <BarangDipesan edit={edit} nilai={isian.baris} tersimpan={awal?.baris ?? []} katalog={katalog} ck={ck}
        disabled={sibuk || !isian.outlet_id || !isian.supplier || !opsi.data} ubah={(baris) => ubah({ baris })} />
    </Card>
    {!ck && <PanelPengambilan pengambilan={pengambilan} sibuk={sibuk} sukses={setSukses} />}
    {!edit && !!awal?.riwayat.length && <Card className={kartuIsian}>
      <RiwayatStatus baris={awal.riwayat.map((r,i) => ({ id:i, waktu:r.waktu, status:r.status, catatan:r.pelaku }))} />
    </Card>}
    <KartuCatatan value={isian.catatan} bacaSaja={!edit} onChange={(e) => ubah({ catatan:e.target.value })} />
    <BilahAksi ringkasan={<AngkaBilah label="Total pesanan" nilai={formatRupiah(total)} />}
      sekunder={[
        awal && tindakan.includes("hapus") && { aksi:"hapus", label:"Hapus Draf", merusak:true, disabled:sibuk, jalankan:() => setDialog("hapus") },
        edit && { aksi:"batal",label:"Batal",disabled:sibuk,jalankan:kembaliDariUbah },
        edit && { aksi:"draf",label:"Simpan Draf",disabled:sibuk,jalankan:() => void aksi("draf") },
        !edit && tindakan.includes("ubah") && { aksi:"ubah",label:"Ubah",jalankan:() => setEdit(true) },
        !edit && tindakan.includes("void") && { aksi:"void",label:"Void",merusak:true,jalankan:() => setDialog("void") },
        !edit && tindakan.includes("wa") && { aksi:"wa",label:"Kirim WhatsApp",jalankan:() => setDialog("wa") },
      ]} utama={edit || tindakan.includes("final") ?
        <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={bukaFinal}>Simpan Final</TombolAksi>
        : tindakan.includes("cetak") && <TombolAksi aksi="cetak" utama onClick={() => setDialog("cetak")}>Cetak</TombolAksi>} />
    {awal && tindakan.includes("cetak") && <CetakPO p={awal} />}
    {awal && tindakan.includes("wa") && dialog==="wa" && <KirimPO p={awal} tutup={tutup} />}
    {awal && <>
      <DialogHapus open={dialog==="hapus" && tindakan.includes("hapus")} nama="Draf Purchase Order"
        identitas={[{ label:"Nomor",value:awal.nomor },{ label:"Supplier",value:awal.supplier_nama }]}
        deskripsi="Draf dan riwayatnya akan dihapus." sibuk={sibuk} tutup={tutup} konfirmasi={() => aksi("hapus")} />
      <DialogVoid open={dialog==="void" && tindakan.includes("void")} nama="Purchase Order" deskripsi={awal.nomor}
        alasan={alasan} isiAlasan={setAlasan} sibuk={sibuk} tutup={tutup} konfirmasi={() => aksi("void")} />
    </>}
    <Dialog open={dialog==="final" || dialog==="cetak" && tindakan.includes("cetak")}
      onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialog==="cetak" ? "Cetak Purchase Order" : "Simpan Final Purchase Order"}</DialogTitle>
          <DialogDescription>{dialog==="cetak" ? "Cetak dokumen A4?" :
            "Purchase Order akan disimpan dan isinya dikunci. Lanjutkan?"}</DialogDescription>
        </DialogHeader>
        {dialog==="final" && kegagalan && <GalatMuat galat={kegagalan} coba={() => { opsi.muat(); outlets.muat(); }} ulangGalatBiasa />}
        <DialogFooter><Button variant="outline" onClick={tutup} disabled={sibuk}>Batal</Button>
          {dialog==="cetak" ? <Button onClick={() => { tutup(); requestAnimationFrame(() => window.print()); }}>Ya, lanjutkan</Button>
            : <Button disabled={sibuk || !opsi.data || !!kegagalan} onClick={() => void aksi("final")}>Simpan Final</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!gantiOutlet} onOpenChange={(buka) => { if (!buka) setGantiOutlet(undefined); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Ganti outlet tujuan?</DialogTitle>
          <DialogDescription>Barang yang sudah dipilih akan dikosongkan.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" onClick={() => setGantiOutlet(undefined)}>Batal</Button>
          <Button onClick={() => { if (gantiOutlet) terapkanOutlet(gantiOutlet); }}>Ganti outlet</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    {batal.dialog}
  </section>;
}
