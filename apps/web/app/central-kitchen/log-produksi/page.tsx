"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { useAkses } from "../../masuk/sesi";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { tombolUtamaHP } from "../_bersama/tabel";
import { Isian, jumlahSatuan, LencanaPrototipe, Pesan } from "../rencana-produksi/tampilan";
import { cariProduk, kebutuhan } from "./contoh";
import { desimal, hariIni, idBaru, isianBaru, logOlah, riwayatPacking, simpanSesi, stokSebelum, tanggalID, useSesiProduksi, type IsianLog, type Log, type Rencana } from "./sesi";
import { FormLog } from "./form-log";

type Edit = { isian: IsianLog; log?: Log; rencana?: Rencana; asal?: Log; urgent?: boolean };
type HasilSimpan = {
  pesan: string; bahan: ReturnType<typeof kebutuhan>;
  kurang: { id: string; nama: string; satuan: string; tersedia: number; diminta: number }[];
  qc?: string;
};

export default function LogProduksi() {
  const sesi = useSesiProduksi();
  const akses = useAkses();
  const pencatat = akses.status === "aktif" ? akses.nama : "Pengguna";
  const [tanggal, setTanggal] = useState("");
  const [segmen, setSegmen] = useState("Hari Ini");
  const [edit, setEdit] = useState<Edit>();
  const [hasil, setHasil] = useState<HasilSimpan>();
  const hari = tanggal || hariIni();
  const aktif = sesi.rencana.filter((r) => r.status === "Aktif");
  const hariIniRows = aktif.filter((r) => r.tanggal === hari);
  const lanjutan = sesi.logs.filter((log) => {
    if (log.asal || log.status !== "Tersimpan" || log.isian.tanggal >= hari ||
      !aktif.some((r) => r.id === log.rencanaId)) return false;
    const terakhir = riwayatPacking(sesi.logs, log).filter((l) => l.isian.tanggal <= hari).at(-1);
    return (terakhir ?? log).isian.tahap !== "Selesai";
  });
  const packingHari = sesi.logs.filter((l) => l.status === "Tersimpan" && l.isian.tanggal === hari &&
    (desimal(l.isian.packing) ?? 0) > 0 && aktif.some((r) => r.id === l.rencanaId));
  const packingAsal = edit?.asal ? riwayatPacking(sesi.logs, edit.asal, edit.log?.id) : [];

  function bukaOlah(r: Rencana) {
    const log = logOlah(sesi, r.id);
    setHasil(undefined);
    setEdit({ isian: log ? {
      ...log.isian,
      pic: r.pic, prioritas: r.prioritas,
    } : isianBaru(r), rencana: r, log });
  }

  function bukaPacking(asal: Log, sudah?: Log) {
    const log = sudah ?? sesi.logs.find((l) => l.asal === asal.id && l.isian.tanggal === hari && l.status === "Draf");
    setHasil(undefined);
    setEdit({
      log, asal, rencana: aktif.find((r) => r.id === asal.rencanaId),
      isian: log?.isian ?? { ...isianBaru({ ...asal.isian, batch: desimal(asal.isian.batch) ?? 1, tanggal: hari }),
        tahap: "Packing" },
    });
  }

  function simpan(isian: IsianLog, status: Log["status"]) {
    if (!edit) return;
    const lama = edit.log;
    const rencana = edit.rencana;
    const batch = desimal(isian.batch)!;
    if (!rencana && sesi.rencana.some((r) => r.status !== "Void" && r.produk === isian.produk && r.tanggal === isian.tanggal))
      return "Produk sudah ada pada rencana tanggal itu. Buka kartunya dari Log Produksi.";
    const rp: Rencana = rencana ?? {
      id: idBaru("RP", isian.tanggal), produk: isian.produk, tanggal: isian.tanggal, batch,
      pic: isian.pic, prioritas: isian.prioritas, status: "Aktif",
    };
    const log: Log = { id: lama?.id ?? idBaru("LP", isian.tanggal), asal: edit.asal?.id,
      rencanaId: rp.id, status, isian, pembuat: lama?.pembuat ?? pencatat,
      pengubah: lama ? pencatat : undefined };
    const bahan = status === "Tersimpan" && !edit.asal ? kebutuhan([{ produk: isian.produk, batch }]) : [];
    const saldo = stokSebelum(sesi.logs, lama?.id);
    const kurang = bahan.flatMap((b) => saldo[b.id] < b.mentah
      ? [{ id: b.id, nama: b.nama, satuan: b.satuan, tersedia: saldo[b.id], diminta: b.mentah }] : []);
    const gagal = isian.qcPacking === "Tidak Lolos" ? desimal(isian.gagal)
      : (edit.asal?.isian.qcOlah ?? isian.qcOlah) === "Tidak Lolos" && !isian.qcPacking ? desimal(isian.packing) : undefined;
    simpanSesi((awal) => ({
      rencana: rencana ? awal.rencana : [...awal.rencana, rp],
      logs: [...awal.logs.filter((l) => l.id !== log.id), log],
    }));
    setTanggal(isian.tanggal);
    setEdit(undefined);
    setHasil({
      pesan: log.id + (status === "Draf" ? " tersimpan sebagai draf." : lama?.status === "Tersimpan" ? " berhasil diperbarui." : " tersimpan."),
      bahan, kurang,
      qc: status === "Tersimpan" && gagal ? jumlahSatuan(gagal, cariProduk(isian.produk)?.satuan) : undefined,
    });
  }

  if (edit) return <FormLog edit={edit} riwayat={packingAsal} logs={sesi.logs}
    kembali={() => setEdit(undefined)} simpan={simpan} />;

  const segmenTampil = [
    { nama: "Hari Ini", jumlah: hariIniRows.length },
    { nama: "Lanjutan", jumlah: lanjutan.length },
    { nama: "Rekap Packing", jumlah: packingHari.length },
  ];
  const dipilih = segmenTampil.find((s) => s.nama === segmen) ?? segmenTampil[0];

  return <section className="grid min-w-0 gap-4">
    <LencanaPrototipe />
    <KepalaDetail judul="Log Produksi" />
    {hasil && <>
      <Pesan>{hasil.pesan}</Pesan>
      {hasil.bahan.length > 0 && <Card className={kartuIsian}>
        <h2 className="font-semibold">Bahan Berkurang</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {hasil.bahan.map((b) => <li key={b.id} className="flex min-w-0 flex-wrap justify-between gap-x-3 border-b pb-2 text-sm">
            <span>{b.nama}</span><strong className="tabular-nums">{jumlahSatuan(b.mentah, b.satuan)}</strong>
          </li>)}
        </ul>
      </Card>}
      {hasil.kurang.length > 0 && <Pesan jenis="peringatan">
        <p className="font-semibold">Stok tidak cukup</p>
        <ul className="mt-1 grid gap-1">{hasil.kurang.map((b) => <li key={b.id}>
          {b.nama}: tersedia {jumlahSatuan(b.tersedia, b.satuan)}, diminta {jumlahSatuan(b.diminta, b.satuan)}.
          Saldo menjadi {jumlahSatuan(b.tersedia - b.diminta, b.satuan)}.
        </li>)}</ul>
      </Pesan>}
      {hasil.qc && <Pesan jenis="peringatan">Pratinjau Stok Terbuang Gagal QC: {hasil.qc}.</Pesan>}
    </>}
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="w-full max-w-64"><Isian id="tanggal-log" label="Tanggal Produksi">
        <PilihTanggal id="tanggal-log" nilai={hari} ubah={(nilai) => { setTanggal(nilai); setHasil(undefined); }} />
      </Isian></div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" asChild><Link href="/central-kitchen/daftar-log/">Daftar Log</Link></Button>
        <Button className={tombolUtamaHP} onClick={() => {
          setHasil(undefined);
          setEdit({ isian: isianBaru({ tanggal: hari, produk: "", batch: 1, pic: "Inventory", prioritas: "Urgent" }), urgent: true });
        }}><Plus aria-hidden="true" /> Produk di Luar Rencana</Button>
      </div>
    </div>
    <div role="group" aria-label="Bagian Log Produksi" className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1">
      {segmenTampil.map(({ nama, jumlah }) => <Button key={nama} size="sm"
        variant={nama === dipilih.nama ? "secondary" : "ghost"}
        aria-pressed={nama === dipilih.nama} onClick={() => setSegmen(nama)}>{nama} ({jumlah})</Button>)}
    </div>
    <section className="grid min-w-0 gap-3">
      <h2 className="text-base font-semibold">{dipilih.nama === "Lanjutan" ? "Lanjutan dari Hari Produksi Sebelumnya"
        : dipilih.nama === "Hari Ini" ? "Produksi Hari Ini" : "Rekap Packing"}</h2>
      {!dipilih.jumlah && <Card className={kartuIsian}>
        <p className="text-sm text-muted-foreground">Belum ada data pada bagian ini.</p>
      </Card>}
      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        {dipilih.nama === "Hari Ini" && hariIniRows.map((r) => {
          const log = logOlah(sesi, r.id);
          const p = cariProduk(r.produk);
          return <KartuLog key={r.id} nama={p?.nama ?? ""} status={log?.status ?? "Belum Diisi"}
            info={formatNumber(r.batch) + " batch · Resep v" + p?.versi + " · " + r.pic + " · " + r.prioritas}
            nomor={log?.id} aksi={log?.status === "Draf" ? "Lanjutkan" : log ? "Ubah Log" : "Catat Hasil"}
            buka={() => bukaOlah(r)} />;
        })}
        {dipilih.nama === "Lanjutan" && lanjutan.map((l) => {
          const p = cariProduk(l.isian.produk);
          const packing = riwayatPacking(sesi.logs, l).filter((p) => p.isian.tanggal <= hari);
          const draf = sesi.logs.find((x) => x.asal === l.id && x.isian.tanggal === hari && x.status === "Draf");
          const total = packing.reduce((n, x) => n + (desimal(x.isian.packing) ?? 0), 0);
          return <KartuLog key={l.id} nama={p?.nama ?? ""} status={draf?.status ?? "Packing"}
            info={"Olah " + tanggalID(l.isian.tanggal) + " · Hasil " + jumlahSatuan(desimal(l.isian.hasil) ?? 0, p?.satuan) +
              " · Packing " + jumlahSatuan(total, p?.satuan)}
            nomor={draf?.id ?? l.id} aksi={draf ? "Lanjutkan Draf Packing" : "Lanjutkan Packing"}
            buka={() => bukaPacking(l, draf)} />;
        })}
        {dipilih.nama === "Rekap Packing" && packingHari.map((l) => {
          const p = cariProduk(l.isian.produk);
          const asal = sesi.logs.find((doc) => doc.id === l.asal);
          const r = aktif.find((doc) => doc.id === l.rencanaId);
          return <KartuLog key={l.id} nama={p?.nama ?? ""} status={l.isian.tahap}
            info={jumlahSatuan(desimal(l.isian.packing) ?? 0, p?.satuan) + " · QC " + (l.isian.qcPacking || "Belum diisi")}
            nomor={l.id} aksi="Ubah Log" buka={() => {
              if (asal) bukaPacking(asal, l);
              else if (r) bukaOlah(r);
            }} />;
        })}
      </div>
    </section>
  </section>;
}

function KartuLog({ nama, info, nomor, status, aksi, buka }: {
  nama: string; info: string; nomor?: string; status: string; aksi: string; buka: () => void;
}) {
  return <Card className={kartuIsian}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{nama}</h3>
      <Status nilai={status} />
    </div>
    <div className="grid gap-1 text-sm text-muted-foreground">
      <p>{info}</p>
      {nomor && <p>{nomor}</p>}
    </div>
    <Button className={"w-fit " + tombolUtamaHP} variant="outline" onClick={buka}>{aksi}</Button>
  </Card>;
}
