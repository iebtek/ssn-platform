"use client";

import { useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { Field } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { PesanInduk } from "../_bersama/induk";
import { Pilihan } from "../_bersama/pilihan";
import { Status } from "../_bersama/status";
import { judulHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { Angka, DetailResep, LabelIsian, tandaPrototipe } from "./detail";
import { bahanContoh, produkContoh } from "./contoh";
import { ambilDraf, nilaiResep, type BarisResep, type Produk, type Versi } from "./resep";

const judul = "Acuan Produksi";
const satuanHasil = ["g", "ml", "pcs", "lembar"].map((satuan) => ({ label: satuan, value: satuan }));
const cariNama = (nilai: string) => nilai.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
const kolom = ["Nama", "Ringkasan bahan", "Versi aktif", "Hasil standar", "Draf"];

export default function AcuanProduksi() {
  const akses = useAkses();
  const biaya = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const bolehUkur = akses.status === "aktif" && akses.peran === "owner";
  const [produk, setProduk] = useState(produkContoh);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [pilih, setPilih] = useState<{ id: string; nomor: number }>();
  const [edit, setEdit] = useState<Versi>();
  const [dialog, setDialog] = useState<"baru" | "pilih" | "aktif">();
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [cariBarang, setCariBarang] = useState("");
  const [namaBaru, setNamaBaru] = useState("");
  const [satuanBaru, setSatuanBaru] = useState("");
  const [hasilBaru, setHasilBaru] = useState<number>(NaN);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [galatDialog, setGalatDialog] = useState("");
  const produksi = produk.filter((p) => p.jenis === "Produksi");
  const opsi = [...bahanContoh, ...produksi];
  const barang = new Map(opsi.map((b) => [b.id, b]));
  const aktif = produk.find((p) => p.id === pilih?.id);
  const versi = edit ?? aktif?.versi.find((v) => v.nomor === pilih?.nomor);

  function simpanVersi(id: string, v: Versi) {
    setProduk((lama) => lama.map((p) => p.id !== id ? p : {
      ...p, versi: p.versi.some((asal) => asal.nomor === v.nomor)
        ? p.versi.map((asal) => asal.nomor === v.nomor ? v : asal) : [...p.versi, v],
    }));
  }
  function buka(p: Produk, v: Versi, draf = false) {
    setPilih({ id: p.id, nomor: v.nomor });
    setEdit(draf ? v : undefined);
    setGalat("");
    setPesan("");
  }
  function masukEdit(p: Produk) {
    const draf = ambilDraf(p);
    if (!p.versi.includes(draf)) simpanVersi(p.id, draf);
    buka(p, draf, true);
  }
  function bukaDialog(jenis: NonNullable<typeof dialog>) {
    setGalatDialog("");
    setDialog(jenis);
  }
  function kembali() {
    setPilih(undefined);
    setEdit(undefined);
    setGalat("");
    setPesan("");
  }
  function ubahResep(patch: Partial<Versi>) {
    setEdit((v) => v && { ...v, ...patch, hpp: undefined });
  }
  function ubahBaris(id: string, patch: Partial<BarisResep>) {
    if (edit) ubahResep({ baris: edit.baris.map((b) => b.id === id ? { ...b, ...patch } : b) });
  }
  function buat() {
    if (!biaya) return;
    const nama = namaBaru.trim().replace(/\s+/g, " ");
    if (!nama || !satuanBaru || !(hasilBaru > 0)) {
      setGalatDialog("Isi nama, satuan hasil, dan hasil standar lebih dari nol.");
      return;
    }
    if (nama.length > 30) {
      setGalatDialog("Nama produk maksimal 30 karakter.");
      return;
    }
    const namaBersih = (n: string) => cariNama(n.replace(/^\[Contoh\]\s*/i, ""));
    if (produk.some((p) => namaBersih(p.nama) === namaBersih(nama))) {
      setGalatDialog("Nama produk sudah ada.");
      return;
    }
    const draf: Versi = { nomor: 1, status: "Draf", hasil: hasilBaru, addCost: 0, baris: [] };
    const baru: Produk = { id: crypto.randomUUID(), nama, jenis: "Produksi", satuan: satuanBaru, versi: [draf] };
    setProduk((lama) => [...lama, baru]);
    buka(baru, draf, true);
    setDialog(undefined);
    setPesan("Acuan baru dibuat sebagai Draf versi 1.");
  }
  function simpan(final: boolean) {
    if (!aktif || !edit || (final && !biaya)) return;
    setGalat("");
    setPesan("");
    setGalatDialog("");
    try {
      const alasanBersih = alasan.trim();
      if (final && !alasanBersih) throw Error("Isi alasan perubahan sebelum mengaktifkan resep.");
      if (final && !edit.baris.length) throw Error("Pilih setidaknya satu bahan atau sub-resep.");
      const hasil = nilaiResep(aktif, edit, produk, bahanContoh);
      if (final && hasil.tanpaHarga.length) throw Error("Harga belum lengkap " + hasil.tanpaHarga.join(", ") + ".");
      const tersimpan = { ...edit, hpp: edit.baris.length && !hasil.tanpaHarga.length ? hasil.hpp : undefined };
      if (!final) {
        simpanVersi(aktif.id, tersimpan);
        setEdit(tersimpan);
        setPesan("Draf versi " + edit.nomor + " tersimpan.");
        return;
      }
      const tanggal = hariIni();
      const v: Versi = { ...tersimpan, status: "Aktif", dari: tanggal, alasan: alasanBersih };
      setProduk((lama) => lama.map((p) => p.id !== aktif.id ? p : {
        ...p,
        versi: p.versi.map((asal) => asal.nomor === v.nomor ? v
          : asal.status === "Aktif" ? { ...asal, status: "Diganti", sampai: tanggal } : asal),
      }));
      buka(aktif, v);
      setDialog(undefined);
      setPesan("Versi " + v.nomor + " berhasil diaktifkan.");
    } catch (e) {
      const isi = e instanceof Error ? e.message : "Resep gagal disimpan.";
      if (final) setGalatDialog(isi);
      else setGalat(isi);
    }
  }

  const daftar = produksi.flatMap((p) => {
    const versiAktif = p.versi.find((v) => v.status === "Aktif");
    const draf = p.versi.find((v) => v.status === "Draf");
    const tampil = versiAktif ?? draf;
    if (!tampil) return [];
    const namaBahan = (tampil.baris.map((r) => barang.get(r.id)?.nama).filter(Boolean) as string[]);
    const semuaNama = p.versi.filter((v) => v.status !== "Diganti").flatMap((v) => v.baris.map((r) => barang.get(r.id)?.nama ?? ""));
    if (!cariNama([p.nama, ...semuaNama].join(" ")).includes(cariNama(cari))) return [];
    const ringkasan = namaBahan.slice(0, 2).join(", ") + (namaBahan.length > 2 ? ", +" + (namaBahan.length - 2) + " bahan" : "");
    return [{
      id: p.id,
      sel: [p.nama, <span key="bahan" title={namaBahan.join(", ")}>{ringkasan || "—"}</span>,
        versiAktif ? <span key="aktif" className="inline-flex items-center gap-2"><Status nilai="Aktif" /> Versi {versiAktif.nomor}</span> : "—",
        formatNumber(tampil.hasil) + " " + p.satuan,
        draf ? <Status key="draf" nilai="Draf" /> : "—"],
      aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
        { nama: "Lihat", ikon: Eye, jalankan: () => buka(p, tampil) },
        { nama: "Ubah", ikon: Pencil, jalankan: () => masukEdit(p) },
      ]} />,
    }];
  });

  const pemberitahuan = galat || pesan;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      {pemberitahuan && <PesanInduk gagal={!!galat}>{pemberitahuan}</PesanInduk>}
      {aktif && versi ? (
        <DetailResep key={aktif.id + ":" + versi.nomor + ":" + !!edit}
          produk={aktif} versi={versi} barang={barang} edit={!!edit} biaya={biaya} bolehUkur={bolehUkur}
          hppLama={aktif.versi.find((v) => v.status === "Aktif")?.hpp} versiLain={aktif.versi}
          kembali={kembali} bukaVersi={(v) => buka(aktif, v)} ubahResep={ubahResep} ubahBaris={ubahBaris}
          atur={() => {
            setPilihan(versi.baris.map((b) => b.id));
            setCariBarang("");
            bukaDialog("pilih");
          }}
          masukEdit={() => masukEdit(aktif)} simpan={() => simpan(false)} aktifkan={() => {
            setAlasan("");
            bukaDialog("aktif");
          }} />
      ) : (
        <section className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="grid gap-1">
              {tandaPrototipe}
              <h1 className={judulHalaman}>{judul}</h1>
              <p className="text-sm text-muted-foreground">Kelola resep, hasil standar, dan riwayat versi.</p>
            </div>
            {biaya && <Button className={tombolUtamaHP} onClick={() => {
              setNamaBaru("");
              setSatuanBaru("");
              setHasilBaru(NaN);
              bukaDialog("baru");
            }}><Plus /> Acuan Baru</Button>}
          </div>
          <TabelCK judul={judul} kolom={kolom} kolomAngka={["Hasil standar"]} rows={daftar} toolbar={null}
            page={halaman} setPage={setHalaman} aksi
            cari={<Input type="search" aria-label="Cari produk atau bahan" placeholder="Cari produk atau bahan"
              className="min-w-0 md:max-w-sm" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />} />
        </section>
      )}
      <Dialog open={!!dialog} onOpenChange={(buka) => { if (!buka) setDialog(undefined); }}>
        <DialogContent showCloseButton={false} className="max-h-[85dvh] min-w-0 overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialog === "baru" ? "Acuan Baru" : dialog === "pilih" ? "Atur bahan dan sub-resep" : "Aktifkan resep"}</DialogTitle>
            <DialogDescription>{dialog === "baru" ? "Produk baru dibuat sebagai Draf versi 1."
              : dialog === "pilih" ? "Pilih bahan atau produk yang menjadi sub-resep."
              : "Versi Aktif sebelumnya akan menjadi Diganti."}</DialogDescription>
          </DialogHeader>
          {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
          {dialog === "baru" && <>
            <Field><LabelIsian id="p8a-nama">Nama produk</LabelIsian><Input id="p8a-nama" value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} /></Field>
            <Field><LabelIsian id="p8a-satuan">Satuan hasil</LabelIsian><Pilihan id="p8a-satuan" opsi={satuanHasil} value={satuanBaru} ubah={setSatuanBaru} placeholder="Pilih satuan" /></Field>
            <Field><span className="font-medium">Hasil standar per batch</span><Angka label="Hasil standar per batch" nilai={hasilBaru} ubah={setHasilBaru} /></Field>
          </>}
          {dialog === "pilih" && <>
            <Input type="search" aria-label="Cari bahan atau sub-resep" placeholder="Cari bahan atau sub-resep" value={cariBarang} onChange={(e) => setCariBarang(e.target.value)} />
            <fieldset className="max-h-[42dvh] min-w-0 divide-y overflow-y-auto rounded-md border px-3">
              <legend className="sr-only">Bahan dan sub-resep</legend>
              {opsi.filter((b) => cariNama(b.nama).includes(cariNama(cariBarang))).map((b) => (
                <label key={b.id} className="flex min-h-11 items-center gap-2 py-2">
                  <input type="checkbox" className="size-4 accent-primary" checked={pilihan.includes(b.id)} onChange={(e) => setPilihan(
                    e.target.checked ? [...pilihan, b.id] : pilihan.filter((id) => id !== b.id),
                  )} />
                  <span className="min-w-0 flex-1">{b.nama}</span>
                  <span className="text-xs text-muted-foreground">{"jenis" in b ? "Sub-resep" : b.satuan}</span>
                </label>
              ))}
            </fieldset>
          </>}
          {dialog === "aktif" && <Field>
            <LabelIsian id="p8a-alasan">Alasan perubahan</LabelIsian>
            <Textarea id="p8a-alasan" rows={4} value={alasan} onChange={(e) => setAlasan(e.target.value)} />
          </Field>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(undefined)}>Batal</Button>
            {dialog === "baru" && <Button className={tombolUtamaHP} onClick={buat}>Buat Draf</Button>}
            {dialog === "pilih" && <Button className={tombolUtamaHP} onClick={() => {
              if (edit) ubahResep({ baris: pilihan.map((id) => edit.baris.find((b) => b.id === id) ?? { id, takaran: 0 }) });
              setDialog(undefined);
            }}>Terapkan</Button>}
            {dialog === "aktif" && <Button className={tombolUtamaHP} onClick={() => simpan(true)}>Aktifkan versi</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
