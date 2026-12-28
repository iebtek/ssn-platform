"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { db } from "@ssn/db";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { useHP } from "../../central-kitchen/_bersama/tabel-geser";
import { useAkses } from "../../masuk/sesi";
import { rpcOutlet } from "../_bersama/data-outlet";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { DaftarOpname } from "./daftar";
import { Detail, type PilihanOpname } from "./detail";
import { Formulir } from "./formulir";
import { alamatOpname, rpcOpname, type Aksi } from "./data";

const peranOpname = new Set(["owner","manager","purchasing","finance","crew"]);
const ambilOutlet = () => rpcOutlet("outlet_pilihan");

export default function Page() {
  return <Suspense fallback={<GarisMemuat />}><Pintu /></Suspense>;
}

function Pintu() {
  const akses = useAkses();
  const [akun, setAkun] = useState<string>();
  useEffect(() => {
    const { data } = db().auth.onAuthStateChange((_event,sesi) => setAkun(sesi?.user.id));
    return () => data.subscription.unsubscribe();
  }, []);
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  if (!akun || !peranOpname.has(peran)) return null;
  return <OpnameOutlet key={akun + peran} crew={peran === "crew"} bolehUbah={peran !== "finance"} />;
}

function OpnameOutlet({ crew, bolehUbah }: { crew: boolean; bolehUbah: boolean }) {
  const params = useSearchParams();
  const hp = useHP();
  const bolehIsian = bolehUbah && !hp;
  const id = params.get("id") ?? "";
  const outletNavbar = useOutletAktif();
  const ambil = useCallback(() => crew ? ambilOutlet() : Promise.resolve(null), [crew]);
  const outletCrew = useMuatDaftar(ambil);
  const outlet = crew ? outletCrew.data?.outlet_id ?? "" : outletNavbar;
  const [pilih, setPilih] = useState<PilihanOpname | null>(() => id ? { id, aksi: "lihat" } : null);
  const [pesan, setPesan] = useState("");
  const [versi, setVersi] = useState(0);
  const stok = params.get("stok");
  const asalOutlet = params.get("outlet");
  const kembaliStok = stok && asalOutlet ? "/outlet/inventori-stok/?" + new URLSearchParams({
    stok, outlet: asalOutlet, dari: params.get("dari") ?? "", sampai: params.get("sampai") ?? "",
  }) : null;

  useEffect(() => {
    const baca = () => {
      const idBaru = new URLSearchParams(window.location.search).get("id");
      setPilih(idBaru ? { id: idBaru, aksi: "lihat" } : null);
    };
    window.addEventListener("popstate",baca);
    return () => window.removeEventListener("popstate",baca);
  }, []);

  function buka(idBaru: string, aksi: Aksi, isiJadwal?: boolean) {
    setPesan("");
    if (idBaru !== pilih?.id) window.history.pushState(null,"",alamatOpname + (idBaru ? "?id=" + encodeURIComponent(idBaru) : ""));
    setPilih({ id: idBaru, aksi, isiJadwal });
  }
  function kembali() {
    window.history.replaceState(null,"",alamatOpname);
    setPilih(null);
    setPesan("");
  }

  function selesaiForm(idBaru: string,info: string) {
    if (!idBaru) kembali();
    else {
      if (pilih?.id !== idBaru) window.history.replaceState(null,"",alamatOpname + "?id=" + encodeURIComponent(idBaru));
      setPilih({ id: idBaru, aksi: "lihat" });
    }
    setPesan(info);
    setVersi((v) => v+1);
  }
  if (pilih?.id) return <Dokumen key={pilih.id + ":" + versi} pilih={pilih} crew={crew}
    bolehUbah={bolehUbah} bolehIsian={bolehIsian} ubah={() => buka(pilih.id,"ubah")} pesan={pesan}
    kembali={kembali} kembaliStok={kembaliStok} outletAktif={outlet}
    kembaliDetail={() => setPilih({ id: pilih.id, aksi: "lihat" })} selesaiForm={selesaiForm}
    selesai={(aksi,info) => { if (aksi === "hapus") { kembali(); setPesan(info); setVersi((v) => v+1); } }} />;

  if (outletCrew.galat) return <GalatMuat galat={outletCrew.galat} coba={outletCrew.muat} ulangGalatBiasa />;
  if (!outlet) return <GarisMemuat />;
  if (pilih?.aksi === "ubah" && bolehUbah) return bolehIsian
    ? <Formulir awal={null} outletAwal={outlet === "semua" ? "" : outlet} outletAktif={outlet}
        crew={crew} isiJadwal={!!pilih.isiJadwal} kembali={kembali} selesai={selesaiForm} />
    : <PesanInduk menunggu>Pengisian hitungan tersedia di laptop.</PesanInduk>;
  return <DaftarOpname key={outlet + ":" + versi} outlet={outlet} bolehUbah={bolehUbah}
    bolehIsian={bolehIsian} buka={buka} pesan={pesan} />;
}

function Dokumen({ pilih, crew, bolehUbah, bolehIsian, ubah, pesan, kembali, kembaliDetail,
  kembaliStok, outletAktif, selesaiForm, selesai }: {
  pilih: PilihanOpname; crew: boolean; bolehUbah: boolean; bolehIsian: boolean;
  ubah: () => void; pesan: string; kembali: () => void; kembaliDetail: () => void;
  selesaiForm: (id: string, pesan: string) => void;
  kembaliStok: string | null; outletAktif: string; selesai: (aksi: Aksi,info: string) => void;
}) {
  const ambil = useCallback(() => rpcOpname("outlet_detail_opname",{ id: pilih.id }), [pilih.id]);
  const hasil = useMuatDaftar(ambil);
  if (hasil.galat) return <section className="grid gap-4">
    <KembaliInduk judul="Stok Opname" href={alamatOpname} kembali={kembali} />
    <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />
  </section>;
  if (!hasil.data) return <GarisMemuat />;
  if (pilih.aksi === "ubah" && bolehIsian && hasil.data.status === "Draf") return <Formulir awal={hasil.data}
    outletAwal={hasil.data.outlet_id} outletAktif={outletAktif} crew={crew} isiJadwal={!!pilih.isiJadwal}
    kembali={kembaliDetail} selesai={selesaiForm} />;
  return <Detail dok={hasil.data} aksiAwal={pilih.aksi} crew={crew} bolehUbah={bolehUbah} bolehIsian={bolehIsian} ubah={ubah} pesanAwal={pesan}
    kembali={kembali} kembaliStok={kembaliStok} outletAktif={outletAktif}
    selesai={(aksi,info) => { selesai(aksi,info); if (aksi !== "hapus") hasil.muat(); }} />;
}
