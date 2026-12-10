"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { CircleCheck, Link2Off, TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { useAkses } from "../masuk/sesi";
import { Card } from "../gaya/b/_ui/card";
import { Input } from "../gaya/b/_ui/input";
import { GarisMemuat, GalatMuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { PesanInduk, Isian } from "../central-kitchen/_bersama/induk";
import { Pilihan } from "../central-kitchen/_bersama/pilihan";
import { kartuIsian } from "../central-kitchen/_bersama/kartu-catatan";
import { WalletTerputus } from "./status-wallet";
import { rpcPembayaran } from "./rpc";

type Pengaturan = {
  status: "belum" | "terputus" | "tersambung";
  ada_token: boolean;
  terputus_pada: string | null;
  akun: { id: string; nama: string; diizinkan: boolean }[];
};
type OutletWallet = { outlet: string; nama: string; akun: string | null };
async function muat() {
  const [wallet,outlet] = await Promise.all([
    rpcPembayaran<Pengaturan>("fin_pengaturan_wallet"),
    rpcPembayaran<OutletWallet[]>("hrd_m2_wallet_pengaturan",{}),
  ]);
  return { ...wallet,outlet };
}
const status = { belum: "Belum tersambung", terputus: "Terputus", tersambung: "Tersambung" };
const tanggalWIB = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeZone: "Asia/Jakarta" });
const keadaan = [
  { kunci: "belum", ikon: Link2Off, teks: "Pembayaran tetap disimpan dan Faktur menjadi Lunas. Laporan menampilkan Belum tercatat." },
  { kunci: "tersambung", ikon: CircleCheck, teks: "Token sudah disimpan. Pembayaran dikirim ke Wallet secara otomatis." },
  { kunci: "terputus", ikon: TriangleAlert, teks: "Pembayaran tetap disimpan. Owner dapat mengganti token untuk menyambungkan kembali." },
] as const;
const langkah = [
  "Buka aplikasi Wallet → Pengaturan → REST API → Buat token, lalu salin tokennya.",
  "Tempel token di bawah lalu klik Simpan. Token disimpan terenkripsi di server.",
  "Pembayaran tertunda dikirim otomatis. Periksa hasilnya di Laporan Pembayaran.",
];

