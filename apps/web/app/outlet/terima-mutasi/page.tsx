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
import { formatTanggal, formatRupiah } from "../../central-kitchen/_bersama/isian";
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
import { aturKunciOutletNavbar, rpcOutlet } from "../_bersama/data-outlet";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { alamatTerimaMutasi, angka, normalisasiAngka, rincianGalatBaris, rpcTerima, statusTerima, tindakanTerima, type AksiTerima, type BarisTerima, type DetailTerima, type IsianTerima } from "./data";

const labelAksi: Record<AksiTerima, string> = { lihat: "Lihat detail", ubah: "Ubah", final: "Simpan Final", hapus: "Hapus Draf", void: "Void", cetak: "Cetak" };
const ikon: Record<AksiTerima, keyof typeof ikonAksi> = { lihat: "lihat", ubah: "ubah", final: "simpan", hapus: "hapus", void: "void", cetak: "cetak" };
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const bacaOutletCrew = () => rpcOutlet("outlet_pilihan");
const nilaiRupiah = (nilai: number | null) => nilai == null ? "—" : formatRupiah(nilai);

export default function Page() { return <Suspense fallback={<GarisMemuat />}><Pintu /></Suspense>; }
function Pintu() {
  const akses = useAkses();
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  if (!["owner", "manager", "purchasing", "finance", "crew"].includes(peran)) return null;
  return peran === "crew" ? <PintuCrew /> : <Layar key={peran} bolehUbah={peran !== "finance"} />;
}
function PintuCrew() {
  const hasil = useMuatDaftar(bacaOutletCrew);
  if (hasil.galat) return <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />;
  if (!hasil.data) return <GarisMemuat />;
  const outlet = hasil.data.mode === "terkunci" ? hasil.data.outlet_id : null;
  return outlet ? <Layar key={outlet} outletCrew={outlet} bolehUbah /> : <PesanInduk gagal>Outlet Crew tidak tersedia.</PesanInduk>;
}
function Layar({ bolehUbah, outletCrew }: { bolehUbah: boolean; outletCrew?: string }) {
  const params = useSearchParams();
  const navbar = useOutletAktif();
  const outletAktif = outletCrew ?? navbar;
  const [id, setId] = useState(params.get("id") ?? "");
  const [mode, setMode] = useState<AksiTerima>("lihat");
  const [pesan, setPesan] = useState("");
  const [versi, setVersi] = useState(0);
  const buka = (baru: string, aksi: AksiTerima) => { history.pushState(null, "", alamatTerimaMutasi + (baru ? "?id=" + encodeURIComponent(baru) : "")); setId(baru); setMode(aksi); setPesan(""); };
  const selesai = (baru: string, info: string) => { history.replaceState(null, "", alamatTerimaMutasi + (baru ? "?id=" + encodeURIComponent(baru) : "")); setId(baru); setMode("lihat"); setPesan(info); setVersi((v) => v + 1); };
  const kembali = () => { history.replaceState(null, "", alamatTerimaMutasi); setId(""); setMode("lihat"); };
  if (id) return <Dokumen key={id + ":" + versi} id={id} mode={mode} bolehUbah={bolehUbah} outletAktif={outletAktif} outletCrew={outletCrew} kembali={kembali} buka={buka} selesai={selesai} pesan={pesan} />;
  if (bolehUbah && mode === "ubah") return <Formulir awal={null} outletAktif={outletAktif} outletCrew={outletCrew} kembali={kembali} selesai={selesai} />;
  return <Daftar key={outletAktif} outlet={outletAktif} bolehUbah={bolehUbah} buka={buka} pesan={pesan} />;
}
function Daftar({ outlet, bolehUbah, buka, pesan }: { outlet: string; bolehUbah: boolean; buka: (id: string, aksi: AksiTerima) => void; pesan: string }) {
  const [cari, setCari] = useState(""); const [[awal, akhir], setPeriode] = useState(["", ""]); const [status, setStatus] = useState<string[]>([]); const [halaman, setHalaman] = useState(1); const [ukuran, setUkuran] = useState(ukuranHalamanAwal);
  const ambil = useCallback(() => rpcTerima("outlet_daftar_terima_mutasi", { outlet_id: outlet, cari, awal, akhir, status, halaman, ukuran }), [outlet, cari, awal, akhir, status, halaman, ukuran]);
  const hasil = useMuatDaftar(ambil); const rows = hasil.data?.daftar ?? []; const buat = bolehUbah && <TombolAksi aksi="tambah" utama onClick={() => buka("", "ubah")}>Buat dokumen</TombolAksi>; const tersaring = !!(cari || awal || akhir || status.length);
  const reset = () => { setCari(""); setPeriode(["", ""]); setStatus([]); setHalaman(1); };
  return <section className="flex min-h-0 flex-1 flex-col gap-4"><header className="flex flex-wrap items-center justify-between gap-2"><h1 className={judulHalaman}>Terima Mutasi</h1>{buat}</header>{pesan && <PesanInduk>{pesan}</PesanInduk>}
    <TabelCK judul="Terima Mutasi" kolom={["Nomor", "Nomor Mutasi", "Tanggal", ...(outlet === "semua" ? ["Asal", "Tujuan"] : ["Asal"]), "Barang", "Total barang", "Status"]} kolomAngka={["Total barang"]} aksi page={halaman} setPage={setHalaman} paginationServer={{ total: hasil.data?.total ?? 0, ukuran, setUkuran: (n) => { setUkuran(n); setHalaman(1); } }} memuat={!hasil.data && !hasil.galat} menyegarkan={hasil.menyegarkan} pesan={hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : undefined} kosong={{ judul: "Belum ada Terima Mutasi", aksi: buat, reset: tersaring && reset }} cari={<Input type="search" aria-label="Cari Terima Mutasi" placeholder="Cari nomor, mutasi, outlet, SKU, atau barang…" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />} toolbar={<><RentangTanggal semuaTanggal nilai={[awal, akhir]} ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} /><ProductFilter label="Status" values={[...statusTerima]} selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} />{tersaring && <Button className="h-9" variant="ghost" onClick={reset}>Reset</Button>}</>}
      rows={rows.map((d) => ({ id: d.id, sel: [<TeksSel key="nomor" bukaSaatDiketuk>{d.nomor}</TeksSel>, d.kirim_nomor, formatTanggal(d.tanggal), ...(outlet === "semua" ? [labelOutlet(d.asal_id, d.asal_nama), labelOutlet(d.tujuan_id, d.tujuan_nama)] : [labelOutlet(d.asal_id, d.asal_nama)]), <TeksSel key="barang" bukaSaatDiketuk>{d.barang.join(", ") || "—"}</TeksSel>, angka(d.total_barang), <Status key="status" nilai={d.status} />], aksi: <AksiBaris nama={d.nomor} jumlahMaks={tindakanTerima(d, bolehUbah).length} tindakan={tindakanTerima(d, bolehUbah).map((a) => ({ nama: labelAksi[a], ikon: ikonAksi[ikon[a]], jalankan: () => buka(d.id, a) }))} /> }))} />
  </section>;
}
function Dokumen({ id, mode, bolehUbah, outletAktif, outletCrew, kembali, buka, selesai, pesan }: { id: string; mode: AksiTerima; bolehUbah: boolean; outletAktif: string; outletCrew?: string; kembali: () => void; buka: (id: string, aksi: AksiTerima) => void; selesai: (id: string, info: string) => void; pesan: string }) {
  const hasil = useMuatDaftar(useCallback(() => rpcTerima("outlet_detail_terima_mutasi", { id }), [id]));
  if (hasil.galat) return <section className="grid gap-4"><KembaliInduk judul="Terima Mutasi" href={alamatTerimaMutasi} kembali={kembali} /><GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /></section>;
  if (!hasil.data) return <GarisMemuat />;
  if (bolehUbah && (mode === "ubah" || mode === "final") && hasil.data.status === "Draf") return <Formulir awal={hasil.data} outletAktif={outletAktif} outletCrew={outletCrew} kembali={() => buka(id, "lihat")} selesai={selesai} />;
  return <Detail dok={hasil.data} mode={mode} bolehUbah={bolehUbah} kembali={kembali} ubah={() => buka(id, "ubah")} final={() => buka(id, "final")} selesai={selesai} pesan={pesan} />;
}
function Detail({ dok, mode, bolehUbah, kembali, ubah, final, selesai, pesan }: { dok: DetailTerima; mode: AksiTerima; bolehUbah: boolean; kembali: () => void; ubah: () => void; final: () => void; selesai: (id: string, info: string) => void; pesan: string }) {
  const [dialog, setDialog] = useState<"hapus" | "void" | "cetak" | null>(() => mode === "hapus" || mode === "void" || mode === "cetak" ? mode : null); const [alasan, setAlasan] = useState(""); const [sibuk, setSibuk] = useState(false); const [galat, setGalat] = useState(""); const permintaan = useRef({ isi: "", id: "" });
  async function aksi(a: "hapus" | "void", alasanVoid?: string) { setSibuk(true); setGalat(""); try { const muatan = { id: dok.id, revisi: dok.revisi, aksi: a, alasan: alasanVoid }; const isi = JSON.stringify(muatan); if (permintaan.current.isi !== isi) permintaan.current = { isi, id: crypto.randomUUID() }; await rpcTerima("outlet_aksi_terima_mutasi", { ...muatan, permintaan: permintaan.current.id }); selesai(a === "hapus" ? "" : dok.id, a === "hapus" ? "Draf dihapus." : "Terima Mutasi di-Void."); } catch (e) { setGalat(e instanceof Error ? e.message : "Aksi gagal."); } finally { setSibuk(false); setDialog(null); } }
  const tindakan = tindakanTerima(dok, bolehUbah);
  return <section className={formHalaman}><KepalaDetail judul="Terima Mutasi" status={dok.status} identitas={dok.nomor} kembali={<KembaliInduk judul="Terima Mutasi" href={alamatTerimaMutasi} kembali={kembali} />} />{pesan && <PesanInduk>{pesan}</PesanInduk>}{galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><dl className="grid gap-3 sm:grid-cols-4"><div><dt className="text-sm text-muted-foreground">Nomor Mutasi</dt><dd>{dok.kirim_nomor}</dd></div><div><dt className="text-sm text-muted-foreground">Outlet Asal</dt><dd>{labelOutlet(dok.asal_id, dok.asal_nama)}</dd></div><div><dt className="text-sm text-muted-foreground">Outlet Tujuan</dt><dd>{labelOutlet(dok.tujuan_id, dok.tujuan_nama)}</dd></div><div><dt className="text-sm text-muted-foreground">Tanggal Kirim</dt><dd>{formatTanggal(dok.tanggal_kirim)}</dd></div><div><dt className="text-sm text-muted-foreground">Tanggal Terima</dt><dd>{formatTanggal(dok.tanggal)}</dd></div></dl></Card>
    <Card className={kartuIsian}><h2 className="font-semibold">Barang Diterima</h2><TabelBaris rows={dok.baris} /></Card><KartuCatatan value={dok.catatan} onChange={() => undefined} disabled />{dok.alasan_void && <PesanInduk menunggu>Alasan Void · {dok.alasan_void}</PesanInduk>}
    {dok.sisa && <PesanInduk menunggu>Sisa ditutup · {dok.sisa.cara} · {formatTanggal(dok.sisa.tanggal)} · {dok.sisa.alasan}. Koreksi lewat Opname.</PesanInduk>}
    <BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[dok.status === "Draf" && bolehUbah && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") }, tindakan.includes("void") && { aksi: "void", label: "Void", merusak: true, disabled: sibuk, jalankan: () => { setAlasan(""); setDialog("void"); } }, dok.status === "Draf" && bolehUbah && { aksi: "ubah", label: "Ubah", disabled: sibuk, jalankan: ubah }, dok.status === "Draf" && bolehUbah && { aksi: "simpan", label: "Simpan Final", disabled: sibuk, jalankan: final }]} utama={dok.status === "Final" && tindakan.includes("cetak") ? <TombolAksi aksi="cetak" utama onClick={() => setDialog("cetak")}>Cetak</TombolAksi> : undefined} />
    <DialogHapus open={dialog === "hapus"} nama="draf Terima Mutasi" deskripsi="Draf dihapus permanen." identitas={[{ label: "Nomor", value: dok.nomor }]} sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={() => void aksi("hapus")} /><DialogVoid open={dialog === "void"} nama="Terima Mutasi" deskripsi={dok.nomor} sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={() => void aksi("void", alasan)} alasan={alasan} isiAlasan={setAlasan} labelAksi="Void dokumen" />{dialog === "cetak" && <Cetak id={dok.id} tutup={() => setDialog(null)} />}
  </section>;
}
function TabelBaris({ rows }: { rows: BarisTerima[] }) { return <TabelGeser><Table aria-label="Barang Diterima"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah diterima</TableHead><TableHead>Satuan</TableHead><TableHead angka>Dikirim</TableHead><TableHead angka>Diterima total</TableHead><TableHead angka>Sisa</TableHead><TableHead angka>Harga per satuan</TableHead><TableHead angka>Total</TableHead></TableRow></TableHeader><TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell><TeksSel bukaSaatDiketuk>{r.nama}</TeksSel><span className="block text-xs text-muted-foreground">{r.sku}</span></TableCell><TableCell angka>{angka(r.qty)}</TableCell><TableCell>{r.satuan}{r.konversi !== 1 && <span className="block text-xs text-muted-foreground">1 {r.satuan} = {angka(r.konversi)} dasar</span>}</TableCell><TableCell angka>{angka(r.qty_kirim)}</TableCell><TableCell angka>{angka(r.qty_diterima)}</TableCell><TableCell angka>{angka(r.qty_sisa)}</TableCell><TableCell angka>{nilaiRupiah(hargaSatuan(r))}</TableCell><TableCell angka>{nilaiRupiah(totalBaris(r, r.qty))}</TableCell></TableRow>)}</TableBody></Table></TabelGeser>; }
function Formulir({ awal, outletAktif, outletCrew, kembali, selesai }: { awal: DetailTerima | null; outletAktif: string; outletCrew?: string; kembali: () => void; selesai: (id: string, info: string) => void }) {
  useEffect(() => { aturKunciOutletNavbar(true); return () => aturKunciOutletNavbar(false); }, []);
  const [tujuan, setTujuan] = useState(awal?.tujuan_id ?? (outletAktif === "semua" ? "" : outletAktif)); const [kirim, setKirim] = useState(awal?.kirim_id ?? ""); const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni()); const [catatan, setCatatan] = useState(awal?.catatan ?? ""); const [baris, setBaris] = useState<IsianTerima["baris"]>(() => awal?.baris.map((r) => ({ kirim_baris_id: r.kirim_baris_id, bahan_id: r.bahan_id, qty: angka(r.qty) })) ?? []); const [galat, setGalat] = useState(""); const [galatBaris, setGalatBaris] = useState<Record<string, string>>({}); const [sibuk, setSibuk] = useState(false); const [dialog, setDialog] = useState(false); const permintaan = useRef({ isi: "", id: "" }); const batal = useBatalUbah(); const snapshot = JSON.stringify([tujuan, kirim, tanggal, catatan, baris]); const semula = useRef(snapshot);
  const opsi = useMuatDaftar(useCallback(() => rpcTerima("outlet_opsi_terima_mutasi", { tujuan_id: tujuan }), [tujuan])); const daftarTujuan = opsi.data?.tujuan ?? []; const kiriman = opsi.data?.kiriman ?? []; const selected = kiriman.find((x) => x.id === kirim && x.tujuan_id === tujuan);
  const tanggalKirim = awal?.tanggal_kirim ?? selected?.tanggal;
  function pilihKirim(id: string) { const k = kiriman.find((x) => x.id === id); setKirim(id); setBaris(k?.baris.map((r) => ({ kirim_baris_id: r.id, bahan_id: r.bahan_id, qty: "" })) ?? []); setGalat(""); }
  function keluar() { batal.batal(snapshot !== semula.current, kembali); }
  async function simpan(final: boolean) { setDialog(false); if (!tujuan || !kirim || !tanggal) { setGalat("Pilih outlet tujuan, nomor mutasi, dan tanggal."); return; } setSibuk(true); setGalat(""); setGalatBaris({}); const muatan = { ...(awal ? { id: awal.id, revisi: awal.revisi } : {}), tujuan_id: tujuan, kirim_id: kirim, tanggal, catatan, baris: baris.map((r) => ({ ...r, qty: normalisasiAngka(r.qty) })), final }; const isi = JSON.stringify(muatan); if (permintaan.current.isi !== isi) permintaan.current = { isi, id: crypto.randomUUID() }; try { const hasil = await rpcTerima("outlet_simpan_terima_mutasi", { ...muatan, permintaan: permintaan.current.id }); selesai(hasil.id, final ? "Terima Mutasi Final tersimpan." : "Draf Terima Mutasi tersimpan."); } catch (e) { setGalat(e instanceof Error ? e.message : "Terima Mutasi gagal disimpan."); setGalatBaris(rincianGalatBaris(e)); } finally { setSibuk(false); } }
  const tujuanOpsi = daftarTujuan.map((o) => ({ value: o.id, label: labelOutlet(o.id, o.nama) })); if (awal && !tujuanOpsi.some((o) => o.value === tujuan)) tujuanOpsi.unshift({ value: tujuan, label: labelOutlet(tujuan, awal.tujuan_nama) }); const kirimOpsi = awal ? [{ value: awal.kirim_id, label: awal.kirim_nomor }] : kiriman.filter((k) => k.tujuan_id === tujuan).map((k) => ({ value: k.id, label: k.nomor }));
  return <section className={formHalaman}><KepalaDetail judul="Terima Mutasi" status="Draf" identitas={awal?.nomor} kembali={<KembaliInduk judul="Terima Mutasi" href={alamatTerimaMutasi} kembali={keluar} />} />{galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><div className="grid gap-4 md:grid-cols-3"><Isian label="Outlet tujuan *"><Pilihan label="Outlet tujuan" value={tujuan} placeholder="Pilih outlet tujuan" disabled={!!(awal || outletCrew) || sibuk} opsi={tujuanOpsi} ubah={(v) => { setTujuan(v); setKirim(""); setBaris([]); }} /></Isian><Isian label="Nomor Mutasi *"><Pilihan label="Nomor Mutasi" value={kirim} placeholder={tujuan ? "Pilih nomor mutasi" : "Pilih outlet lebih dulu"} disabled={!!awal || !tujuan || sibuk || !kiriman.some((k) => k.tujuan_id === tujuan)} opsi={kirimOpsi} ubah={pilihKirim} /></Isian><Isian label="Outlet asal"><Input aria-label="Outlet asal" value={awal || selected ? labelOutlet((awal ?? selected)!.asal_id, (awal ?? selected)!.asal_nama) : "—"} readOnly /></Isian><Isian label="Tanggal kirim"><Input aria-label="Tanggal kirim" value={tanggalKirim ? formatTanggal(tanggalKirim) : "—"} readOnly /></Isian><Isian label="Tanggal terima *"><PilihTanggal id="tanggal-terima-mutasi" nilai={tanggal} min={tanggalKirim} maks={hariIni()} disabled={sibuk} ubah={setTanggal} /></Isian></div></Card>
    <Card className={kartuIsian}><h2 className="font-semibold">Barang Diterima</h2><TabelGeser><Table aria-label="Barang Diterima"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah diterima</TableHead><TableHead>Satuan</TableHead><TableHead angka>Dikirim</TableHead><TableHead angka>Diterima total</TableHead><TableHead angka>Sisa</TableHead><TableHead angka>Harga per satuan</TableHead><TableHead angka>Total</TableHead></TableRow></TableHeader><TableBody>{!selected && !baris.length && <TableRow><TableCell colSpan={8} className="h-24 text-center whitespace-normal text-muted-foreground">Pilih nomor mutasi untuk menampilkan barang.</TableCell></TableRow>}{baris.map((r) => { const source = selected?.baris.find((x) => x.id === r.kirim_baris_id) ?? awal?.baris.find((x) => x.kirim_baris_id === r.kirim_baris_id); const salah = galatBaris[r.bahan_id]; return <TableRow key={r.kirim_baris_id}><TableCell><TeksSel bukaSaatDiketuk>{source?.nama ?? "Barang"}</TeksSel><span className="block text-xs text-muted-foreground">{source?.sku}</span>{salah && <p id={"galat-" + r.bahan_id} role="alert" className="whitespace-normal text-sm text-destructive">{salah}</p>}</TableCell><TableCell angka><InputAngka aria-label={`Jumlah diterima ${source?.nama ?? "barang"}`} value={r.qty} disabled={sibuk} desimal={3} aria-invalid={!!salah} aria-describedby={salah ? "galat-" + r.bahan_id : undefined} ubah={(v) => { setBaris((xs) => xs.map((x) => x.kirim_baris_id === r.kirim_baris_id ? { ...x, qty: v } : x)); setGalatBaris((xs) => { const next = { ...xs }; delete next[r.bahan_id]; return next; }); }} /></TableCell><TableCell>{source?.satuan ?? "—"}</TableCell><TableCell angka>{angka(source?.qty_kirim)}</TableCell><TableCell angka>{angka(source?.qty_diterima)}</TableCell><TableCell angka>{angka(source?.qty_sisa)}</TableCell><TableCell angka>{nilaiRupiah(hargaSatuan(source))}</TableCell><TableCell angka>{nilaiRupiah(totalBaris(source, Number(normalisasiAngka(r.qty))))}</TableCell></TableRow>; })}</TableBody></Table></TabelGeser></Card><KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} disabled={sibuk} />
    <BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: keluar }, { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => void simpan(false) }]} utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog(true)}>Simpan Final</TombolAksi>} />{batal.dialog}<AlertDialog open={dialog} onOpenChange={(buka) => { if (!buka && !sibuk) setDialog(false); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Simpan Final Terima Mutasi?</AlertDialogTitle><AlertDialogDescription>Saldo outlet tujuan bertambah sesuai jumlah yang diterima dan tugas pengantaran ditutup.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel><AlertDialogAction disabled={sibuk} onClick={() => void simpan(true)}>Ya, simpan</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></section>;
}
function hargaSatuan(baris?: BarisTerima) {
  const harga = baris?.harga_modal ?? baris?.harga_ditetapkan;
  return baris && harga != null ? harga * baris.konversi : null;
}
function totalBaris(baris: BarisTerima | undefined, qty: number | null) {
  const harga = hargaSatuan(baris);
  return harga == null || qty == null ? null : harga * qty;
}
function Cetak({ id, tutup }: { id: string; tutup: () => void }) { const hasil = useMuatDaftar(useCallback(() => rpcTerima("outlet_cetak_terima_mutasi", { id }), [id])); const dok = hasil.data; return <><Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}><DialogContent><DialogHeader><DialogTitle>Cetak Terima Mutasi</DialogTitle><DialogDescription>{dok ? `Cetak ${dok.nomor} dalam ukuran A4?` : "Menyiapkan dokumen."}</DialogDescription></DialogHeader>{hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : !dok && <GarisMemuat />}<DialogFooter><Button variant="outline" onClick={tutup}>Batal</Button><Button disabled={!dok} onClick={() => requestAnimationFrame(() => { window.print(); tutup(); })}>Ya, Lanjutkan</Button></DialogFooter></DialogContent></Dialog>{dok && <TabelCetakPembelian kelas="terima-mutasi-cetak" judul="Terima Mutasi" unit="Outlet" merek="seblak-ngambek" tandaTangan={["Diterima", "Diperiksa"]} isian={[["Nomor", dok.nomor], ["Nomor Mutasi", dok.kirim_nomor], ["Tanggal Kirim", formatTanggal(dok.tanggal_kirim)], ["Tanggal Terima", formatTanggal(dok.tanggal)], ["Outlet Asal", labelOutlet(dok.asal_id, dok.asal_nama)], ["Outlet Tujuan", labelOutlet(dok.tujuan_id, dok.tujuan_nama)], ["Catatan", dok.catatan]]} total={totalTerima(dok.baris)} baris={dok.baris.filter((r) => (r.qty ?? 0) > 0).map((r) => ({ nama: r.nama, jumlah: r.qty ?? 0, satuan: r.satuan, harga: hargaSatuan(r), subtotal: totalBaris(r, r.qty) }))} />}</>; }

function totalTerima(baris: BarisTerima[]) {
  const fisik = baris.filter((r) => (r.qty ?? 0) > 0);
  if (fisik.some((r) => hargaSatuan(r) == null)) return undefined;
  return fisik.reduce((total, r) => total + (totalBaris(r, r.qty) ?? 0), 0);
}
