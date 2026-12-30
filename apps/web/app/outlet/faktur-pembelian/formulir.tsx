"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { DialogHapus, DialogVoid, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian, KembaliInduk, PesanInduk, galat as bacaGalat } from "../../central-kitchen/_bersama/induk";
import { formatRupiah } from "../../central-kitchen/_bersama/isian";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import "../../central-kitchen/purchase-order/isian.css";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { KepalaDetail, nomorOtomatis } from "../../central-kitchen/_bersama/kepala-detail";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { TampilanProgresNota } from "../../central-kitchen/faktur-pembelian/progres-nota";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { tanggalHariIniWIB } from "../_bersama/data-bahan";
import { rpcOutlet } from "../_bersama/data-outlet";
import { BarangDiterima, barisBaru, hargaSatuan } from "./barang";
import { CetakFaktur } from "./cetak";
import { LencanaPemeriksaan } from "./lencana";
import { Nota, NotaBaca } from "./nota";
import { alamatFaktur, angka, bacaUlangNota, isianAwal, rpcFaktur, simpanFaktur, subtotal, validasiFinal, type AksiFaktur, type Bahan, type Detail, type Isian as Muatan, type Opsi } from "./data";

const muatOutlet = () => rpcOutlet("outlet_pilihan");
const kosong = (outlet: string, po: string): Muatan => ({ outlet_id: outlet, tanggal: tanggalHariIniWIB(), po_id: po || null, sumber: "supplier_luar",
  supplier_id: null, nomor_nota: "", tanpa_nota: false, alasan_tanpa_nota: "", foto: [], catatan: "", baris: [] });
// Barang tersimpan tetap terbaca walau bahan atau satuannya sudah tidak ada di katalog.
const katalogDokumen = (d: Detail): Bahan[] => d.baris.map((b) => {
  const satuan = (id: string, nama: string, faktor: number) => ({ id, nama, faktor, sku: null, harga_luar: null, harga_ck: null, alasan_harga: null });
  return { id: b.bahan_id, nama: b.nama, sku: b.sku ?? null, satuan: [satuan(b.satuan_id ?? b.satuan, b.satuan, b.konversi),
    ...(b.satuan_dasar && b.konversi !== 1 ? [satuan("dasar", b.satuan_dasar, 1)] : [])] };
});
// Baris dari sisa PO: dipakai saat PO dimuat dan saat barangnya dipilih lagi, supaya po_baris_id tidak hilang.
const barisDariPO = (po: NonNullable<Opsi["po"]>, bahan: Bahan[]): Muatan["baris"] => po.baris.map((b) => {
  const list = bahan.find((x) => x.id === b.bahan_id)?.satuan ?? [];
  const u = list.find((s) => s.nama === b.satuan && s.faktor === b.konversi) ?? list.find((s) => s.nama === b.satuan);
  const harga = po.sumber === "CK" ? angka(u?.harga_ck) : b.harga_satuan != null ? angka(b.harga_satuan) : angka(u?.harga_luar);
  return { bahan_id: b.bahan_id, po_baris_id: b.po_baris_id, satuan_id: u?.id ?? null, konversi: u?.faktor ?? b.konversi, qty: "", harga_satuan: harga };
});

