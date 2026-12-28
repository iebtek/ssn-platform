"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { db } from "@ssn/db";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { useAkses } from "../../masuk/sesi";
import { rpcOutlet } from "../_bersama/data-outlet";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { Daftar } from "./daftar";
import { Formulir } from "./formulir";
import { CekHarga } from "./cek-harga";
import { alamatFaktur, rpcFaktur, type AksiFaktur } from "./data";

type Pilihan = { id: string; aksi: AksiFaktur; po?: string };
function bacaPilihan(params: Pick<URLSearchParams,"get">): Pilihan | null {
  const id = params.get("id");
  if (id) return { id, aksi: params.get("cek") === "1" ? "cek" : "lihat" };
  const po = params.get("po");
  return po ? { id: "", aksi: "ubah", po } : null;
}

export default function Page() {
  return <Suspense fallback={<GarisMemuat />}><Pintu /></Suspense>;
}
function Pintu() {
  const akses = useAkses();
  const [akun, setAkun] = useState<string>();
  useEffect(() => {
    const { data } = db().auth.onAuthStateChange((_event, sesi) => setAkun(sesi?.user.id));
    return () => data.subscription.unsubscribe();
  }, []);
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  if (!akun || !["owner","manager","purchasing","finance","crew"].includes(peran)) return null;
  return <Layar key={akun+peran} peran={peran} />;
}
function Layar({ peran }: { peran: string }) {
  const params = useSearchParams();
  const navbar = useOutletAktif();
  const crew = peran === "crew";
  const bolehUbah = peran !== "finance";
  const bolehPeriksa = bolehUbah && !crew;
  const ambilOutlet = useCallback(() => crew ? rpcOutlet("outlet_pilihan") : Promise.resolve(null), [crew]);
  const sesi = useMuatDaftar(ambilOutlet);
  const outlet = crew ? sesi.data?.outlet_id : navbar;
  const [pilih, setPilih] = useState(() => bacaPilihan(params));
  const [pesan, setPesan] = useState("");
  const [versi, setVersi] = useState(0);
  const stok = params.get("stok");
  const asalOutlet = params.get("outlet");
  const kembaliStok = stok && asalOutlet ? "/outlet/inventori-stok/?" + new URLSearchParams({
    stok, outlet: asalOutlet, dari: params.get("dari") ?? "", sampai: params.get("sampai") ?? "",
  }) : undefined;

  useEffect(() => {
    const baca = () => setPilih(bacaPilihan(new URLSearchParams(location.search)));
    addEventListener("popstate", baca);
    return () => removeEventListener("popstate", baca);
  }, []);

  function buka(id: string, aksi: AksiFaktur, po?: string) {
    setPesan("");
    const query = new URLSearchParams();
    if (id) query.set("id", id);
    if (po) query.set("po", po);
    if (aksi === "cek") query.set("cek", "1");
    history.pushState(null, "", alamatFaktur + (query.size ? "?" + query : ""));
    setPilih({ id, aksi, po });
  }
  function kembali() {
    if (kembaliStok) {
      window.location.assign(kembaliStok);
      return;
    }
    history.replaceState(null, "", alamatFaktur);
    setPilih(null);
    setPesan("");
  }
  // Ganti outlet di navbar: dokumen milik outlet lain kembali ke daftar, isian formulir baru tetap.
  const [outletLama, setOutletLama] = useState(outlet);
  const [outletDokumen, setOutletDokumen] = useState("");
  if (outlet && outletLama !== outlet) {
    setOutletLama(outlet);
    if (outletLama && pilih?.id && outlet !== "semua" && outlet !== outletDokumen) {
      history.replaceState(null, "", alamatFaktur);
      setPilih(null);
      setPesan("");
    }
  }
  function selesai(id: string, info: string) {
    history.replaceState(null, "", alamatFaktur + (id ? "?id=" + id : ""));
    setPilih(id ? { id, aksi: "lihat" } : null);
    setPesan(info);
    setVersi(v => v+1);
  }

  if (sesi.galat) return <GalatMuat galat={sesi.galat} coba={sesi.muat} />;
  if (!outlet) return <GarisMemuat />;
  if (!pilih || (!pilih.id && !bolehUbah)) return <Daftar key={outlet+":"+versi} outlet={outlet}
    bolehUbah={bolehUbah} periksa={bolehPeriksa} buka={buka} pesan={pesan} />;
  return <Dokumen key={pilih.id+":"+versi} pilih={pilih} outlet={outlet} crew={crew} bolehUbah={bolehUbah} bolehPeriksa={bolehPeriksa}
    pesan={pesan} asalStok={!!kembaliStok} kembali={kembali} buka={buka} selesai={selesai} termuat={setOutletDokumen} />;
}

function Dokumen({ pilih, outlet, crew, bolehUbah, bolehPeriksa, pesan, asalStok, kembali, buka, selesai, termuat }: {
  pilih: Pilihan; outlet: string; crew: boolean; bolehUbah: boolean; bolehPeriksa: boolean; pesan: string;
  asalStok: boolean; kembali: () => void; buka: (id: string, aksi: AksiFaktur) => void; selesai: (id: string, p: string) => void;
  termuat: (outlet: string) => void;
}) {
  const ambil = useCallback(() => pilih.id ? rpcFaktur("outlet_detail_faktur",{ id: pilih.id }) : Promise.resolve(null), [pilih.id]);
  const hasil = useMuatDaftar(ambil);
  const dok = hasil.data;
  useEffect(() => {
    if (dok?.cek !== "Menunggu baca" || dok.status !== "Diterima" || dok.boleh_cek) return;
    const timer = setInterval(hasil.muat, 3000);
    return () => clearInterval(timer);
  }, [dok?.cek,dok?.status,dok?.boleh_cek, hasil.muat]);
  useEffect(() => { if (dok) termuat(dok.outlet_id); }, [dok, termuat]);
  if (hasil.galat) return <section className="grid gap-4">
    <KembaliInduk judul="Faktur Pembelian" href={alamatFaktur} kembali={kembali} />
    <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />
  </section>;
  if (hasil.data === undefined) return <GarisMemuat />;
  const edit = bolehUbah && (!dok || pilih.aksi === "ubah" && dok.status === "Draf");
  if (!dok && !edit) return null;
  if (dok && pilih.aksi === "cek" && bolehPeriksa && dok.status === "Diterima" && (dok.boleh_cek || dok.cek === "Menunggu baca"))
    return <CekHarga key={dok.revisi} d={dok} kembali={() => buka(dok.id,"lihat")} selesai={(p) => selesai(dok.id,p)} muatUlang={hasil.muat} />;
  return <Formulir key={(dok?.revisi ?? 0) + (edit ? "ubah" : "lihat")} awal={dok ?? null} edit={edit} outletAwal={outlet === "semua" || pilih.po ? "" : outlet}
    poAwal={pilih.po ?? ""} crew={crew} bolehUbah={bolehUbah} periksa={bolehPeriksa} aksiAwal={pilih.aksi} asalStok={asalStok} pesan={pesan}
    kembali={dok && edit ? () => buka(dok.id,"lihat") : kembali} ubahDokumen={() => buka(dok!.id,"ubah")} cek={() => buka(dok!.id,"cek")}
    selesai={selesai} muatUlang={hasil.muat} />;
}
