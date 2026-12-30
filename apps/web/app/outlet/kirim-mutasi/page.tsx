"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { DialogHapus, DialogVoid, useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { Isian, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, GarisMemuat } from "../../central-kitchen/_bersama/muat";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { TabelGeser } from "../../central-kitchen/_bersama/tabel-geser";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { useAkses } from "../../masuk/sesi";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { alamatKirimMutasi, angka, normalisasiAngka, rpcKirim, statusKirim, tindakanKirim, type AksiKirim, type BarisKirim, type DetailKirim, type IsianKirim } from "./data";

const labelAksi: Record<AksiKirim, string> = { lihat: "Lihat detail", ubah: "Ubah", final: "Simpan Final", hapus: "Hapus Draf", void: "Void", cetak: "Cetak" };
const ikon: Record<AksiKirim, keyof typeof ikonAksi> = { lihat: "lihat", ubah: "ubah", final: "simpan", hapus: "hapus", void: "void", cetak: "cetak" };
const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

export default function Page() { return <Suspense fallback={<GarisMemuat />}><Pintu /></Suspense>; }
function Pintu() {
  const akses = useAkses();
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  if (!["owner", "manager", "purchasing", "finance", "crew"].includes(peran)) return null;
  return <Layar peran={peran} />;
}
function Layar({ peran }: { peran: string }) {
  const params = useSearchParams();
  const navbar = useOutletAktif();
  const bolehUbah = peran !== "finance";
  const [id, setId] = useState(params.get("id") ?? "");
  const [mode, setMode] = useState<AksiKirim>(params.get("id") ? "lihat" : "lihat");
  const [pesan, setPesan] = useState("");
  const [versi, setVersi] = useState(0);
  const buka = (baru: string, aksi: AksiKirim) => { history.pushState(null, "", alamatKirimMutasi + (baru ? "?id=" + baru : "")); setId(baru); setMode(aksi); setPesan(""); };
  const selesai = (baru: string, info: string) => { history.replaceState(null, "", alamatKirimMutasi + (baru ? "?id=" + baru : "")); setId(baru); setMode("lihat"); setPesan(info); setVersi((v) => v + 1); };
  const kembali = () => { history.replaceState(null, "", alamatKirimMutasi); setId(""); setMode("lihat"); };
  if (id) return <Dokumen key={id + ":" + versi} id={id} mode={mode} peran={peran} outletAktif={navbar} bolehUbah={bolehUbah} kembali={kembali} buka={buka} selesai={selesai} pesan={pesan} />;
  return <Daftar key={navbar + ":" + versi} outlet={navbar} bolehUbah={bolehUbah} buka={buka} pesan={pesan} />;
}
function useData<T>(ambil: () => Promise<T>) {
  const [data, setData] = useState<T>(); const [galat, setGalat] = useState("");
  const muat = useCallback(() => { void ambil().then(setData).catch((e: Error) => setGalat(e.message)); }, [ambil]);
  useEffect(() => { let aktif = true; void ambil().then((x) => { if (aktif) setData(x); }).catch((e: Error) => { if (aktif) setGalat(e.message); }); return () => { aktif = false; }; }, [ambil]);
  return { data, galat, muat };
}
function Daftar({ outlet, bolehUbah, buka, pesan }: { outlet: string; bolehUbah: boolean; buka: (id: string, aksi: AksiKirim) => void; pesan: string }) {
  const [cari, setCari] = useState(""); const [status, setStatus] = useState<string[]>([]); const [halaman, setHalaman] = useState(1);
  const ambil = useCallback(() => rpcKirim("outlet_daftar_kirim_mutasi", { outlet_id: outlet, cari, status, halaman: 1, ukuran: 100 }), [outlet, cari, status]);
  const hasil = useData(ambil); const data = hasil.data?.daftar ?? [];
  const rows = data; const jumlahMaks = rows.reduce((m, d) => Math.max(m, tindakanKirim(d, bolehUbah).length), 1);
  const buat = bolehUbah && <TombolAksi aksi="tambah" utama onClick={() => buka("", "ubah")}>Buat dokumen</TombolAksi>;
  return <section className="flex min-h-0 flex-1 flex-col gap-4"><header className="flex flex-wrap items-center justify-between gap-2"><h1 className={judulHalaman}>Kirim Mutasi</h1>{buat}</header>{pesan && <PesanInduk>{pesan}</PesanInduk>}
    <TabelCK judul="Kirim Mutasi" kolom={["Nomor", "Tanggal", ...(outlet === "semua" ? ["Asal", "Tujuan"] : ["Tujuan"]), "Barang", "Total barang", "Status"]} kolomAngka={["Total barang"]} aksi page={halaman} setPage={setHalaman}
      memuat={!hasil.data && !hasil.galat} menyegarkan={false} pesan={hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : undefined}
      kosong={{ judul: "Belum ada Kirim Mutasi", aksi: buat }} cari={<input className="h-10 w-full rounded-md border bg-background px-3 text-sm" type="search" aria-label="Cari Kirim Mutasi" placeholder="Cari nomor, outlet, SKU, atau barang…" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<div className="flex gap-2"><Pilihan label="Status" value={status[0] ?? ""} opsi={[{ value: "", label: "Semua status" }, ...statusKirim.map((v) => ({ value: v, label: v }))]} ubah={(v) => { setStatus(v ? [v] : []); setHalaman(1); }} /></div>}
      rows={rows.map((d) => ({ id: d.id, sel: [<TeksSel key="nomor" bukaSaatDiketuk>{d.nomor}</TeksSel>, formatTanggal(d.tanggal), ...(outlet === "semua" ? [d.asal_nama, d.tujuan_nama] : [d.tujuan_nama]), <TeksSel key="barang" bukaSaatDiketuk>{d.barang.join(", ") || "—"}</TeksSel>, angka(d.total_barang), <Status key="status" nilai={d.status} />], aksi: <AksiBaris nama={d.nomor} jumlahMaks={jumlahMaks} tindakan={tindakanKirim(d, bolehUbah).map((a) => ({ nama: labelAksi[a], ikon: ikonAksi[ikon[a]], jalankan: () => buka(d.id, a) }))} /> }))} />
  </section>;
}
function Dokumen({ id, mode, peran, outletAktif, bolehUbah, kembali, buka, selesai, pesan }: { id: string; mode: AksiKirim; peran: string; outletAktif: string; bolehUbah: boolean; kembali: () => void; buka: (id: string, aksi: AksiKirim) => void; selesai: (id: string, p: string) => void; pesan: string }) {
  const ambil = useCallback(() => rpcKirim("outlet_detail_kirim_mutasi", { id }), [id]); const hasil = useData(ambil);
  if (hasil.galat) return <section className="grid gap-4"><KembaliInduk judul="Kirim Mutasi" href={alamatKirimMutasi} kembali={kembali} /><GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /></section>;
  if (!hasil.data) return <GarisMemuat />;
  const edit = bolehUbah && (mode === "ubah" || mode === "final") && hasil.data.status === "Draf";
  if (edit) return <Formulir awal={hasil.data} outletAktif={outletAktif} crew={peran === "crew"} kembali={() => buka(id, "lihat")} selesai={selesai} />;
  return <Detail dok={hasil.data} bolehUbah={bolehUbah} kembali={kembali} ubah={() => buka(id, "ubah")} selesai={selesai} pesan={pesan} />;
}
function Detail({ dok, bolehUbah, kembali, ubah, selesai, pesan }: { dok: DetailKirim; bolehUbah: boolean; kembali: () => void; ubah: () => void; selesai: (id: string, p: string) => void; pesan: string }) {
  const [dialog, setDialog] = useState<"hapus" | "void" | "cetak" | null>(null); const [alasanVoid, setAlasanVoid] = useState(""); const [sibuk, setSibuk] = useState(false); const [galat, setGalat] = useState(""); const permintaan = useRef(crypto.randomUUID());
  async function aksi(a: "hapus" | "void", alasan?: string) { setSibuk(true); setGalat(""); try { await rpcKirim("outlet_aksi_kirim_mutasi", { id: dok.id, revisi: dok.revisi, aksi: a, alasan, permintaan: permintaan.current }); selesai("", a === "hapus" ? "Draf dihapus." : "Kirim Mutasi di-Void."); } catch (e) { setGalat(e instanceof Error ? e.message : "Aksi gagal."); } finally { setSibuk(false); setDialog(null); } }
  return <section className="grid gap-4"><KepalaDetail judul="Kirim Mutasi" status={dok.status} identitas={dok.nomor} kembali={<KembaliInduk judul="Kirim Mutasi" href={alamatKirimMutasi} kembali={kembali} />} />{pesan && <PesanInduk>{pesan}</PesanInduk>}{galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><dl className="grid gap-3 sm:grid-cols-3"><div><dt className="text-sm text-muted-foreground">Asal</dt><dd>{dok.asal_nama}</dd></div><div><dt className="text-sm text-muted-foreground">Tujuan</dt><dd>{dok.tujuan_nama}</dd></div><div><dt className="text-sm text-muted-foreground">Tanggal</dt><dd>{formatTanggal(dok.tanggal)}</dd></div></dl></Card>
    <Card className={kartuIsian}><h2 className="font-semibold">Barang Dikirim</h2><TabelBaris rows={dok.baris} /></Card><KartuCatatan value={dok.catatan} onChange={() => undefined} disabled />{dok.tugas && <PesanInduk>Pengantaran: {dok.tugas.status}</PesanInduk>}
    <BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[dok.status === "Draf" && bolehUbah && { aksi: "hapus", label: "Hapus Draf", merusak: true, disabled: sibuk, jalankan: () => setDialog("hapus") }, dok.status === "Final" && bolehUbah && { aksi: "void", label: "Void", merusak: true, disabled: sibuk, jalankan: () => { setAlasanVoid(""); setDialog("void"); } }, dok.status === "Draf" && bolehUbah && { aksi: "ubah", label: "Ubah", disabled: sibuk, jalankan: ubah }]} utama={dok.status === "Final" ? <TombolAksi aksi="cetak" utama onClick={() => setDialog("cetak")}>Cetak</TombolAksi> : undefined} />
    <DialogHapus open={dialog === "hapus"} nama="draf Kirim Mutasi" deskripsi="Draf dihapus permanen. Nomornya tidak dipakai ulang." identitas={[{ label: "Nomor", value: dok.nomor }]} sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={() => void aksi("hapus")} /><DialogVoid open={dialog === "void"} nama="Kirim Mutasi" deskripsi={dok.nomor} sibuk={sibuk} tutup={() => setDialog(null)} konfirmasi={() => void aksi("void", alasanVoid)} alasan={alasanVoid} isiAlasan={setAlasanVoid} labelAksi="Void dokumen" />
    {dialog === "cetak" && <Cetak dok={dok} tutup={() => setDialog(null)} />}
  </section>;
}
function TabelBaris({ rows }: { rows: BarisKirim[] }) { return <TabelGeser><Table aria-label="Barang Dikirim"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead><TableHead angka>Harga modal</TableHead></TableRow></TableHeader><TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell><TeksSel bukaSaatDiketuk>{r.nama}</TeksSel><span className="block text-xs text-muted-foreground">{r.sku}</span></TableCell><TableCell angka>{angka(r.qty)}</TableCell><TableCell>{r.satuan}{r.konversi !== 1 && <span className="block text-xs text-muted-foreground">1 {r.satuan} = {angka(r.konversi)} dasar</span>}</TableCell><TableCell angka>{r.harga_modal == null ? "—" : angka(r.harga_modal)}</TableCell></TableRow>)}</TableBody></Table></TabelGeser>; }
function Formulir({ awal, outletAktif, crew, kembali, selesai }: { awal: DetailKirim | null; outletAktif: string; crew: boolean; kembali: () => void; selesai: (id: string, p: string) => void }) {
  const [asal, setAsal] = useState(awal?.asal_id ?? (outletAktif === "semua" ? "" : outletAktif)); const [tujuan, setTujuan] = useState(awal?.tujuan_id ?? ""); const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni); const [catatan, setCatatan] = useState(awal?.catatan ?? ""); const [baris, setBaris] = useState<IsianKirim["baris"]>(() => awal?.baris.map((r) => ({ bahan_id: r.bahan_id, satuan_id: r.satuan_id, satuan: r.satuan, konversi: r.konversi, qty: angka(r.qty) })) ?? []); const [galat, setGalat] = useState(""); const [sibuk, setSibuk] = useState(false); const [dialog, setDialog] = useState(false); const permintaan = useRef(crypto.randomUUID()); const batal = useBatalUbah(); const snapshot = JSON.stringify([asal, tujuan, tanggal, catatan, baris]); const semula = useRef(snapshot);
  const opsi = useData(useCallback(() => rpcKirim("outlet_opsi_kirim_mutasi", { asal_id: asal, tujuan_id: tujuan || undefined }), [asal, tujuan])); const katalog = opsi.data?.barang ?? []; const outletList = opsi.data?.outlet ?? [];
  const pilihBarang = (bahan_id: string) => { const b = katalog.find((x) => x.id === bahan_id); const s = b?.satuan[0]; if (!b || !s || baris.some((r) => r.bahan_id === bahan_id)) return; setBaris((v) => [...v, { bahan_id, satuan_id: s.id, satuan: s.nama, konversi: s.faktor, qty: "" }]); };
  const ubahBaris = (id: string, patch: Partial<IsianKirim["baris"][number]>) => setBaris((v) => v.map((r) => r.bahan_id === id ? { ...r, ...patch } : r));
  function keluar() { batal.batal(snapshot !== semula.current, kembali); }
  async function simpan(final: boolean) { setDialog(false); if (!asal || !tujuan || !tanggal) { setGalat("Pilih asal, tujuan, dan tanggal."); return; } setSibuk(true); setGalat(""); try { const muatan = { ...(awal ? { id: awal.id, revisi: awal.revisi } : {}), asal_id: asal, tujuan_id: tujuan, tanggal, catatan, baris: baris.map((r) => ({ ...r, qty: normalisasiAngka(r.qty) })), final, permintaan: permintaan.current }; const hasil = await rpcKirim("outlet_simpan_kirim_mutasi", muatan); selesai(hasil.id, final ? "Kirim Mutasi disimpan final." : "Draf disimpan."); } catch (e) { setGalat(e instanceof Error ? e.message : "Kirim Mutasi gagal disimpan."); } finally { setSibuk(false); } }
  return <section className="grid gap-4"><KepalaDetail judul="Kirim Mutasi" status="Draf" identitas={awal?.nomor} kembali={<KembaliInduk judul={awal ? "Kirim Mutasi" : "Kirim Mutasi"} href={alamatKirimMutasi} kembali={keluar} />} />{galat && <PesanInduk gagal>{galat}</PesanInduk>}<Card className={kartuIsian}><h2 className="font-semibold">Informasi Dokumen</h2><div className="grid gap-4 md:grid-cols-3"><Isian label="Outlet asal *"><Pilihan label="Outlet asal" value={asal} disabled={!!awal || crew || sibuk} opsi={asal ? [{ value: asal, label: asal }] : [{ value: "", label: "Pilih outlet asal" }, ...outletList.map((o) => ({ value: o.id, label: o.nama }))]} ubah={setAsal} /></Isian><Isian label="Outlet tujuan *"><Pilihan label="Outlet tujuan" value={tujuan} disabled={!!awal || sibuk} opsi={[{ value: "", label: "Pilih outlet tujuan" }, ...outletList.map((o) => ({ value: o.id, label: o.nama }))]} ubah={setTujuan} /></Isian><Isian label="Tanggal *"><PilihTanggal id="tanggal" nilai={tanggal} ubah={setTanggal} disabled={sibuk} /></Isian></div></Card><Card className={kartuIsian}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Barang Dikirim</h2>{!awal && <Pilihan label="Tambah barang" value="" opsi={[{ value: "", label: "Atur Barang" }, ...katalog.map((b) => ({ value: b.id, label: b.nama + " · " + b.sku }))]} ubah={(id) => { if (id) pilihBarang(id); }} />}</div><TabelGeser><Table aria-label="Barang Dikirim"><TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead><TableHead>Saldo asal</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader><TableBody>{baris.map((r) => { const b = katalog.find((x) => x.id === r.bahan_id); return <TableRow key={r.bahan_id}><TableCell><TeksSel bukaSaatDiketuk>{b?.nama ?? r.bahan_id}</TeksSel><span className="block text-xs text-muted-foreground">{b?.sku ?? ""}</span></TableCell><TableCell angka><InputAngka aria-label={"Jumlah " + (b?.nama ?? r.bahan_id)} desimal={3} value={r.qty} disabled={sibuk} ubah={(qty) => ubahBaris(r.bahan_id, { qty })} /></TableCell><TableCell><Pilihan label="Satuan" value={r.satuan_id} disabled={sibuk} opsi={(b?.satuan ?? []).map((s) => ({ value: s.id, label: s.nama }))} ubah={(v) => { const s = b?.satuan.find((x) => x.id === v); if (s) ubahBaris(r.bahan_id, { satuan_id: s.id, satuan: s.nama, konversi: s.faktor }); }} /></TableCell><TableCell angka>{angka(b?.saldo)}</TableCell><TableCell><Button type="button" variant="ghost" onClick={() => setBaris((v) => v.filter((x) => x.bahan_id !== r.bahan_id))}>Hapus</Button></TableCell></TableRow>; })}{!baris.length && <TableRow><TableCell colSpan={5}>Belum ada barang.</TableCell></TableRow>}</TableBody></Table></TabelGeser></Card><KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} disabled={sibuk}/><BilahAksi label="Tombol bawah" pisahkanAksi sekunder={[awal && { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: keluar }, { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => void simpan(false) }]} utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => setDialog(true)}>Simpan Final</TombolAksi>}/>{batal.dialog}<DialogFinal open={dialog} sibuk={sibuk} tutup={() => setDialog(false)} simpan={() => void simpan(true)}/></section>;
}
function DialogFinal({ open, sibuk, tutup, simpan }: { open: boolean; sibuk: boolean; tutup: () => void; simpan: () => void }) { return <div>{open && <div role="dialog" className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"><Card className="w-full max-w-md p-6"><h2 className="font-semibold">Simpan final?</h2><p className="py-4 text-sm">Saldo outlet asal akan berkurang dan tugas pengantaran dibuat.</p><div className="flex justify-end gap-2"><Button variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button><Button disabled={sibuk} onClick={simpan}>Ya, simpan</Button></div></Card></div>}</div>; }
function Cetak({ dok, tutup }: { dok: DetailKirim; tutup: () => void }) { useEffect(() => { window.print(); tutup(); }, [tutup]); return <div className="print:block"><h1>Kirim Mutasi {dok.nomor}</h1><p>{dok.asal_nama} → {dok.tujuan_nama} · {formatTanggal(dok.tanggal)}</p><TabelBaris rows={dok.baris} /></div>; }
