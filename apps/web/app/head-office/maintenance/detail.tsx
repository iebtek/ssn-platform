"use client";

import { useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { formatRupiah, parseNonNegativeNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { RiwayatStatus } from "../../central-kitchen/_bersama/status";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { FotoLaporan, StatusLaporan } from "./tampilan";
import { detailMaintenance, jamMaintenance, ubahMaintenance, type Aturan, type Laporan } from "./data";
import { nominalMaintenance, pelaksanaMaintenance, tingkatMaintenance,
  type PelaksanaMaintenance, type TingkatMaintenance } from "../../../../../packages/domain/src/hrd/maintenance";

const opsi = (values: readonly string[]) => values.map((value) => ({ label: value, value }));

export function IsiDetail({ r }: { r: Laporan }) {
  return <Card className={kartuIsian}>
    <header className="space-y-1">
      <StatusLaporan status={r.status} />
      <h1 className="text-2xl font-bold tracking-tight">{r.nomor} · {r.aset}</h1>
      <p className="text-sm text-muted-foreground">{r.outlet ?? r.outlet_id} · {jamMaintenance(r.dibuat)}</p>
    </header>
    <dl className="grid gap-3 md:grid-cols-2">
      <div><dt className="text-sm text-muted-foreground">Lokasi kerusakan</dt><dd>{r.lokasi}</dd></div>
      {r.tingkat && <div><dt className="text-sm text-muted-foreground">Tingkat</dt><dd>{r.tingkat}</dd></div>}
      {r.pelaksana && <div><dt className="text-sm text-muted-foreground">Pelaksana</dt><dd>{r.pelaksana}</dd></div>}
      {r.jatuh_tempo && <div><dt className="text-sm text-muted-foreground">Jatuh tempo SLA</dt><dd>{jamMaintenance(r.jatuh_tempo)}</dd></div>}
      {r.nominal !== null && <div><dt className="text-sm text-muted-foreground">Nominal tunjangan</dt><dd>{formatRupiah(r.nominal)}</dd></div>}
      {r.mulai && <div><dt className="text-sm text-muted-foreground">Mulai</dt><dd>{jamMaintenance(r.mulai)}</dd></div>}
      {r.selesai && <div><dt className="text-sm text-muted-foreground">Selesai</dt><dd>{jamMaintenance(r.selesai)}</dd></div>}
    </dl>
    <div><h2 className="font-semibold">Deskripsi</h2><p className="whitespace-pre-wrap break-words">{r.deskripsi}</p></div>
    {r.catatan_validasi && <div><h2 className="font-semibold">Catatan validasi</h2><p className="break-words">{r.catatan_validasi}</p></div>}
    {r.alasan_koreksi && <div><h2 className="font-semibold">Alasan koreksi</h2><p className="break-words">{r.alasan_koreksi}</p></div>}
    <FotoLaporan judul="Foto laporan" foto={(r.foto ?? []).filter((f) => f.jenis === "laporan")} />
  </Card>;
}

function Validasi({ r, aturan, selesai, kembali }: { r: Laporan; aturan: Aturan; selesai: () => void; kembali: () => void }) {
  const batal = useBatalUbah();
  const [validasi, setValidasi] = useState("Valid");
  const [tingkat, setTingkat] = useState<TingkatMaintenance | "">("");
  const [pelaksana, setPelaksana] = useState<PelaksanaMaintenance | "">("");
  const [tanggal, setTanggal] = useState("");
  const [jam, setJam] = useState("");
  const [manual, setManual] = useState("");
  const [catatan, setCatatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const nominalManual = parseNonNegativeNumber(manual);
  const nominalTidakValid = !!manual.trim() && (nominalManual === undefined || !Number.isInteger(nominalManual) || nominalManual > 2_147_483_647);
  const nominal = tingkat && pelaksana && !nominalTidakValid
    ? nominalMaintenance(tingkat, pelaksana, aturan.tarif, nominalManual ?? null, catatan) : null;
  const valid = validasi !== "Valid" || (nominal !== null && !!tanggal && /^\d\d:\d\d$/.test(jam));

  return <>
    <Card className={kartuIsian}>
      <form id="validasi-maintenance" className="grid gap-4" onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || sibuk) return;
        setSibuk(true); setGalat("");
        try {
          await ubahMaintenance({ id: r.id, revisi: r.revisi, aksi: "validasi", validasi, tingkat, pelaksana,
            jatuh_tempo: validasi === "Valid" ? tanggal + "T" + jam + ":00+07:00" : null,
            nominal_manual: nominalManual ?? null, catatan });
          selesai();
        } catch (error) { setGalat(error instanceof Error ? error.message : "Validasi belum disimpan."); }
        finally { setSibuk(false); }
      }}>
        <h2 className="font-semibold">Validasi laporan</h2>
        <div className="grid gap-2"><label htmlFor="hasil-validasi">Validasi</label>
          <Pilihan id="hasil-validasi" label="Validasi" value={validasi} ubah={setValidasi} opsi={opsi(["Valid", "Tidak valid", "Dobel"])} disabled={sibuk} />
        </div>
        {validasi === "Valid" && <>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2"><label htmlFor="tingkat-maintenance">Tingkat</label>
              <Pilihan id="tingkat-maintenance" label="Tingkat" placeholder="Pilih tingkat" value={tingkat}
                ubah={(v) => setTingkat(v as TingkatMaintenance)} opsi={opsi(tingkatMaintenance)} disabled={sibuk} />
            </div>
            <div className="grid gap-2"><span id="pelaksana-maintenance">Pelaksana</span>
              <ToggleGroup type="single" variant="outline" aria-labelledby="pelaksana-maintenance" value={pelaksana}
                onValueChange={(v) => { if (v) setPelaksana(v as PelaksanaMaintenance); }} disabled={sibuk}>
                {pelaksanaMaintenance.map((v) => <ToggleGroupItem key={v} value={v}
                  className="data-[state=on]:bg-foreground data-[state=on]:text-background">{v}</ToggleGroupItem>)}
              </ToggleGroup>
            </div>
            <div className="grid gap-2"><label htmlFor="tanggal-maintenance">Jatuh tempo SLA</label>
              <PilihTanggal id="tanggal-maintenance" nilai={tanggal} ubah={setTanggal} disabled={sibuk} />
            </div>
            <label className="grid gap-2">Jam jatuh tempo
              <Input type="time" className={latarIsian} value={jam} onChange={(e) => setJam(e.target.value)} required disabled={sibuk} />
            </label>
          </div>
          <p className="text-sm text-muted-foreground">Nominal tunjangan {nominal === null ? "—" : formatRupiah(nominal)}</p>
          <label className="grid gap-2">Nominal manual (Rp)
            <InputAngka value={manual} ubah={setManual} uang desimal={0} className={latarIsian}
              aria-invalid={nominalTidakValid || undefined} aria-describedby={nominalTidakValid ? "galat-nominal-maintenance" : undefined}
              placeholder={tingkat === "Di luar kategori" ? "Wajib" : "Opsional"} disabled={sibuk} />
          </label>
          {nominalTidakValid && <p id="galat-nominal-maintenance" role="alert" className="text-sm text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]">Nominal tidak valid.</p>}
        </>}
        <label className="grid gap-2">Catatan validasi
          <Textarea className={latarIsian} value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={1000}
            required={validasi === "Valid" && !!manual.trim()} disabled={sibuk} />
        </label>
      </form>
    </Card>
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <BilahAksi label="Aksi validasi" sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk,
      jalankan: () => batal.batal(validasi !== "Valid" || !!(tingkat || pelaksana || tanggal || jam || manual || catatan), kembali) }]} utama={<TombolAksi aksi="simpan" utama type="submit" form="validasi-maintenance"
      disabled={sibuk || !valid}>Simpan</TombolAksi>} />
    {batal.dialog}
  </>;
}

