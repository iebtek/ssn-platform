"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { db } from "@ssn/db";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { useAkses } from "../../masuk/sesi";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { rpcOutlet } from "../_bersama/data-outlet";
import { Daftar } from "./daftar";
import { Detail } from "./detail";
import { Formulir } from "./formulir";
import { alamatTerbuang, rpcTerbuang, type AksiTerbuang, type DetailTerbuang } from "./data";

const peranBoleh = new Set(["owner", "manager", "purchasing", "finance", "crew"]);
const ambilOutlet = () => rpcOutlet("outlet_pilihan");

export default function Page() { return <Suspense fallback={<GarisMemuat />}><Pintu /></Suspense>; }

function Pintu() {
  const akses = useAkses();
  const [akun, setAkun] = useState<string>();
  useEffect(() => { const { data } = db().auth.onAuthStateChange((_event, sesi) => setAkun(sesi?.user.id)); return () => data.subscription.unsubscribe(); }, []);
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  if (!akun || !peranBoleh.has(peran)) return null;
  return <Outlet key={akun + peran} peran={peran} />;
}

function Outlet({ peran }: { peran: string }) {
  const outletNavbar = useOutletAktif();
  const pilihan = useMuatDaftar(ambilOutlet);
  const [id, setId] = useState("");
  const [aksi, setAksi] = useState<AksiTerbuang>("lihat");
  const [form, setForm] = useState(false);
  const [pesan, setPesan] = useState("");
  const [versi, setVersi] = useState(0);
  const crew = peran === "crew";
  const finance = peran === "finance";
  const bolehUbah = !finance;
  const bolehPutuskan = ["owner", "manager", "purchasing"].includes(peran);
  const outlet = crew ? pilihan.data?.outlet_id ?? "" : outletNavbar;
  const ambilDetail = useCallback(() => { void versi; return id ? rpcTerbuang("outlet_detail_terbuang", { id }) : Promise.resolve(null as DetailTerbuang | null); }, [id, versi]);
  const detail = useMuatDaftar(ambilDetail);

  useEffect(() => { const baca = () => { const p = new URLSearchParams(window.location.search); setId(p.get("id") ?? ""); setForm(false); }; baca(); window.addEventListener("popstate", baca); return () => window.removeEventListener("popstate", baca); }, []);
  function buka(idBaru: string, aksiBaru: AksiTerbuang) {
    setPesan(""); setAksi(aksiBaru); setForm(aksiBaru === "ubah"); setId(idBaru);
    window.history.pushState(null, "", alamatTerbuang + (idBaru ? "?id=" + encodeURIComponent(idBaru) : ""));
  }
  function kembali() { window.history.pushState(null, "", alamatTerbuang); setId(""); setForm(false); }
  function selesai(idBaru: string, info: string) { setPesan(info); setForm(false); setId(idBaru); setAksi("lihat"); setVersi((v) => v + 1); if (idBaru) window.history.replaceState(null, "", alamatTerbuang + "?id=" + encodeURIComponent(idBaru)); }
  if (pilihan.galat) return <GalatMuat galat={pilihan.galat} coba={pilihan.muat} ulangGalatBiasa />;
  if (!outlet) return <GarisMemuat />;
  if (form && (!id || detail.data)) return <Formulir awal={id ? detail.data ?? null : null} outletAktif={outlet} crew={crew} kembali={kembali} selesai={selesai} />;
  if (id) {
    if (detail.galat) return <GalatMuat galat={detail.galat} coba={detail.muat} ulangGalatBiasa />;
    if (!detail.data) return <GarisMemuat />;
    return <Detail dok={detail.data} bolehUbah={bolehUbah} bolehPutuskan={bolehPutuskan} aksiAwal={aksi} kembali={kembali} ubah={() => setForm(true)} pesan={pesan} selesai={(aksiSelesai, info) => { if (aksiSelesai === "hapus") kembali(); else { setPesan(info); setVersi((v) => v + 1); } }} />;
  }
  return <Daftar outlet={outlet} bolehUbah={bolehUbah} bolehPutuskan={bolehPutuskan} buka={buka} pesan={pesan} />;
}
