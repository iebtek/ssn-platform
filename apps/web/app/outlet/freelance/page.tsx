"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatNamaOrang } from "@ssn/domain";
import { LogIn, LogOut } from "lucide-react";
import { db } from "@ssn/db";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { formHalaman, judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import { bolehWakilAbsen } from "../../gaya/workspaces";
import { bacaHariAbsen, jamTampil, labelAbsen } from "../../_hrd/absensi/data";
import { bacaFreelance, type HasilFreelance, type SubjekFreelance } from "./data";
import { FormulirFreelance, LangkahFreelance } from "./formulir";
import { useAntreanFreelance } from "./antrean";
import { FreelanceTercatat, ShiftFreelance } from "./shift";
import { LabelShiftFreelance, statusFreelance } from "./status";

const filterStatus = ["Belum dicatat", ...Object.values(statusFreelance).map(([label]) => label), "Tertunda"];

function DaftarFreelance({ bolehDaftar }: { bolehDaftar: boolean }) {
  const router = useRouter();
  const muat = useMuatDaftar(bacaFreelance);
  const hari = useMuatDaftar(bacaHariAbsen);
  const [akun, setAkun] = useState("");
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [formulir, setFormulir] = useState(false);
  const [subjek, setSubjek] = useState<SubjekFreelance>();
  const [baru, setBaru] = useState(false);
  const [hasil, setHasil] = useState<HasilFreelance>();
  const antre = useAntreanFreelance(akun, (nilai) => {
    if (!formulir && !subjek) setHasil(nilai);
    muat.segarkan();
  });
  useEffect(() => {
    let aktif = true;
    void db().auth.getSession().then(({ data }) => {
      if (aktif && data.session) setAkun(data.session.user.id);
    });
    return () => { aktif = false; };
  }, []);

  const kata = cari.trim().toLowerCase();
  const rows = (muat.data ?? []).flatMap((orang) => {
    const lokal = antre.antrean.filter((item) => item.subjek.id === orang.id && !item.ditolak).at(-1);
    const label = lokal ? "Tertunda" : orang.status ? statusFreelance[orang.status][0] : "Belum dicatat";
    if (!orang.nama.toLowerCase().includes(kata) || (status.length > 0 && !status.includes(label))) return [];
    const jenis = lokal ? (lokal.subjek.jenis === "masuk" ? "pulang" : null) : orang.aksi;
    const shift = lokal?.shift_id ?? orang.shift_id;
    const tindakan = jenis && (jenis === "masuk" || shift) ? [{
      nama: labelAbsen(jenis), ikon: jenis === "masuk" ? LogIn : LogOut,
      disabled: antre.sibuk || !akun,
      jalankan: () => {
        setBaru(false);
        setSubjek({ id: orang.id, nama: orang.nama, jenis, shift_id: jenis === "pulang" ? shift ?? undefined : undefined });
      },
    }] : [];
    return [{
      id: orang.id,
      sel: [
        <TeksSel key="nama" bukaSaatDiketuk className="font-medium max-sm:max-w-24">{formatNamaOrang(orang.nama)}</TeksSel>,
        lokal ? <Status key="status" nilai="Tertunda" varian="Menunggu" /> : <LabelShiftFreelance key="status" status={orang.status} />,
        orang.outlet_daftar_id + "-" + orang.outlet_daftar,
        orang.masuk ? jamTampil(orang.masuk) : "—",
        orang.pulang ? jamTampil(orang.pulang) : "—",
        formatTanggal(orang.tanggal_daftar),
      ],
      aksi: <AksiBaris nama={orang.nama} tindakan={tindakan} jumlahMaks={1} />,
    }];
  });

  if (formulir) return <FormulirFreelance kembali={() => {
    setFormulir(false);
    muat.segarkan();
  }} selesai={(orang) => {
    setFormulir(false);
    setBaru(true);
    setSubjek({ ...orang, jenis: "masuk" });
    muat.segarkan();
  }} />;

  if (subjek) {
    if (!hari.data || !akun) return <section className={formHalaman}>
      <KembaliInduk judul="Freelance" href="/outlet/freelance/" kembali={() => setSubjek(undefined)} />
      <h1 className={judulHalaman}>{labelAbsen(subjek.jenis)} freelance</h1>
      {hari.galat ? <GalatMuat galat={hari.galat} coba={hari.muat} ulangGalatBiasa /> : <GarisMemuat />}
    </section>;
    return <ShiftFreelance key={subjek.id} subjek={subjek} hari={hari.data} sibuk={antre.sibuk}
      kembali={() => setSubjek(undefined)}
      stepper={baru ? (langkah) => <LangkahFreelance aktif={langkah} /> : undefined}
      kirim={async (kiriman) => {
        const catatan = await antre.kirim(kiriman);
        if (!catatan) return;
        setSubjek(undefined);
        if (catatan !== "tertunda") {
          setHasil(catatan);
          muat.segarkan();
        }
      }} />;
  }
  if (hasil) return <FreelanceTercatat hasil={hasil} kembali={() => setHasil(undefined)} />;

  const tombolDaftar = bolehDaftar && <TombolAksi aksi="tambah" utama disabled={!muat.data || !!muat.galat}
        onClick={() => setFormulir(true)}>Daftar freelance baru</TombolAksi>;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul="Absen" href="/outlet/absen/" kembali={() => router.push("/outlet/absen/")} />
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className={judulHalaman}>Freelance</h1>
      {tombolDaftar}
    </header>
    {antre.galat && <PesanInduk gagal>{antre.galat}</PesanInduk>}
    {antre.antrean.some((a) => !a.ditolak) && <PesanInduk menunggu>Absen tertunda sampai kiriman diterima server.</PesanInduk>}
    {antre.antrean.filter((a) => a.ditolak).map((a) => <PesanInduk key={a.id} gagal>
      <span>{labelAbsen(a.subjek.jenis)} · {formatNamaOrang(a.subjek.nama)}. {a.ditolak}</span>
      <TombolAksi aksi="batal" size="sm" onClick={() => void antre.tutup(a.id)}>Tutup pemberitahuan</TombolAksi>
    </PesanInduk>)}
    <TabelCK judul="Freelance" kolom={["Nama", "Status", "Outlet terdaftar", "Masuk", "Pulang", "Tanggal daftar"]}
      kosong={{ judul: "Belum ada freelance", catatan: "Daftarkan freelance yang bekerja di Outlet ini.", aksi: tombolDaftar || undefined,
        reset: !!(cari.trim() || status.length) && (() => { setCari(""); setStatus([]); setPage(1); }) }}
      rows={rows} aksi page={page} setPage={setPage} memuat={!muat.data && !muat.galat}
      menyegarkan={!!muat.data && muat.menyegarkan}
      pesan={muat.galat ? <GalatMuat galat={muat.galat} coba={muat.muat} ulangGalatBiasa /> : undefined}
      toolbar={<ProductFilter label="Status" values={filterStatus} selected={status}
        onChange={(nilai) => { setStatus(nilai); setPage(1); }} />}
      cari={<Input aria-label="Cari nama freelance" placeholder="Cari nama freelance" type="search" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />} />
  </section>;
}

export default function Freelance() {
  const akses = useAkses();
  if (akses.status !== "aktif" || !bolehWakilAbsen(akses.peran) || !akses.teamOutlet) return null;
  return <DaftarFreelance bolehDaftar={String(akses.peran) === "crew" || akses.peran === "owner"} />;
}
