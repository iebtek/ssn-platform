"use client";

import { useRef, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Isian, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TabelGeser } from "../../central-kitchen/_bersama/tabel-geser";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { rpcTerima, type TutupMutasi } from "../terima-mutasi/data";
import { angka, normalisasiAngka, rpcKirim, type DetailKirim } from "./data";

const caraSisa = ["Kembali", "Hilang", "Rusak"] as const;

export function TutupSisaMutasi({ dok, tutup, selesai }: { dok: DetailKirim; tutup: () => void; selesai: () => void }) {
  const [cara, setCara] = useState<TutupMutasi["cara"]>();
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const permintaan = useRef({ isi: "", id: "" });
  async function simpan() {
    if (!cara || !alasan.trim()) return;
    const muatan = { kirim_id: dok.id, cara, alasan: alasan.trim() };
    const isi = JSON.stringify(muatan);
    if (permintaan.current.isi !== isi) permintaan.current = { isi, id: crypto.randomUUID() };
    setSibuk(true);
    setGalat("");
    try {
      await rpcTerima("outlet_tutup_sisa_mutasi", { ...muatan, permintaan: permintaan.current.id });
      selesai();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Sisa gagal ditutup.");
    } finally {
      setSibuk(false);
    }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Tutup sisa mutasi {dok.nomor}?</DialogTitle>
        <DialogDescription>Barang ini belum diterima {labelOutlet(dok.tujuan_id, dok.tujuan_nama)}. Sisa yang ditutup tidak bisa diterima lagi.</DialogDescription>
      </DialogHeader>
      <TabelGeser><Table aria-label="Barang belum diterima">
        <TableHeader><TableRow><TableHead>Barang</TableHead><TableHead angka>Dikirim</TableHead><TableHead angka>Diterima</TableHead><TableHead angka>Sisa</TableHead></TableRow></TableHeader>
        <TableBody>{dok.baris.filter((r) => (r.qty_sisa ?? 0) > 0).map((r) => <TableRow key={r.id}>
          <TableCell>{r.nama}</TableCell><TableCell angka>{angka(r.qty)} {r.satuan}</TableCell>
          <TableCell angka>{angka(r.qty_diterima)} {r.satuan}</TableCell><TableCell angka>{angka(r.qty_sisa)} {r.satuan}</TableCell>
        </TableRow>)}</TableBody>
      </Table></TabelGeser>
      <Isian label="Sisa barang ini ke mana?">
        <Pilihan label="Sisa barang ini ke mana?" value={cara ?? ""} placeholder="Pilih penyelesaian" disabled={sibuk}
          ubah={(v) => setCara(v as TutupMutasi["cara"])} opsi={caraSisa.map((value) => ({ value, label: value }))} />
      </Isian>
      {cara && <PesanInduk menunggu>{cara === "Kembali"
        ? `Stok ${labelOutlet(dok.asal_id, dok.asal_nama)} bertambah sebesar sisa dengan harga kiriman.`
        : "Stok tidak bertambah di outlet mana pun."}</PesanInduk>}
      <Isian label="Alasan *"><Textarea aria-label="Alasan penutupan" maxLength={500} value={alasan} disabled={sibuk} onChange={(e) => setAlasan(e.target.value)} /></Isian>
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      <DialogFooter><Button variant="outline" onClick={tutup} disabled={sibuk}>Batal</Button>
        <Button disabled={!cara || !alasan.trim() || sibuk} onClick={() => void simpan()}>Tutup sisa</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

export function HargaMutasi({ dok, selesai }: { dok: DetailKirim; selesai: () => void }) {
  const [barisId, setBaris] = useState("");
  const [harga, setHarga] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const opsi = dok.baris.filter((r) => r.harga_modal == null && r.harga_ditetapkan == null);
  if (!opsi.length) return null;
  async function simpan() {
    setSibuk(true);
    setGalat("");
    try {
      await rpcKirim("outlet_tetapkan_harga_mutasi", { kirim_id: dok.id, kirim_baris_id: barisId, harga: normalisasiAngka(harga) });
      selesai();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Harga gagal ditetapkan.");
    } finally {
      setSibuk(false);
    }
  }
  return <div className="grid gap-3">
    <Isian label="Barang yang menunggu harga"><Pilihan label="Barang yang menunggu harga" value={barisId} ubah={(id) => { setBaris(id); setHarga(""); }}
      opsi={opsi.map((r) => ({ value: r.id, label: r.nama }))} disabled={sibuk} placeholder="Pilih barang" /></Isian>
    {barisId && <>
      <Isian label="Harga modal per satuan dasar"><InputAngka aria-label="Harga modal per satuan dasar" value={harga} ubah={setHarga} desimal={3} disabled={sibuk} /></Isian>
      <PesanInduk>Nilai dicatat pada tanggal penetapan tanpa mengubah jumlah stok.</PesanInduk>
      <Button variant="outline" disabled={!harga || sibuk} onClick={() => void simpan()}>Tetapkan harga modal</Button>
    </>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
  </div>;
}
