"use client";

import { Suspense, useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { useAkses } from "../../masuk/sesi";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PemilihKalender, type Periode } from "../../central-kitchen/_bersama/rentang-tanggal";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { bulan, hariIni, setelah, tanggal } from "../../central-kitchen/_bersama/tanggal-ck";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { bacaFotoAbsen, batasFoto, idFotoAbsen, labelHari, labelJamWIB, labelMenit, labelOutlet, labelPenandaFoto,
  labelStatusFoto, penandaFoto, putusFotoAbsen, type BuktiAbsen, type FotoAbsen } from "./data";
import { DialogFotoAbsen, FotoPrivat, labelJenisFoto } from "./dialog-foto";
import { DialogTolakAbsen } from "./dialog-alasan";

const judul = "Periksa foto";

function tanggalTautanValid(nilai: string | null): nilai is string {
  if (!nilai || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const waktu = tanggal(nilai);
  return Number.isFinite(+waktu) && waktu.toISOString().slice(0, 10) === nilai;
}

function FotoKecil({ row, jenis, buka }: { row: FotoAbsen; jenis: BuktiAbsen["jenis"]; buka: () => void }) {
  const bukti = row.bukti.find((b) => b.jenis === jenis);
  if (!bukti) return labelJamWIB(row[jenis]);
  return <Button type="button" size="sm" variant="ghost" aria-label={"Perbesar foto " + labelJenisFoto[jenis] + " " + row.nama}
    onClick={buka} className="h-9 gap-2 px-1"><FotoPrivat bukti={bukti} />{labelJamWIB(row[jenis])}</Button>;
}

function DaftarFoto() {
  const akses = useAkses();
  const bolehPutus = akses.status === "aktif" && (akses.peran === "hrd" || akses.peran === "owner");
  const query = useSearchParams();
  const hari = hariIni();
  const awalBulan = bulan(hari, 0);
  const sejak = query.get("sejak");
  const sampai = query.get("sampai");
  const [periode, setPeriode] = useState<Periode>(() => {
    if (tanggalTautanValid(sejak) && tanggalTautanValid(sampai)
      && sejak <= sampai && sampai <= hari && sejak >= setelah(sampai, -30)) return [sejak, sampai];
    const batasAwal = setelah(hari, -30);
    if (sampai === null && tanggalTautanValid(sejak) && sejak <= hari) {
      return [sejak < batasAwal ? batasAwal : sejak, hari];
    }
    return [awalBulan, hari];
  });
  const [awal, akhir] = periode;
  const ambil = useCallback(() => bacaFotoAbsen(awal, akhir), [awal,akhir]);
  const hasil = useMuatDaftar(ambil);
  const [status, setStatus] = useState<string[]>([labelStatusFoto.belum]);
  const [outlet, setOutlet] = useState<string[]>([]);
  const [penanda, setPenanda] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [centang, setCentang] = useState<string[]>([]);
  const [lihat, setLihat] = useState<{ row: FotoAbsen; jenis: BuktiAbsen["jenis"] }>();
  const [tolak, setTolak] = useState<FotoAbsen[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const sedangSimpan = useRef(false);
  const [umpanBalik, setUmpanBalik] = useState<{ teks: string; gagal: boolean }>();
  const semua = hasil.data ?? [];
  const namaTempat = (row: FotoAbsen) => labelOutlet(row.outlet_id,row.outlet);
  const baris = semua.filter((r) => r.nama.toLocaleLowerCase("id").includes(cari.trim().toLocaleLowerCase("id"))
    && (!status.length || status.includes(labelStatusFoto[r.status])) && (!outlet.length || outlet.includes(namaTempat(r)))
    && (!penanda.length || penandaFoto(r).some((label) => penanda.includes(label))));
  const masih = baris.filter((r) => r.status === "belum" && !r.terkunci);
  function bersihkan() { setPage(1); setCentang([]); }
  async function simpan(rows: readonly FotoAbsen[], putusan: "ok" | "tolak", alasan?: string) {
    if (sedangSimpan.current || !bolehPutus || !rows.length) return;
    sedangSimpan.current = true;
    setSibuk(true);
    setUmpanBalik(undefined);
    try {
      const jumlah = await putusFotoAbsen(rows,putusan,alasan);
      setLihat(undefined);
      setTolak([]);
      setCentang([]);
      setUmpanBalik({ teks: formatNumber(jumlah) + " pemeriksaan foto tersimpan.", gagal: false });
    } finally {
      hasil.segarkan();
      sedangSimpan.current = false;
      setSibuk(false);
    }
  }
  async function ok(rows: FotoAbsen[]) {
    try { await simpan(rows,"ok"); }
    catch (e) { setUmpanBalik({ teks: e instanceof Error ? e.message : "Putusan foto belum bisa disimpan.", gagal: true }); }
  }
  const buka = (row: FotoAbsen, jenis: BuktiAbsen["jenis"]) => setLihat({ row,jenis });
  const mintaTolak = (rows: FotoAbsen[]) => { setUmpanBalik(undefined); setTolak(rows); };
  const galatMuat = hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>{judul}</h1>
    {baris.length > 0 && galatMuat}
    {umpanBalik && <PesanInduk gagal={umpanBalik.gagal}>{umpanBalik.teks}</PesanInduk>}
    <TabelCK judul={judul} kolom={["Nama","Tanggal","Masuk","Pulang","Total jam","Penanda","Catatan","Status"]}
      kolomAngka={["Total jam"]} page={page} setPage={setPage} aksi={bolehPutus}
      kosong={{ judul: "Belum ada foto absen", catatan: "Foto absen pada periode ini akan muncul di sini.",
        reset: !!(cari.trim() || (semua.length && status.length) || outlet.length || penanda.length
          || awal !== awalBulan || akhir !== hari) && (() => {
          setCari(""); setStatus([]); setOutlet([]); setPenanda([]); setPeriode([awalBulan, hari]); bersihkan();
        }) }}
      pesan={galatMuat}
      memuat={!hasil.data && hasil.menyegarkan} menyegarkan={hasil.menyegarkan && !!hasil.data}
      cari={<Input aria-label="Cari nama" placeholder="Cari nama" value={cari} onChange={(e) => { setCari(e.target.value); bersihkan(); }} />}
      toolbar={<>
        <PemilihKalender nilai={periode} pilihTahun ubah={(a,z) => {
          const sampai = z > hari ? hari : z;
          const mulai = a > sampai ? sampai : a;
          setPeriode([mulai,sampai]); bersihkan();
        }} />
        <ProductFilter label="Outlet" values={[...new Set(semua.map(namaTempat))].sort()} selected={outlet}
          onChange={(v) => { setOutlet(v); bersihkan(); }} />
        <ProductFilter label="Status" tampilkanStatusTunggal values={Object.values(labelStatusFoto)} selected={status}
          onChange={(v) => { setStatus(v); bersihkan(); }} />
        <ProductFilter label="Penanda" values={Object.values(labelPenandaFoto)} selected={penanda}
          onChange={(v) => { setPenanda(v); bersihkan(); }} />
      </>}
      pilihan={bolehPutus ? { ids: centang, onChange: setCentang, syarat: "bisa diperiksa", aksi: (ids) => {
        const rows = masih.filter((r) => ids.includes(idFotoAbsen(r)));
        const terlaluBanyak = rows.reduce((n,r) => n + r.bukti.length, 0) > batasFoto;
        return <>
          {terlaluBanyak && <span role="status" className="text-sm text-warning-foreground">Maksimal 60 foto sekali simpan.</span>}
          <TombolAksi aksi="batal" disabled={sibuk || hasil.menyegarkan || terlaluBanyak || !rows.length} onClick={() => mintaTolak(rows)}>Tolak terpilih</TombolAksi>
          <TombolAksi aksi="setujui" utama disabled={sibuk || hasil.menyegarkan || terlaluBanyak || !rows.length} onClick={() => void ok(rows)}>OK terpilih</TombolAksi>
        </>;
      } } : undefined}
      rows={baris.map((r) => {
        const lama = r.masuk && r.pulang ? Math.floor((+new Date(r.pulang) - +new Date(r.masuk))/60_000) : null;
        const jenis = r.bukti[0]?.jenis ?? "masuk";
        return { id: idFotoAbsen(r), pilihan: { label: r.nama + " " + labelHari(r.tanggal),
          alasan: r.terkunci ? "Pemeriksaan terkunci" : r.status !== "belum" ? "Sudah diperiksa" : undefined },
          sel: [
            <div key="nama" className="min-w-0"><TeksSel bukaSaatDiketuk className="max-w-24 sm:max-w-52">{formatNamaOrang(r.nama)}</TeksSel>
              <TeksSel className="block max-w-24 text-xs text-muted-foreground sm:max-w-52">{namaTempat(r)}</TeksSel></div>,
            labelHari(r.tanggal),
            <FotoKecil key="masuk" row={r} jenis="masuk" buka={() => buka(r,"masuk")} />,
            <FotoKecil key="pulang" row={r} jenis="pulang" buka={() => buka(r,"pulang")} />,
            lama === null || lama < 0 ? "—" : labelMenit(lama),
            <TeksSel key="penanda" bukaSaatDiketuk className="max-w-44">{penandaFoto(r).join(" · ") || "—"}</TeksSel>,
            <TeksSel key="alasan" bukaSaatDiketuk className="max-w-48">{r.alasan || "—"}</TeksSel>,
            <Status key="status" nilai={labelStatusFoto[r.status]} />,
          ],
          aksi: bolehPutus && !r.terkunci && <AksiBaris nama={r.nama} jumlahMaks={2} disabled={sibuk || hasil.menyegarkan}
            tindakan={r.status === "belum" ? [
              { nama:"Tolak", ikon:ikonAksi.batal, jalankan:() => mintaTolak([r]) },
              { nama:"OK", ikon:ikonAksi.setujui, jalankan:() => void ok([r]) },
            ] : [{ nama:"Ubah keputusan", ikon:ikonAksi.ubah, jalankan:() => buka(r,jenis) }]} />,
        };
      })} />
    {lihat && !tolak.length && <DialogFotoAbsen row={lihat.row} jenisAwal={lihat.jenis} bolehPutus={bolehPutus}
      tutup={() => setLihat(undefined)} simpan={(r) => simpan([r],"ok")} mintaTolak={(r) => mintaTolak([r])} />}
    {tolak.length > 0 && <DialogTolakAbsen status={tolak[0].status}
      judul={tolak.length === 1 ? "Tolak absen " + formatNamaOrang(tolak[0].nama) + "?" : "Tolak " + formatNumber(tolak.length) + " absen terpilih?"}
      deskripsi="Foto ditandai ditolak. Crew yang terkait bisa melihat alasan melalui lonceng dan membuka Riwayat absen."
      panjangAwal={tolak.length === 1 ? tolak[0].alasan ?? "" : ""} tutup={() => setTolak([])}
      simpan={(alasan) => simpan(tolak,"tolak",alasan)} />}
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["hrd","owner","manager"]}><Suspense><DaftarFoto /></Suspense></AksesKomunikasi>;
}