export function DetailMaintenance({ id, aturan, kembali, selesai, pilih }: {
  id: string; aturan: Aturan | null; kembali: () => void; selesai: () => void;
  pilih: (keputusan: "Sesuai" | "Belum sesuai" | "Koreksi", r: Laporan) => void;
}) {
  const [ambil] = useState(() => () => detailMaintenance(id));
  const detail = useMuatDaftar(ambil);
  const r = detail.data;
  return <div className="flex min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul="Maintenance" href="/head-office/maintenance/" kembali={kembali} />
    {detail.galat && <GalatMuat galat={detail.galat} coba={detail.muat} />}
    {r && <>
      <IsiDetail r={r} />
      {r.validasi === null && aturan ? <Validasi r={r} aturan={aturan} selesai={selesai} kembali={kembali} /> : <>
        <Card className={kartuIsian}>
          <FotoLaporan judul="Foto pengerjaan" foto={(r.foto ?? []).filter((f) => f.jenis === "pengerjaan")} />
          {r.catatan_pengerjaan && <div><h2 className="font-semibold">Catatan pengerjaan</h2><p className="break-words">{r.catatan_pengerjaan}</p></div>}
        </Card>
        {!!r.riwayat?.length && <Card className={kartuIsian}><RiwayatStatus baris={r.riwayat} /></Card>}
        <BilahAksi label="Aksi maintenance"
          sekunder={r.status === "Perlu verifikasi"
            ? [{ aksi: "batal", label: "Belum sesuai", jalankan: () => pilih("Belum sesuai", r) }]
            : [{ aksi: "ubah", label: "Koreksi", jalankan: () => pilih("Koreksi", r) }]}
          utama={r.status === "Perlu verifikasi" ? <TombolAksi aksi="setujui" utama onClick={() => pilih("Sesuai", r)}>Sesuai</TombolAksi> : undefined} />
      </>}
    </>}
  </div>;
}
