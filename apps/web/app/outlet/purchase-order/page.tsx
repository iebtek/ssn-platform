"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { db } from "@ssn/db";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { useAkses } from "../../masuk/sesi";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { Daftar } from "./daftar";
import { Formulir } from "./formulir";
import { rpcPO, type AksiPO } from "./data";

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
  if (!akun || akses.status !== "aktif" || !["owner","manager","purchasing","finance"].includes(akses.peran)) return null;
  return <PurchaseOrderOutlet key={akun + akses.peran} bolehUbah={akses.peran !== "finance"} />;
}

function PurchaseOrderOutlet({ bolehUbah }: { bolehUbah: boolean }) {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const outlet = useOutletAktif();
  const [pilih, setPilih] = useState<{ id: string; aksi: AksiPO } | null>(() => id ? { id, aksi: "lihat" } : null);
  const [pesan, setPesan] = useState("");
  useEffect(() => {
    const baca = () => {
      const id = new URLSearchParams(window.location.search).get("id");
      setPilih(id ? { id, aksi: "lihat" } : null);
    };
    window.addEventListener("popstate",baca);
    return () => window.removeEventListener("popstate",baca);
  }, []);
  function buka(id: string, aksi: AksiPO) {
    setPesan("");
    window.history.replaceState(null,"",id ? "?id=" + encodeURIComponent(id) : "/outlet/purchase-order/");
    setPilih({ id, aksi });
  }
  function kembali() {
    window.history.replaceState(null,"","/outlet/purchase-order/");
    setPilih(null);
  }
  if (!pilih) return <Daftar outlet={outlet} bolehUbah={bolehUbah} buat={() => buka("","ubah")} buka={buka} pesan={pesan} />;
  return <Dokumen key={pilih.id} pilih={pilih} bolehUbah={bolehUbah} outlet={outlet} pesan={pesan}
    kembali={kembali} selesai={(id,info) => {
      if (!id) kembali(); else buka(id,"lihat");
      setPesan(info);
    }} />;
}

function Dokumen({ pilih, bolehUbah, outlet, pesan, kembali, selesai }: {
  pilih: { id: string; aksi: AksiPO }; bolehUbah: boolean; outlet: string; pesan: string;
  kembali: () => void; selesai: (id: string, pesan: string) => void;
}) {
  const ambil = useCallback(() => pilih.id ? rpcPO("outlet_detail_po",{ id:pilih.id }) : Promise.resolve(null), [pilih.id]);
  const detail = useMuatDaftar(ambil);
  if (detail.galat) return <section className="grid gap-4">
    <KembaliInduk judul="Purchase Order" href="/outlet/purchase-order/" kembali={kembali} />
    <GalatMuat galat={detail.galat} coba={detail.muat} ulangGalatBiasa />
  </section>;
  if (detail.data === undefined) return <GarisMemuat />;
  return <Formulir key={detail.data?.revisi ?? "baru"} awal={detail.data} aksiAwal={pilih.aksi}
    outlet={outlet} bolehUbah={bolehUbah} pesan={pesan} kembali={kembali}
    selesai={(id,pesan) => { if (id && id===pilih.id) detail.muat(); selesai(id,pesan); }} />;
}