function FormWallet({ data, segarkan }: { data: Pengaturan & { outlet: OutletWallet[] }; segarkan: () => void }) {
  const [pilihan, aturPilihan] = useState<string[]>();
  const akun = pilihan ?? data.akun.filter((a) => a.diizinkan).map((a) => a.id);
  const [pemetaan, aturPemetaan] = useState<Record<string,string>>();
  const outlet = pemetaan ?? Object.fromEntries(data.outlet.map((o) => [o.outlet,o.akun ?? ""]));
  const akunOutlet = Object.values(outlet).filter(Boolean);
  const [sibuk, aturSibuk] = useState(false);
  const [pesan, aturPesan] = useState("");
  const [galat, aturGalat] = useState("");
  async function simpan(aksi: "simpan" | "putuskan", form?: HTMLFormElement) {
    const token = form ? String(new FormData(form).get("token") ?? "").trim() : "";
    if (sibuk) return;
    aturSibuk(true);
    aturPesan("");
    aturGalat("");
    try {
      await rpcPembayaran("hrd_m2_wallet_simpan", { aksi, akun, outlet, ...(token ? { token } : {}) });
      form?.reset();
      aturPilihan(undefined);
      aturPemetaan(undefined);
      aturPesan(aksi === "simpan" ? "Pengaturan Wallet tersimpan." : "Sambungan Wallet diputuskan.");
      segarkan();
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "";
      aturGalat(["Pengaturan Wallet tidak valid.", "Akun Wallet tidak dikenal.", "Token Wallet belum valid.",
        "Pilih akun outlet yang tersedia dan terpisah dari akun supplier.", "Tiap outlet harus memakai akun Wallet yang berbeda."].includes(pesan)
        ? pesan : "Pengaturan Wallet belum tersimpan. Coba lagi.");
    } finally { aturSibuk(false); }
  }
  const IkonStatus = data.status === "tersambung" ? CircleCheck : data.status === "terputus" ? TriangleAlert : Link2Off;
  return <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
    <form className="grid min-w-0 gap-4" onSubmit={(e) => {
      e.preventDefault();
      void simpan("simpan", e.currentTarget);
    }}>
      <Card className={kartuIsian}>
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1 rounded-md border bg-card px-2 py-1 font-medium">
            <IkonStatus aria-hidden className="size-4" />{status[data.status]}
          </span>
          {data.status === "terputus" && data.terputus_pada &&
            <span className="text-muted-foreground">Sejak {tanggalWIB.format(new Date(data.terputus_pada))}</span>}
        </div>
        <ol className="grid list-decimal gap-3 pl-5 marker:font-semibold">
          {langkah.map((teks) => <li key={teks}>{teks}</li>)}
        </ol>
        <h2 className="font-semibold">Akun yang boleh dipakai untuk pembayaran supplier</h2>
        <div className="grid gap-2">
          {data.akun.filter((a) => !akunOutlet.includes(a.id)).map((a) => <label key={a.id} className="inline-flex w-fit items-center gap-2 py-1">
            <input type="checkbox" className="size-4 accent-primary" checked={akun.includes(a.id)} disabled={sibuk}
              onChange={(e) => {
                const pilih = e.target.checked;
                aturPilihan(pilih ? [...akun, a.id] : akun.filter((id) => id !== a.id));
              }} />{a.nama}
          </label>)}
        </div>
        <p className="text-sm text-muted-foreground">Hanya akun bercentang yang muncul di dialog Bayar. Pembayaran dicatat sebagai Pengeluaran dengan label sesuai metode bayar.</p>
        <h2 className="font-semibold">Wallet outlet untuk Kompensasi HRD</h2>
        <p className="text-sm text-muted-foreground">Saat Finance menandai Sudah TF, kompensasi dicatat di Wallet outlet penerima.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.outlet.map((o) => <Isian key={o.outlet} label={o.outlet + " · " + o.nama}>
            <Pilihan label={"Wallet outlet " + o.outlet} value={outlet[o.outlet] ?? ""} disabled={sibuk}
              ubah={(nilai) => aturPemetaan({ ...outlet,[o.outlet]:nilai })} opsi={[
                { value:"",label:"Belum dipilih" },...data.akun.filter((a) =>
                  !akun.includes(a.id) && (!akunOutlet.includes(a.id) || outlet[o.outlet] === a.id))
                  .map((a) => ({ value:a.id,label:a.nama })),
              ]} />
          </Isian>)}
        </div>
        <Isian label="Token Wallet">
          <Input type="password" name="token" autoComplete="off" maxLength={4096} disabled={sibuk}
            placeholder={data.ada_token ? "••••••••" : "Tempel token dari Wallet di sini"} />
        </Isian>
        <p className="text-sm text-muted-foreground">Token yang sudah disimpan bisa diganti atau diputuskan.</p>
        {pesan && <PesanInduk>{pesan}</PesanInduk>}
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={sibuk || !data.ada_token} onClick={() => void simpan("putuskan")}>Putuskan</Button>
          <Button type="submit" disabled={sibuk}>Simpan</Button>
        </div>
      </Card>
    </form>
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Tiga keadaan sambungan</h2>
      <p className="text-sm text-muted-foreground">Yang dilihat Finance dan Owner</p>
      {keadaan.map(({ kunci, ikon: Ikon, teks }) => <div key={kunci} className="flex items-start gap-3 rounded-lg border bg-card p-3 text-sm">
        <Ikon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <div><p className="font-semibold">{status[kunci]}</p><p className="text-muted-foreground">{teks}</p></div>
      </div>)}
    </Card>
  </div>;
}
function WalletOwner() {
  const hasil = useMuatDaftar(muat);
  const segarkanStatus = useEffectEvent(() => {
    if (document.visibilityState === "visible") hasil.segarkan();
  });
  useEffect(() => {
    const interval = window.setInterval(() => segarkanStatus(), 15_000);
    return () => window.clearInterval(interval);
  }, []);
  return <section className="grid gap-4">
    <header><h1 className="text-2xl font-bold">Pengaturan Wallet</h1><p className="text-muted-foreground">BudgetBakers · hanya Owner</p></header>
    {hasil.data?.status === "terputus" && hasil.data.terputus_pada && <WalletTerputus sejak={hasil.data.terputus_pada} />}
    {hasil.galat && <GalatMuat galat="Pengaturan Wallet belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
    {hasil.data ? <FormWallet data={hasil.data} segarkan={hasil.segarkan} /> : !hasil.galat && <GarisMemuat />}
  </section>;
}

export default function PengaturanWallet() {
  const akses = useAkses();
  return akses.status !== "aktif" ? <GarisMemuat /> : akses.peran === "owner"
    ? <WalletOwner /> : <h1 className="text-2xl font-bold">Halaman ini bukan untuk peranmu</h1>;
}
