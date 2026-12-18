"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatNamaOrang } from "@ssn/domain";
import { Info, LogIn, LogOut, Plus, Search } from "lucide-react";
import { db } from "@ssn/db";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { KartuNavigasi } from "../../central-kitchen/_bersama/kartu-navigasi";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { formHalaman, judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import { bolehWakilAbsen } from "../../gaya/workspaces";
import { bacaHariAbsen, labelAbsen } from "../../_hrd/absensi/data";
import { bacaFreelance, type HasilFreelance, type SubjekFreelance } from "./data";
import { FormulirFreelance, LangkahFreelance } from "./formulir";
import { useAntreanFreelance } from "./antrean";
import { FreelanceTercatat, ShiftFreelance } from "./shift";

function DaftarFreelance({ bolehDaftar }: { bolehDaftar: boolean }) {
  const router = useRouter();
  const muat = useMuatDaftar(bacaFreelance);
  const hari = useMuatDaftar(bacaHariAbsen);
  const [akun, setAkun] = useState("");
  const [cari, setCari] = useState("");
  const [pilihan, setPilihan] = useState<"awal" | "daftar" | "baru">("awal");
  const [page, setPage] = useState(1);
  const [subjek, setSubjek] = useState<SubjekFreelance>();
  const [baru, setBaru] = useState(false);
  const [hasil, setHasil] = useState<HasilFreelance>();
  const antre = useAntreanFreelance(akun, (nilai) => {
    if (pilihan !== "baru" && !subjek) setHasil(nilai);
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
    if (!orang.nama.toLowerCase().includes(kata)) return [];
    const lokal = antre.antrean.filter((item) => item.subjek.id === orang.id && !item.ditolak).at(-1);
    const jenis = lokal ? (lokal.subjek.jenis === "masuk" ? "pulang" : null) : orang.aksi;
    const shift = lokal?.shift_id ?? orang.shift_id;
    const tindakan = jenis && (jenis === "masuk" || shift) ? [{
      nama: labelAbsen(jenis), teks: jenis === "masuk" ? "Masuk" : "Pulang", ikon: jenis === "masuk" ? LogIn : LogOut,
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
        <TeksSel key="outlet" bukaSaatDiketuk className="max-sm:max-w-32">{orang.outlet_daftar_id + "-" + orang.outlet_daftar}</TeksSel>,
        formatTanggal(orang.tanggal_daftar),
      ],
      aksi: <AksiBaris nama={orang.nama} tindakan={tindakan} jumlahMaks={1} teksLaptop />,
    }];
  });

  if (pilihan === "baru") return <FormulirFreelance kembali={() => setPilihan("awal")} pilihTerdaftar={(nama) => {
    setCari(nama);
    setPage(1);
    setPilihan("daftar");
    muat.segarkan();
  }} selesai={(orang) => {
    setPilihan("daftar");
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

  const halamanAwal = pilihan === "awal";
  const daftarBaruNonaktif = !muat.data || !!muat.galat;
  const cariTerdaftar = () => {
    setCari("");
    setPage(1);
    setPilihan("daftar");
  };
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul={halamanAwal ? "Pilih teman" : "Absen freelance"}
      href={halamanAwal ? "/outlet/absen/?pilih=teman" : "/outlet/freelance/"}
      kembali={() => { if (halamanAwal) router.push("/outlet/absen/?pilih=teman"); else setPilihan("awal"); }} />
    <h1 className={judulHalaman}>{halamanAwal ? "Absen freelance" : "Pilih freelance"}</h1>
    {antre.galat && <PesanInduk gagal>{antre.galat}</PesanInduk>}
    {antre.antrean.some((a) => !a.ditolak) && <PesanInduk menunggu>Absen tertunda sampai kiriman diterima server.</PesanInduk>}
    {antre.antrean.filter((a) => a.ditolak).map((a) => <PesanInduk key={a.id} gagal>
      <span>{labelAbsen(a.subjek.jenis)} · {formatNamaOrang(a.subjek.nama)}. {a.ditolak}</span>
      <TombolAksi aksi="batal" size="sm" onClick={() => void antre.tutup(a.id)}>Tutup pemberitahuan</TombolAksi>
    </PesanInduk>)}
    {halamanAwal ? <>
      <p className="flex items-start gap-2 rounded-lg border bg-muted p-3 text-sm">
        <Info aria-hidden className="size-4 shrink-0" />
        Untuk siapa pun yang tidak ada di daftar nama outlet ini, termasuk Crew outlet lain yang membantu. Dibayar per jam lewat HRD.
      </p>
      {muat.galat && <GalatMuat galat={muat.galat} coba={muat.muat} ulangGalatBiasa />}
      <div className="grid gap-3 sm:grid-cols-2">
        <KartuNavigasi judul="Sudah pernah terdaftar" keterangan="Cari nama di daftar freelance." ikon={Search} onClick={cariTerdaftar} />
        {bolehDaftar && <KartuNavigasi judul="Belum pernah terdaftar" keterangan="Isi biodata baru, cukup sekali." ikon={Plus}
          sekunder disabled={daftarBaruNonaktif} onClick={() => setPilihan("baru")} />}
      </div>
    </> : <TabelCK judul="Freelance" kolom={["Nama", "Outlet terdaftar", "Tanggal daftar"]}
      kosong={{ judul: "Belum ada freelance", catatan: "Daftarkan freelance yang bekerja di Outlet ini.",
        aksi: bolehDaftar ? <TombolAksi aksi="tambah" disabled={daftarBaruNonaktif} onClick={() => setPilihan("baru")}>Belum pernah terdaftar</TombolAksi> : undefined,
        reset: !!cari.trim() && (() => { setCari(""); setPage(1); }) }}
      rows={rows} aksi page={page} setPage={setPage} memuat={!muat.data && !muat.galat}
      menyegarkan={!!muat.data && muat.menyegarkan}
      pesan={muat.galat ? <GalatMuat galat={muat.galat} coba={muat.muat} ulangGalatBiasa /> : undefined}
      toolbar={null}
      cari={<Input aria-label="Cari nama freelance" placeholder="Cari nama freelance" type="search" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />} />}
  </section>;
}

export default function Freelance() {
  const akses = useAkses();
  if (akses.status !== "aktif" || !bolehWakilAbsen(akses.peran) || !akses.teamOutlet) return null;
  return <DaftarFreelance bolehDaftar={String(akses.peran) === "crew" || akses.peran === "owner"} />;
}
