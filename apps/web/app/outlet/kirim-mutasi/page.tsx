"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { labelOutlet } from "@ssn/domain";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { TabelCetakPembelian } from "../../central-kitchen/purchase-order/cetak";
import { ukuranHalamanAwal } from "../../central-kitchen/_bersama/pagination";
import { Card } from "../../gaya/b/_ui/card";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { DialogHapus, DialogVoid, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status, TabelCK, formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { TabelGeser } from "../../central-kitchen/_bersama/tabel-geser";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { useAkses } from "../../masuk/sesi";
import { aturKunciOutletNavbar, simpanOutletAktif } from "../_bersama/data-outlet";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { HargaMutasi, TutupSisaMutasi } from "./sisa";
import { alamatKirimMutasi, angka, normalisasiAngka, rincianGalatBaris, rpcKirim, statusKirim, tindakanKirim, type AksiKirim, type BarisKirim, type DetailKirim, type IsianKirim } from "./data";

const labelAksi: Record<AksiKirim, string> = { lihat: "Lihat detail", ubah: "Ubah", final: "Simpan Final", hapus: "Hapus Draf", void: "Void", cetak: "Cetak", tutup: "Tutup sisa" };
const ikon: Record<AksiKirim, keyof typeof ikonAksi> = { lihat: "lihat", ubah: "ubah", final: "simpan", hapus: "hapus", void: "void", cetak: "cetak", tutup: "setujui" };
const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

export default function Page() { return <Suspense fallback={<GarisMemuat />}><Pintu /></Suspense>; }
function Pintu() {
  const akses = useAkses();
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  if (!["owner", "manager", "purchasing", "finance"].includes(peran)) return null;
  return <Layar bolehUbah={peran !== "finance"} />;
}
function Layar({ bolehUbah }: { bolehUbah: boolean }) {
  const params = useSearchParams();
  const navbar = useOutletAktif();
  const [id, setId] = useState(params.get("id") ?? "");
  const [mode, setMode] = useState<AksiKirim>("lihat");
  const [pesan, setPesan] = useState("");
  const [versi, setVersi] = useState(0);
  const buka = (baru: string, aksi: AksiKirim) => { history.pushState(null, "", alamatKirimMutasi + (baru ? "?id=" + baru : "")); setId(baru); setMode(aksi); setPesan(""); };
  const selesai = (baru: string, info: string) => { history.replaceState(null, "", alamatKirimMutasi + (baru ? "?id=" + baru : "")); setId(baru); setMode("lihat"); setPesan(info); setVersi((v) => v + 1); };
  const kembali = () => { history.replaceState(null, "", alamatKirimMutasi); setId(""); setMode("lihat"); };
  if (id) return <Dokumen key={id + ":" + versi} id={id} mode={mode} outletAktif={navbar} bolehUbah={bolehUbah} kembali={kembali} buka={buka} selesai={selesai} pesan={pesan} />;
  if (bolehUbah && mode === "ubah") return <Formulir awal={null} outletAktif={navbar} kembali={kembali} selesai={selesai} />;
  return <Daftar key={navbar + ":" + versi} outlet={navbar} bolehUbah={bolehUbah} buka={buka} pesan={pesan} />;
}
function Daftar({ outlet, bolehUbah, buka, pesan }: { outlet: string; bolehUbah: boolean; buka: (id: string, aksi: AksiKirim) => void; pesan: string }) {
  const [cari, setCari] = useState("");
  const [[awal, akhir], setPeriode] = useState(["", ""]);
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const [ukuran, setUkuran] = useState(ukuranHalamanAwal);
  const ambil = useCallback(() => rpcKirim("outlet_daftar_kirim_mutasi", { outlet_id: outlet, cari, awal, akhir, status, halaman, ukuran }), [outlet, cari, awal, akhir, status, halaman, ukuran]);
  const hasil = useMuatDaftar(ambil);
  const rows = hasil.data?.daftar ?? [];
  const jumlahMaks = rows.reduce((m, d) => Math.max(m, tindakanKirim(d, bolehUbah).length), 1);
  const buat = bolehUbah && <TombolAksi aksi="tambah" utama onClick={() => buka("", "ubah")}>Buat dokumen</TombolAksi>;
  const tersaring = !!(cari || awal || akhir || status.length);
  function reset() {
    setCari(""); setPeriode(["", ""]); setStatus([]); setHalaman(1);
  }
  return <section className="flex min-h-0 flex-1 flex-col gap-4"><header className="flex flex-wrap items-center justify-between gap-2"><h1 className={judulHalaman}>Kirim Mutasi</h1>{buat}</header>{pesan && <PesanInduk>{pesan}</PesanInduk>}
      <TabelCK judul="Kirim Mutasi" kolom={["Nomor", "Tanggal", ...(outlet === "semua" ? ["Asal", "Tujuan"] : ["Tujuan"]), "Barang", "Total barang", "Status"]} kolomAngka={["Total barang"]} aksi page={halaman} setPage={setHalaman}
      paginationServer={{ total: hasil.data?.total ?? 0, ukuran, setUkuran: (n) => { setUkuran(n); setHalaman(1); } }}
      memuat={!hasil.data && !hasil.galat} menyegarkan={hasil.menyegarkan} pesan={hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : undefined}
      kosong={{ judul: "Belum ada Kirim Mutasi", aksi: buat, reset: tersaring && reset }}
      cari={<Input type="search" aria-label="Cari Kirim Mutasi" placeholder="Cari nomor, outlet, SKU, atau barang…" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<>
        <RentangTanggal semuaTanggal nilai={[awal, akhir]} ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} />
        <ProductFilter label="Status" values={[...statusKirim]} selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} />
        {tersaring && <Button className="h-9" variant="ghost" onClick={reset}>Reset</Button>}
      </>}
      rows={rows.map((d) => ({ id: d.id, sel: [<TeksSel key="nomor" bukaSaatDiketuk>{d.nomor}</TeksSel>, formatTanggal(d.tanggal), ...(outlet === "semua" ? [labelOutlet(d.asal_id, d.asal_nama), labelOutlet(d.tujuan_id, d.tujuan_nama)] : [labelOutlet(d.tujuan_id, d.tujuan_nama)]), <TeksSel key="barang" bukaSaatDiketuk>{d.barang.join(", ") || "—"}</TeksSel>, angka(d.total_barang), <Status key="status" nilai={d.status} />], aksi: <AksiBaris nama={d.nomor} jumlahMaks={jumlahMaks} tindakan={tindakanKirim(d, bolehUbah).map((a) => ({ nama: labelAksi[a], ikon: ikonAksi[ikon[a]], jalankan: () => buka(d.id, a) }))} /> }))} />
  </section>;
}
function Dokumen({ id, mode, outletAktif, bolehUbah, kembali, buka, selesai, pesan }: { id: string; mode: AksiKirim; outletAktif: string; bolehUbah: boolean; kembali: () => void; buka: (id: string, aksi: AksiKirim) => void; selesai: (id: string, p: string) => void; pesan: string }) {
  const ambil = useCallback(() => rpcKirim("outlet_detail_kirim_mutasi", { id }), [id]); const hasil = useMuatDaftar(ambil);
  if (hasil.galat) return <section className="grid gap-4"><KembaliInduk judul="Kirim Mutasi" href={alamatKirimMutasi} kembali={kembali} /><GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /></section>;
  if (!hasil.data) return <GarisMemuat />;
  const edit = bolehUbah && (mode === "ubah" || mode === "final") && hasil.data.status === "Draf";
  if (edit) return <Formulir awal={hasil.data} outletAktif={outletAktif} kembali={() => buka(id, "lihat")} selesai={selesai} />;
  return <Detail key={mode} dok={hasil.data} mode={mode} bolehUbah={bolehUbah} kembali={kembali} ubah={() => buka(id, "ubah")} final={() => buka(id, "final")} selesai={selesai} pesan={pesan} />;
}
function Detail({ dok, mode, bolehUbah, kembali, ubah, final, selesai, pesan }: { dok: DetailKirim; mode: AksiKirim; bolehUbah: boolean; kembali: () => void; ubah: () => void; final: () => void; selesai: (id: string, p: string) => void; pesan: string }) {
  const [dialog, setDialog] = useState<"hapus" | "void" | "cetak" | "tutup" | null>(() => tindakanKirim(dok, bolehUbah).includes(mode) && (mode === "hapus" || mode === "void" || mode === "cetak" || mode === "tutup") ? mode : null); const [alasanVoid, setAlasanVoid] = useState(""); const [sibuk, setSibuk] = useState(false); const [galat, setGalat] = useState(""); const permintaan = useRef({ isi: "", id: "" });
  async function aksi(a: "hapus" | "void", alasan?: string) { setSibuk(true); setGalat(""); try { const muatan = { id: dok.id, revisi: dok.revisi, aksi: a, alasan }; const isi = JSON.stringify(muatan); if (permintaan.current.isi !== isi) permintaan.current = { isi, id: crypto.randomUUID() }; await rpcKirim("outlet_aksi_kirim_mutasi", { ...muatan, permintaan: permintaan.current.id }); selesai(a === "hapus" ? "" : dok.id, a === "hapus" ? "Draf dihapus." : ""); } catch (e) { setGalat(e instanceof Error ? e.message : "Aksi gagal."); } finally { setSibuk(false); setDialog(null); } }
  return <section className={formHalaman}><KepalaDetail judul="Kirim Mutasi" status={dok.status} identitas={dok.nomor} kembali={<KembaliInduk judul="Kirim Mutasi" href={alamatKirimMutasi} kembali={kembali} />} />{pesan && <PesanInduk>{pesan}</PesanInduk>}{galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><dl className="grid gap-3 sm:grid-cols-3"><div><dt className="text-sm text-muted-foreground">Asal</dt><dd>{labelOutlet(dok.asal_id, dok.asal_nama)}</dd></div><div><dt className="text-sm text-muted-foreground">Tujuan</dt><dd>{labelOutlet(dok.tujuan_id, dok.tujuan_nama)}</dd></div><div><dt className="text-sm text-muted-foreground">Tanggal</dt><dd>{formatTanggal(dok.tanggal)}</dd></div></dl></Card>
    <Card className={kartuIsian}><h2 className="font-semibold">Barang Dikirim</h2><TabelBaris rows={dok.baris} />{dok.status === "Final" && bolehUbah && <HargaMutasi dok={dok} selesai={() => selesai(dok.id, "Harga modal ditetapkan.")} />}</Card><KartuCatatan value={dok.catatan} onChange={() => undefined} disabled />{dok.sisa && <PesanInduk menunggu>Sisa ditutup · {dok.sisa.cara} · {formatTanggal(dok.sisa.tanggal)} · {dok.sisa.alasan}</PesanInduk>}{dok.ada_draf_terima && <PesanInduk menunggu>Selesaikan atau hapus Draf Terima Mutasi untuk menutup sisa.</PesanInduk>}{dok.tugas && <PesanInduk>Pengantaran: {dok.tugas.status}</PesanInduk>}
    <BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[dok.status === "Draf" && bolehUbah && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") }, tindakanKirim(dok, bolehUbah).includes("void") && { aksi: "void", label: "Void", merusak: true, disabled: sibuk, jalankan: () => { setAlasanVoid(""); setDialog("void"); } }, dok.status === "Draf" && bolehUbah && { aksi: "ubah", label: "Ubah", disabled: sibuk, jalankan: ubah }, dok.status === "Draf" && bolehUbah && { aksi: "simpan", label: "Simpan Final", disabled: sibuk, jalankan: final }, tindakanKirim(dok, bolehUbah).includes("tutup") && { aksi: "setujui", label: "Tutup sisa", jalankan: () => setDialog("tutup") }]} utama={dok.status === "Final" ? <TombolAksi aksi="cetak" utama onClick={() => setDialog("cetak")}>Cetak</TombolAksi> : undefined} />
    <DialogHapus open={dialog === "hapus"} nama="draf Kirim Mutasi" deskripsi="Draf dihapus permanen. Nomornya tidak dipakai ulang." identitas={[{ label: "Nomor", value: dok.nomor }]} sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={() => void aksi("hapus")} /><DialogVoid open={dialog === "void"} nama="Kirim Mutasi" deskripsi={dok.nomor} sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={() => void aksi("void", alasanVoid)} alasan={alasanVoid} isiAlasan={setAlasanVoid} labelAksi="Void dokumen" />
    {dialog === "tutup" && <TutupSisaMutasi dok={dok} tutup={() => setDialog(null)} selesai={() => selesai(dok.id, "")} /> }
    {dialog === "cetak" && <Cetak id={dok.id} tutup={() => setDialog(null)} />}
  </section>;
}
function TabelBaris({ rows }: { rows: BarisKirim[] }) { return <TabelGeser><Table aria-label="Barang Dikirim"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead><TableHead angka>Diterima</TableHead><TableHead angka>Sisa</TableHead><TableHead angka>Ditutup</TableHead><TableHead angka>Harga modal dasar</TableHead></TableRow></TableHeader><TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell><TeksSel bukaSaatDiketuk>{r.nama}</TeksSel><span className="block text-xs text-muted-foreground">{r.sku}</span></TableCell><TableCell angka>{angka(r.qty)}</TableCell><TableCell>{r.satuan}{r.konversi !== 1 && <span className="block text-xs text-muted-foreground">1 {r.satuan} = {angka(r.konversi)} dasar</span>}</TableCell><TableCell angka>{angka(r.qty_diterima)}</TableCell><TableCell angka>{angka(r.qty_sisa)}</TableCell><TableCell angka>{angka(r.qty_ditutup)}</TableCell><TableCell angka>{angka(r.harga_modal ?? r.harga_ditetapkan) || "—"}</TableCell></TableRow>)}</TableBody></Table></TabelGeser>; }
function Formulir({ awal, outletAktif, kembali, selesai }: { awal: DetailKirim | null; outletAktif: string; kembali: () => void; selesai: (id: string, p: string) => void }) {
  useEffect(() => {
    if (!awal) return;
    aturKunciOutletNavbar(true);
    return () => aturKunciOutletNavbar(false);
  }, [awal]);
  const [asal, setAsal] = useState(awal?.asal_id ?? (outletAktif === "semua" ? "" : outletAktif)); const [tujuan, setTujuan] = useState(awal?.tujuan_id ?? ""); const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni); const [catatan, setCatatan] = useState(awal?.catatan ?? ""); const [baris, setBaris] = useState<IsianKirim["baris"]>(() => awal?.baris.map((r) => ({ bahan_id: r.bahan_id, satuan_id: r.satuan_id, satuan: r.satuan, konversi: r.konversi, qty: angka(r.qty) })) ?? []); const [galat, setGalat] = useState(""); const [sibuk, setSibuk] = useState(false); const [dialog, setDialog] = useState(false); const permintaan = useRef({ isi: "", id: "" }); const batal = useBatalUbah(); const snapshot = JSON.stringify([asal, tujuan, tanggal, catatan, baris]); const semula = useRef(snapshot);
  const opsiOutlet = useMuatDaftar(useCallback(() => rpcKirim("outlet_opsi_kirim_mutasi", { asal_id: asal }), [asal]));
  const opsiBarang = useMuatDaftar(useCallback(() => asal && tujuan ? rpcKirim("outlet_opsi_kirim_mutasi", { asal_id: asal, tujuan_id: tujuan }) : Promise.resolve({ asal: [], tujuan: [], barang: [] }), [asal, tujuan]));
  const katalog = opsiBarang.data?.barang ?? [];
  const asalList = opsiOutlet.data?.asal ?? [];
  const tujuanList = opsiOutlet.data?.tujuan ?? [];
  const [galatBaris, setGalatBaris] = useState<Record<string, string>>({});
  const pilihBarang = (bahan_id: string) => { const b = katalog.find((x) => x.id === bahan_id); const s = b?.satuan[0]; if (!b || !s || baris.some((r) => r.bahan_id === bahan_id)) return; setBaris((v) => [...v, { bahan_id, satuan_id: s.id, satuan: s.nama, konversi: s.faktor, qty: "" }]); };
  const ubahBaris = (id: string, patch: Partial<IsianKirim["baris"][number]>) => { setBaris((v) => v.map((r) => r.bahan_id === id ? { ...r, ...patch } : r)); setGalatBaris((lama) => { if (!(id in lama)) return lama; const baru = { ...lama }; delete baru[id]; return baru; }); };
  function ubahAsal(id: string) { setAsal(id); setTujuan(""); setBaris([]); setGalatBaris({}); if (!awal) simpanOutletAktif(id); }
  function keluar() { batal.batal(snapshot !== semula.current, kembali); }
  async function simpan(final: boolean) {
    setDialog(false);
    if (!asal || !tujuan || !tanggal) { setGalat("Pilih asal, tujuan, dan tanggal."); return; }
    setSibuk(true); setGalat(""); setGalatBaris({});
    try {
      const muatan = { ...(awal ? { id: awal.id, revisi: awal.revisi } : {}), asal_id: asal, tujuan_id: tujuan,
        tanggal, catatan, baris: baris.map((r) => ({ ...r, qty: normalisasiAngka(r.qty) })), final };
      const isi = JSON.stringify(muatan);
      if (permintaan.current.isi !== isi) permintaan.current = { isi, id: crypto.randomUUID() };
      const hasil = await rpcKirim("outlet_simpan_kirim_mutasi", { ...muatan, permintaan: permintaan.current.id });
      selesai(hasil.id, "");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Kirim Mutasi gagal disimpan.");
      setGalatBaris(rincianGalatBaris(e));
    } finally {
      setSibuk(false);
    }
  }
  const tujuanOpsi = tujuanList.map((o) => ({ value: o.id, label: labelOutlet(o.id, o.nama) }));
  if (awal && tujuan === awal.tujuan_id && !tujuanOpsi.some((o) => o.value === tujuan)) {
    tujuanOpsi.unshift({ value: awal.tujuan_id, label: labelOutlet(awal.tujuan_id, awal.tujuan_nama) });
  }
  const sisaKatalog = katalog.filter((b) => !baris.some((r) => r.bahan_id === b.id));
  return <section className={formHalaman}><KepalaDetail judul="Kirim Mutasi" status="Draf" identitas={awal?.nomor} kembali={<KembaliInduk judul="Kirim Mutasi" href={alamatKirimMutasi} kembali={keluar} />} />{galat && <PesanInduk gagal>{galat}</PesanInduk>}<Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><div className="grid gap-4 md:grid-cols-3"><Isian label="Outlet asal *"><Pilihan label="Outlet asal" value={asal} placeholder="Pilih outlet asal" disabled={!!awal || sibuk} opsi={awal ? [{ value: asal, label: labelOutlet(asal, awal.asal_nama) }] : asalList.map((o) => ({ value: o.id, label: labelOutlet(o.id, o.nama) }))} ubah={ubahAsal} /></Isian><Isian label="Outlet tujuan *"><Pilihan label="Outlet tujuan" value={tujuan} placeholder="Pilih outlet tujuan" disabled={sibuk || (!tujuanOpsi.length && !tujuan)} opsi={tujuanOpsi} ubah={setTujuan} /></Isian><Isian label="Tanggal *"><PilihTanggal id="tanggal" nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></Isian></div></Card><Card className={kartuIsian}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Barang Dikirim</h2><Pilihan label="Tambah barang" value="" placeholder="Atur Barang" disabled={!sisaKatalog.length || sibuk} opsi={sisaKatalog.map((b) => ({ value: b.id, label: b.nama + " · " + b.sku }))} ubah={(id) => { if (id) pilihBarang(id); }} /></div><TabelGeser><Table aria-label="Barang Dikirim"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead><TableHead angka>Saldo asal</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader><TableBody>{baris.map((r) => { const b = katalog.find((x) => x.id === r.bahan_id); const awalBaris = awal?.baris.find((x) => x.bahan_id === r.bahan_id); const nama = b?.nama ?? awalBaris?.nama ?? "Barang"; const sku = b?.sku ?? awalBaris?.sku ?? ""; const satuanOpsi = b ? b.satuan.map((s) => ({ value: s.id, label: s.nama })) : [{ value: r.satuan_id, label: r.satuan }]; const salah = galatBaris[r.bahan_id]; return <TableRow key={r.bahan_id}><TableCell><TeksSel bukaSaatDiketuk>{nama}</TeksSel><span className="block text-xs text-muted-foreground">{sku}</span>{salah && <p role="alert" className="whitespace-normal text-sm text-destructive">{salah}</p>}</TableCell><TableCell angka><InputAngka aria-label={"Jumlah " + nama} aria-invalid={!!salah} desimal={3} value={r.qty} disabled={sibuk} ubah={(qty) => ubahBaris(r.bahan_id, { qty })} /></TableCell><TableCell><Pilihan label={"Satuan " + nama} value={r.satuan_id} disabled={sibuk} opsi={satuanOpsi} ubah={(v) => { const s = b?.satuan.find((x) => x.id === v); if (s) ubahBaris(r.bahan_id, { satuan_id: s.id, satuan: s.nama, konversi: s.faktor }); }} /></TableCell><TableCell angka>{angka(b?.saldo)}</TableCell><TableCell><Button type="button" variant="ghost" aria-label={"Hapus " + nama} disabled={sibuk} onClick={() => setBaris((v) => v.filter((x) => x.bahan_id !== r.bahan_id))}>Hapus</Button></TableCell></TableRow>; })}{!baris.length && <TableRow><TableCell colSpan={5}>Belum ada barang.</TableCell></TableRow>}</TableBody></Table></TabelGeser></Card><KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} disabled={sibuk}/><BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: keluar }, { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => void simpan(false) }]} utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog(true)}>Simpan Final</TombolAksi>}/>{batal.dialog}<DialogFinal open={dialog} sibuk={sibuk} tutup={() => setDialog(false)} simpan={() => void simpan(true)}/></section>;
}
function DialogFinal({ open, sibuk, tutup, simpan }: { open: boolean; sibuk: boolean; tutup: () => void; simpan: () => void }) { return <AlertDialog open={open} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Simpan final?</AlertDialogTitle><AlertDialogDescription>Saldo outlet asal akan berkurang dan tugas pengantaran dibuat.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel><AlertDialogAction disabled={sibuk} onClick={simpan}>Ya, simpan</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>; }
function Cetak({ id, tutup }: { id: string; tutup: () => void }) {
  const hasil = useMuatDaftar(useCallback(() => rpcKirim("outlet_cetak_kirim_mutasi", { id }), [id]));
  const dok = hasil.data;
  return <>
    {dok && <TabelCetakPembelian kelas="kirim-mutasi-cetak" judul="Kirim Mutasi" unit="Outlet" merek="seblak-ngambek"
      tandaTangan={["Dikirim", "Diterima"]} isian={[
        ["Nomor", dok.nomor], ["Tanggal", formatTanggal(dok.tanggal)], ["Status", dok.status],
        ["Asal", labelOutlet(dok.asal_id, dok.asal_nama)], ["Tujuan", labelOutlet(dok.tujuan_id, dok.tujuan_nama)], ["Catatan", dok.catatan],
        ...(dok.sisa ? [["Sisa ditutup", `${dok.sisa.cara} · ${formatTanggal(dok.sisa.tanggal)} · ${dok.sisa.alasan}`] as [string,string]] : []),
      ]} total={totalKirim(dok.baris)} baris={dok.baris.map((r) => ({ nama: r.nama, jumlah: r.qty, satuan: r.satuan, harga: r.harga_modal == null && r.harga_ditetapkan == null ? null : (r.harga_modal ?? r.harga_ditetapkan)! * r.konversi, subtotal: r.harga_modal == null && r.harga_ditetapkan == null ? null : ((r.harga_modal ?? r.harga_ditetapkan)! * r.konversi * r.qty) }))} />}
    <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Cetak Kirim Mutasi</DialogTitle>
          <DialogDescription>{dok ? "Cetak " + dok.nomor + " dalam ukuran A4?" : "Menyiapkan dokumen."}</DialogDescription></DialogHeader>
        {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : !dok && <GarisMemuat />}
        <DialogFooter><Button variant="outline" onClick={tutup}>Batal</Button>
          <Button disabled={!dok} onClick={() => requestAnimationFrame(() => { window.print(); tutup(); })}>Ya, Lanjutkan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
function totalKirim(baris: BarisKirim[]) {
  if (baris.some((r) => r.harga_modal == null && r.harga_ditetapkan == null)) return undefined;
  return baris.reduce((total, r) => total + (r.harga_modal ?? r.harga_ditetapkan)! * r.konversi * r.qty, 0);
}
