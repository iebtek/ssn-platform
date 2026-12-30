"use client";

import { useRef, useState, type ReactNode } from "react";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { formatRupiah, nominalMaintenance, parseNonNegativeNumber, pelaksanaMaintenance, tingkatMaintenance,
  type PelaksanaMaintenance, type TingkatMaintenance } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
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
import { detailMaintenance, jamMaintenance, tanggalMaintenance, ubahMaintenance, type Aturan, type Laporan } from "./data";

const opsi = (values: readonly string[]) => values.map((value) => ({ label: value, value }));

export function KepalaMaintenance({ r, judul }: { r: Laporan; judul: string }) {
  return <header className="space-y-1">
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
      <StatusLaporan status={r.status} />
    </div>
    {judul === "Tugas maintenance"
      ? <><p className="text-sm text-muted-foreground">{r.nomor}</p><p>{r.aset} · {r.outlet ?? r.outlet_id}</p></>
      : <p className="text-sm text-muted-foreground">{r.outlet ?? r.outlet_id} · {jamMaintenance(r.dibuat)} WIB</p>}
  </header>;
}

export function IsiDetail({ r }: { r: Laporan }) {
  return <Card className={kartuIsian}>
    <h2 className="font-semibold">Informasi laporan</h2>
    <dl className="grid gap-3 md:grid-cols-2">
      <div><dt className="text-sm text-muted-foreground">Dilaporkan</dt><dd>{jamMaintenance(r.dibuat)}</dd></div>
      <div><dt className="text-sm text-muted-foreground">Lokasi kerusakan</dt><dd>{r.lokasi}</dd></div>
      {r.tingkat && <div><dt className="text-sm text-muted-foreground">Tingkat</dt><dd>{r.tingkat}</dd></div>}
      {r.pelaksana && <div><dt className="text-sm text-muted-foreground">Pelaksana</dt><dd>{r.pelaksana}</dd></div>}
      {r.jatuh_tempo && <div><dt className="text-sm text-muted-foreground">Jatuh tempo SLA</dt><dd>{tanggalMaintenance(r.jatuh_tempo)}</dd></div>}
      {r.nominal !== null && <div><dt className="text-sm text-muted-foreground">Nominal tunjangan</dt><dd>{formatRupiah(r.nominal)}</dd></div>}
    </dl>
    <div><h2 className="font-semibold">Deskripsi</h2><p className="whitespace-pre-wrap break-words">{r.deskripsi}</p></div>
    {r.catatan_validasi && <div><h2 className="font-semibold">Catatan validasi</h2><p className="break-words">{r.catatan_validasi}</p></div>}
    {r.alasan_koreksi && <div><h2 className="font-semibold">Alasan koreksi</h2><p className="break-words">{r.alasan_koreksi}</p></div>}
    <FotoLaporan judul="Foto laporan" foto={(r.foto ?? []).filter((f) => f.jenis === "laporan")} />
  </Card>;
}

export function WaktuPengerjaan({ r }: { r: Laporan }) {
  if (!r.mulai && !r.selesai) return null;
  return <dl className="grid gap-3 sm:grid-cols-2">
    {r.mulai && <div><dt className="text-sm text-muted-foreground">Mulai</dt><dd>{jamMaintenance(r.mulai)}</dd></div>}
    {r.selesai && <div><dt className="text-sm text-muted-foreground">Selesai</dt><dd>{jamMaintenance(r.selesai)}</dd></div>}
  </dl>;
}