export function Formulir({ awal, edit, outletAwal, poAwal, crew, bolehUbah, periksa, aksiAwal, asalStok, pesan, kembali, ubahDokumen, cek, selesai, muatUlang }: {
  awal: Detail | null; edit: boolean; outletAwal: string; poAwal: string; crew: boolean; bolehUbah: boolean; periksa: boolean;
  aksiAwal: AksiFaktur; asalStok: boolean; pesan: string; kembali: () => void; ubahDokumen: () => void; cek: () => void;
  selesai: (id: string, pesan: string) => void; muatUlang: () => void;
}) {
  const draf = bolehUbah && (!awal || awal.status === "Draf");
  const bisaPeriksa = periksa && awal?.status === "Diterima";
  // Selagi AI membaca, layar Cek harga tetap bisa dibuka (menampilkan progres), sama seperti mockup.
  const bisaCek = bisaPeriksa && (!!awal?.boleh_cek || awal?.cek === "Menunggu baca");
  const [semula] = useState<Muatan>(() => awal ? isianAwal(awal) : kosong(outletAwal, poAwal));
  const [isi, setIsi] = useState(semula);
  const [dialog, setDialog] = useState<"final" | "hapus" | "void" | "cetak" | null>(() =>
    aksiAwal === "final" && draf && awal && !validasiFinal(semula) ? "final" : aksiAwal === "hapus" && draf && awal ? "hapus"
      : aksiAwal === "void" && bisaPeriksa ? "void" : null);
  const [galat, setGalat] = useState(() => aksiAwal === "final" && draf && awal ? validasiFinal(semula) : "");
  const [alasan, setAlasan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [unggah, setUnggah] = useState(false);
  const [tanpaOutlet, setTanpaOutlet] = useState(0);
  const [gantiOutlet, setGantiOutlet] = useState<string>();
  const wadahOutlet = useRef<HTMLDivElement>(null);
  const jalan = useRef(false);
  const permintaan = useRef({ tanda: "", id: "" });
  const batal = useBatalUbah();
  const opsi = useMuatDaftar(useCallback(() => edit ? rpcFaktur("outlet_opsi_faktur", { outlet_id: isi.outlet_id || undefined,
    po_id: isi.po_id || undefined }) : Promise.resolve(null), [edit, isi.outlet_id, isi.po_id]));
  const outlets = useMuatDaftar(useCallback(() => edit ? muatOutlet() : Promise.resolve(null), [edit]));
  const data = opsi.data;
  const ck = isi.sumber === "CK";
  const katalog = [...(data?.bahan ?? []), ...(awal ? katalogDokumen(awal).filter((b) => !data?.bahan.some((x) => x.id === b.id)) : [])];
  const ubah = (p: Partial<Muatan>) => { setIsi((v) => ({ ...v, ...p })); setGalat(""); };

  // Outlet yang masih kosong mengikuti navbar; isian lain tidak dibuang.
  if (edit && outletAwal && !isi.outlet_id) setIsi({ ...isi, outlet_id: outletAwal });
  // Data PO datang setelah opsi dimuat.
  useEffect(() => {
    const po = data?.po;
    if (awal || !po || po.id !== isi.po_id || isi.baris.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsi((v) => ({ ...v, outlet_id: v.outlet_id || po.outlet_id, sumber: po.sumber, supplier_id: po.supplier_id, baris: barisDariPO(po, data.bahan) }));
  }, [data, awal, isi.po_id, isi.baris.length]);
  useEffect(() => {
    if (!tanpaOutlet) return;
    wadahOutlet.current?.querySelector("button")?.focus({ preventScroll: true });
    wadahOutlet.current?.scrollIntoView({ block: "center" });
  }, [tanpaOutlet]);

  const pilihanOutlet = outlets.data?.pilihan ?? [];
  const namaOutlet = (id: string) => {
    const nama = pilihanOutlet.find((o) => o.id === id)?.nama ?? (id === awal?.outlet_id ? awal.outlet_nama : "");
    return nama ? labelOutlet(id, nama) : id;
  };
  const opsiOutlet = pilihanOutlet.filter((o) => (o.aktif || o.status === "Belum lengkap") && o.status !== "Tutup").map((o) => o.id);
  const daftarOutlet = [...new Set([...(isi.outlet_id ? [isi.outlet_id] : []), ...opsiOutlet])].map((id) => ({ value: id, label: namaOutlet(id) }));
  const pemasok = [{ value: "CK", label: "Central Kitchen" }, ...(data?.supplier.map((s) => ({ value: s.id, label: s.nama }))
    ?? (awal?.supplier_id ? [{ value: awal.supplier_id, label: awal.supplier_nama }] : []))];
  const daftarPO = awal && !edit ? (awal.po_id ? [{ value: awal.po_id, label: awal.nomor_po ?? "—" }] : [])
    : (data?.daftar_po ?? []).filter((p) => p.outlet_id === isi.outlet_id && (!p.faktur_draf_id || p.faktur_draf_id === awal?.id))
      .map((p) => ({ value: p.id, label: p.nomor }));
  if (awal?.po_id && !daftarPO.some((p) => p.value === awal.po_id)) daftarPO.push({ value: awal.po_id, label: awal.nomor_po ?? "—" });
  const supplierNama = pemasok.find((p) => p.value === (ck ? "CK" : isi.supplier_id))?.label ?? awal?.supplier_nama ?? "—";
  const total = edit ? isi.baris.reduce((n, b) => n + (subtotal(b.qty, b.harga_satuan) ?? 0), 0) : awal?.total ?? 0;
  const berubah = () => JSON.stringify(isi) !== JSON.stringify(semula);
  const pulang = () => batal.batal(edit && berubah(), kembali);

  function terapkanOutlet(id: string) {
    ubah({ outlet_id: id, po_id: null, baris: [], foto: [] });
    setGantiOutlet(undefined);
  }
  function gantiSupplier(v: string) {
    if (!v) return;
    const sumber = v === "CK" ? "CK" : "supplier_luar";
    ubah({ sumber, supplier_id: v === "CK" ? null : v, ...(sumber !== isi.sumber && { baris: isi.baris.map((b) => {
      const bahan = katalog.find((x) => x.id === b.bahan_id);
      const u = bahan?.satuan.find((s) => s.id === b.satuan_id);
      return { ...b, harga_satuan: u ? hargaSatuan(u, sumber === "CK") : bahan && barisBaru(bahan, sumber === "CK")?.harga_satuan || "" };
    }) }) });
  }
  async function kirim(mode: "draf" | "final" | "hapus" | "void") {
    if (jalan.current) return;
    jalan.current = true; setSibuk(true); setGalat("");
    try {
      if (mode === "hapus" || mode === "void") {
        if (!awal) return;
        await rpcFaktur("outlet_aksi_faktur", { id: awal.id, revisi: awal.revisi, permintaan: crypto.randomUUID(), aksi: mode, alasan });
        setDialog(null);
        selesai(mode === "hapus" ? "" : awal.id, mode === "hapus" ? awal.nomor + " dihapus." : awal.nomor + " di-Void. Stok outlet dikurangi kembali.");
        return;
      }
      const tanda = JSON.stringify({ mode, isi });
      if (permintaan.current.tanda !== tanda) permintaan.current = { tanda, id: crypto.randomUUID() };
      const hasil = await simpanFaktur(isi, mode === "final", permintaan.current.id, awal);
      permintaan.current = { tanda: "", id: "" };
      setDialog(null);
      const diLuar = outletAwal && outletAwal !== isi.outlet_id ? " Dokumen ini tidak tampil di daftar outlet yang sedang dipilih." : "";
      selesai(hasil.id, hasil.nomor + (mode === "final" ? " diterima. Stok outlet bertambah." : " tersimpan sebagai Draf.") + diLuar);
    } catch (e) {
      setDialog(null);
      setGalat(bacaGalat(e));
    } finally { jalan.current = false; setSibuk(false); }
  }
  function simpan(final: boolean) {
    if (!isi.outlet_id) { setTanpaOutlet((n) => n + 1); return; }
    if (!final) { void kirim("draf"); return; }
    const salah = validasiFinal(isi);
    if (salah) setGalat(salah);
    else { setGalat(""); setDialog("final"); }
  }
  async function bacaUlang() {
    setGalat("");
    try { await bacaUlangNota(awal!.id); muatUlang(); }
    catch (e) { setGalat(bacaGalat(e)); }
  }

  const kegagalan = opsi.galat || outlets.galat;
  const alasanVoid = awal?.riwayat.filter((r) => r.aksi === "Void").at(-1)?.alasan;
  const tutup = () => { if (!jalan.current) { setDialog(null); setAlasan(""); } };
  return <section className={formHalaman + " min-w-0 [&>*]:shrink-0"}>
    <KepalaDetail kembali={<KembaliInduk judul={asalStok ? "Detail Stok" : "Faktur Pembelian"} href={alamatFaktur} kembali={pulang} />}
      judul="Faktur Pembelian" status={awal?.status} identitas={awal?.nomor ?? nomorOtomatis} />
    {!edit && awal?.status === "Diterima" && <div><LencanaPemeriksaan d={awal} /></div>}
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {!edit && awal?.status === "Diterima" && awal.cek === "Menunggu baca" && <TampilanProgresNota foto={awal.foto.length}
      mulai={awal.mulai_baca} po={awal.nomor_po} ulang={periksa && awal.boleh_cek ? () => void bacaUlang() : undefined} />}
    {awal?.status === "Void" && <PesanInduk menunggu>Alasan Void · {alasanVoid ?? "—"}</PesanInduk>}
    <Card className={kartuIsian + " p4-kartu-isian min-w-0"}>
      <h2 className="text-base font-semibold">Informasi Dokumen</h2>
      {edit && kegagalan && <GalatMuat galat={kegagalan} coba={() => { opsi.muat(); outlets.muat(); }} ulangGalatBiasa />}
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
        <div ref={wadahOutlet} className="min-w-0">
          <Isian label="Outlet *"><Pilihan label="Outlet" value={isi.outlet_id} disabled={!edit || !!awal || crew || sibuk || unggah} placeholder="Pilih outlet"
            className={tanpaOutlet && !isi.outlet_id ? "border-destructive" : undefined} opsi={daftarOutlet}
            ubah={(id) => { if (id && id !== isi.outlet_id) { if (isi.baris.length) setGantiOutlet(id); else terapkanOutlet(id); } }} /></Isian>
          {!!tanpaOutlet && !isi.outlet_id && <p role="alert" className="mt-1 text-sm text-destructive">Pilih outlet lebih dulu.</p>}
        </div>
        <Isian label="Purchase Order"><Pilihan label="Purchase Order" value={isi.outlet_id ? isi.po_id ?? "tanpa" : ""} placeholder="Pilih outlet lebih dulu"
          disabled={!edit || !!awal || !isi.outlet_id || sibuk} opsi={[{ value: "tanpa", label: "Tanpa PO" }, ...daftarPO]}
          ubah={(id) => { if (id) ubah({ po_id: id === "tanpa" ? null : id, baris: [] }); }} /></Isian>
        <Isian label="Supplier *"><Pilihan label="Supplier" value={ck ? "CK" : isi.supplier_id ?? ""} opsi={pemasok}
          disabled={!edit || !isi.outlet_id || !!isi.po_id || sibuk} placeholder={isi.outlet_id ? "Pilih supplier" : "Pilih outlet lebih dulu"}
          ubah={gantiSupplier} /></Isian>
        <Isian label="Tanggal *"><PilihTanggal nilai={isi.tanggal} disabled={!edit || sibuk} ubah={(tanggal) => ubah({ tanggal })} /></Isian>
        <Isian label="Nomor nota supplier"><Input aria-label="Nomor nota supplier" value={isi.nomor_nota} maxLength={50} disabled={!edit || isi.tanpa_nota}
          onChange={(e) => ubah({ nomor_nota: e.target.value })} />
          {edit && <span className="text-sm text-muted-foreground">{isi.tanpa_nota ? "Tidak dipakai karena tidak ada nota"
            : ck ? "Wajib diisi untuk nota Central Kitchen" : "Boleh dikosongkan"}</span>}
        </Isian>
        {!edit && <Isian label="Dibuat oleh"><Input value={awal?.pencatat ?? "—"} readOnly disabled /></Isian>}
        {!edit && awal?.pengambilan && <Isian label="Pengambilan Logistik"><div className="flex min-h-9 flex-wrap items-center gap-2 text-sm">
          {awal.pengambilan.tanggal.split("-").reverse().join("/")} · {awal.pengambilan.tujuan} <Status nilai={awal.pengambilan.status} />
        </div></Isian>}
      </div>
      {edit ? <Nota isi={isi} ubah={ubah} sibuk={sibuk} proses={setUnggah} />
        : <NotaBaca alasan={awal?.alasan_tanpa_nota ?? null} foto={awal?.foto ?? []} />}
    </Card>
    <Card className={kartuIsian + " p4-kartu-isian min-w-0"}>
      <BarangDiterima edit={edit} outlet={isi.outlet_id} ck={ck} baris={isi.baris} katalog={katalog}
        barisPO={data?.po && data.po.id === isi.po_id ? barisDariPO(data.po, data.bahan) : []}
        sibuk={sibuk || edit && !data} ubah={(baris) => ubah({ baris })} />
    </Card>
    <KartuCatatan value={isi.catatan} bacaSaja={!edit} onChange={(e) => ubah({ catatan: e.target.value })} />
    <BilahAksi ringkasan={<div className="min-w-0">{galat && <PesanInduk gagal><span className="wrap-anywhere">{galat}</span></PesanInduk>}<AngkaBilah label="Total Faktur" nilai={formatRupiah(total)} /></div>}
      sekunder={[
        draf && !!awal && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") },
        edit && { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: pulang },
        edit && { aksi: "draf", label: "Simpan Draf", disabled: sibuk || unggah, jalankan: () => simpan(false) },
        !edit && draf && { aksi: "ubah", label: "Ubah", jalankan: ubahDokumen },
        !!bisaPeriksa && { aksi: "void", label: "Void", merusak: true, jalankan: () => setDialog("void") },
        bisaCek && { aksi: "cetak", label: "Cetak", jalankan: () => setDialog("cetak") },
      ]} utama={draf ? <TombolAksi aksi="simpan" utama type="button" disabled={sibuk || unggah} onClick={() => simpan(true)}>Simpan Final</TombolAksi>
        : bisaCek ? <TombolAksi aksi="lihat" utama type="button" onClick={cek}>Cek harga</TombolAksi>
        : awal?.status === "Diterima" && <TombolAksi aksi="cetak" utama type="button" onClick={() => setDialog("cetak")}>Cetak</TombolAksi>} />
    {awal && <>
      <DialogHapus open={dialog === "hapus"} nama="Draf Faktur Pembelian" identitas={[{ label: "Nomor", value: awal.nomor }, { label: "Supplier", value: awal.supplier_nama }]}
        deskripsi={"Draf " + awal.nomor + " akan dihapus permanen."} sibuk={sibuk} tutup={tutup} konfirmasi={() => kirim("hapus")} />
      <DialogVoid open={dialog === "void"} nama="Faktur Pembelian" deskripsi={"Stok outlet akan dikurangi kembali sesuai " + awal.nomor + "."}
        alasan={alasan} isiAlasan={setAlasan} sibuk={sibuk} tutup={tutup} konfirmasi={() => kirim("void")} />
      {dialog === "cetak" && <CetakFaktur id={awal.id} tutup={tutup} />}
    </>}
    <Dialog open={dialog === "final"} onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Simpan Final Faktur Pembelian</DialogTitle>
          <DialogDescription>{supplierNama} · {isi.baris.length} baris barang. Stok outlet akan bertambah dan dokumen tidak bisa diubah lagi. Lanjutkan?</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" onClick={tutup} disabled={sibuk}>Batal</Button>
          <Button disabled={sibuk} onClick={() => void kirim("final")}>Ya, Simpan</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!gantiOutlet} onOpenChange={(buka) => { if (!buka) setGantiOutlet(undefined); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Ganti outlet?</DialogTitle>
          <DialogDescription>{namaOutlet(isi.outlet_id)} diganti ke {gantiOutlet ? namaOutlet(gantiOutlet) : ""}. Barang yang sudah diisi akan dikosongkan. Lanjutkan?</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" onClick={() => setGantiOutlet(undefined)}>Batal</Button>
          <Button onClick={() => { if (gantiOutlet) terapkanOutlet(gantiOutlet); }}>Ya, ganti</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    {batal.dialog}
  </section>;
}