function Validasi({ r, aturan, selesai, kembali, riwayat }: {
  r: Laporan; aturan: Aturan; selesai: () => void; kembali: () => void; riwayat: ReactNode;
}) {
  const batal = useBatalUbah();
  const [validasi, setValidasi] = useState("Valid");
  const [tingkat, setTingkat] = useState<TingkatMaintenance | "">("");
  const [pelaksana, setPelaksana] = useState<PelaksanaMaintenance | "">("");
  const [tanggal, setTanggal] = useState("");
  const [manual, setManual] = useState("");
  const [catatan, setCatatan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const proses = useRef(false);
  const [galat, setGalat] = useState("");
  const nominalManual = parseNonNegativeNumber(manual);
  const nominalTidakValid = !!manual.trim() && (nominalManual === undefined || !Number.isInteger(nominalManual) || nominalManual > 2_147_483_647);
  const nominal = tingkat && pelaksana && !nominalTidakValid
    ? nominalMaintenance(tingkat, pelaksana, aturan.tarif, nominalManual ?? null, catatan) : null;
  const valid = validasi !== "Valid" || (nominal !== null && !!tanggal);

  return <>
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
      <IsiDetail r={r} />
      <Card className={kartuIsian}>
        <form id="validasi-maintenance" className="grid gap-4" onSubmit={async (e) => {
          e.preventDefault();
          if (!valid || proses.current) return;
          proses.current = true;
          setSibuk(true); setGalat("");
          try {
            await ubahMaintenance({ id: r.id, revisi: r.revisi, aksi: "validasi", validasi, tingkat, pelaksana,
              tanggal_jatuh_tempo: validasi === "Valid" ? tanggal : null,
              nominal_manual: nominalManual ?? null, catatan });
            selesai();
          } catch (error) { setGalat(error instanceof Error ? error.message : "Validasi belum disimpan."); }
          finally { proses.current = false; setSibuk(false); }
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
                  {pelaksanaMaintenance.map((v) => <ToggleGroupItem key={v} value={v}>{v}</ToggleGroupItem>)}
                </ToggleGroup>
              </div>
              <div className="grid gap-2"><label htmlFor="tanggal-maintenance">Jatuh tempo SLA</label>
                <PilihTanggal id="tanggal-maintenance" nilai={tanggal} ubah={setTanggal} disabled={sibuk} />
              </div>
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
            <Textarea className={latarIsian} value={catatan} placeholder="Contoh: Jelaskan hasil pemeriksaan…" onChange={(e) => setCatatan(e.target.value)} maxLength={1000}
              required={validasi === "Valid" && !!manual.trim()} disabled={sibuk} />
          </label>
        </form>
      </Card>
    </div>
    {riwayat}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <BilahAksi label="Aksi validasi" sekunder={[{ aksi: "batal", label: "Batal", disabled: sibuk,
      jalankan: () => batal.batal(validasi !== "Valid" || !!(tingkat || pelaksana || tanggal || manual || catatan), kembali) }]} utama={<TombolAksi aksi="simpan" utama type="submit" form="validasi-maintenance"
      disabled={sibuk || !valid}>Validasi</TombolAksi>} />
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
  const riwayat = r?.riwayat?.length ? <Card className={kartuIsian}><RiwayatStatus baris={r.riwayat} /></Card> : null;
  return <div className={formHalaman + " min-w-0"}>
    <KembaliInduk judul="Maintenance" href="/head-office/maintenance/" kembali={kembali} />
    {detail.galat && <GalatMuat galat={detail.galat} coba={detail.muat} />}
    {r && <>
      <KepalaMaintenance r={r} judul={r.nomor + " · " + r.aset} />
      {r.validasi === null && aturan ? <Validasi r={r} aturan={aturan} selesai={selesai} kembali={kembali} riwayat={riwayat} /> : <>
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
          <IsiDetail r={r} />
          <Card className={kartuIsian}>
            <h2 className="font-semibold">Hasil pengerjaan</h2>
            <WaktuPengerjaan r={r} />
            <div><StatusLaporan status={r.status} /></div>
            {r.status !== "Perlu verifikasi" && r.diverifikasi &&
              <p className="text-sm text-muted-foreground">Diperiksa {jamMaintenance(r.diverifikasi)}</p>}
            {r.status !== "Perlu verifikasi" && r.alasan_verifikasi && <p className="break-words">{r.alasan_verifikasi}</p>}
            <FotoLaporan judul="Foto pengerjaan" foto={(r.foto ?? []).filter((f) => f.jenis === "pengerjaan")} />
            {r.catatan_pengerjaan && <div><h2 className="font-semibold">Catatan pengerjaan</h2><p className="break-words">{r.catatan_pengerjaan}</p></div>}
          </Card>
        </div>
        {riwayat}
        <BilahAksi label="Aksi maintenance"
          sekunder={r.status === "Perlu verifikasi"
            ? [{ aksi: "batal", label: "Belum sesuai", jalankan: () => pilih("Belum sesuai", r) }]
            : [{ aksi: "ubah", label: "Koreksi", jalankan: () => pilih("Koreksi", r) }]}
          utama={r.status === "Perlu verifikasi" ? <TombolAksi aksi="setujui" utama onClick={() => pilih("Sesuai", r)}>Sesuai</TombolAksi> : undefined} />
      </>}
    </>}
  </div>;
}
