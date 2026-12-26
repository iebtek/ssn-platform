"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BuktiLogistik, unggahBuktiLogistik } from "../checkpoint/bukti";
import { PopupLogistik } from "../checkpoint/popup";
import { pesanLogistik, rpcLogistik } from "../checkpoint/rpc";

type OpsiTitipan = { hari_ini: string; lokasi: { id: string; nama: string; tanggal: string }[] };

const muatOpsi = () => rpcLogistik<OpsiTitipan>("hrd_opsi_titipan");
const barisKosong = () => ({ kunci: crypto.randomUUID(), nama: "", jumlah: "" });

function IsianLokasi({ label, opsi, nilai, ubah, alamat, ubahAlamat, disabled }: {
  label: string;
  opsi: { value: string; label: string }[];
  nilai: string;
  ubah: (nilai: string) => void;
  alamat: string;
  ubahAlamat: (alamat: string) => void;
  disabled: boolean;
}) {
  return <div className="grid min-w-0 content-start gap-2 text-sm">
    <span>{label} <span className="text-destructive">*</span></span>
    <Pilihan label={label} placeholder="Pilih lokasi" value={nilai} ubah={ubah} opsi={opsi} disabled={disabled} />
    {nilai === "lain" && <Input aria-label={"Alamat " + label} placeholder="Nama tempat atau alamat" maxLength={200}
      value={alamat} disabled={disabled} onChange={(e) => ubahAlamat(e.target.value)} />}
  </div>;
}

export function PopupTitipan({ akunId, tutup, fokus, selesai }: {
  akunId: string;
  tutup: () => void;
  fokus?: HTMLElement | null;
  selesai: (pesan: string) => void;
}) {
  const opsi = useMuatDaftar(muatOpsi);
  // Satu id per popup: menekan Simpan lagi setelah jaringan putus tidak membuat titipan kedua.
  const [id] = useState(() => crypto.randomUUID());
  const [baris, setBaris] = useState(() => [barisKosong()]);
  const [foto, setFoto] = useState<Blob | null>(null);
  const [asal, setAsal] = useState("");
  const [alamatAsal, setAlamatAsal] = useState("");
  const [tujuan, setTujuan] = useState("");
  const [alamatTujuan, setAlamatTujuan] = useState("");
  const [tanggalManual, setTanggalManual] = useState("");
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const lokasi = [
    ...(opsi.data?.lokasi ?? []).map((l) => ({ value: l.id, label: l.nama })),
    { value: "lain", label: "Alamat lain" },
  ];
  const tanggalOtomatis = tujuan
    ? opsi.data?.lokasi.find((l) => l.id === tujuan)?.tanggal ?? opsi.data?.hari_ini ?? ""
    : "";
  const tanggal = tanggalManual || tanggalOtomatis;
  const terisi = baris.filter((r) => r.nama.trim() || r.jumlah.trim());
  const kendala = !terisi.length || terisi.some((r) => !r.nama.trim() || !r.jumlah.trim())
    ? "Isi nama dan jumlah setiap barang."
    : !asal || (asal === "lain" && !alamatAsal.trim()) ? "Isi Ambil di."
    : !tujuan || (tujuan === "lain" && !alamatTujuan.trim()) ? "Isi Antar ke."
    : "";
  const berubah = !!terisi.length || !!foto || !!asal || !!tujuan || !!tanggalManual || !!catatan.trim();

  const ubahBaris = (kunci: string, isi: { nama?: string; jumlah?: string }) =>
    setBaris((lama) => lama.map((r) => (r.kunci === kunci ? { ...r, ...isi } : r)));

  async function simpan() {
    if (kendala || sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      let fotoId: string | undefined;
      if (foto) {
        fotoId = crypto.randomUUID();
        await unggahBuktiLogistik(akunId, fotoId, foto);
      }
      const hasil = await rpcLogistik<{ nomor: string }>("hrd_buat_titipan", {
        id,
        barang: terisi.map(({ nama, jumlah }) => ({ nama, jumlah })),
        asal,
        asal_alamat: alamatAsal,
        tujuan,
        alamat: alamatTujuan,
        tanggal: tanggalManual,
        catatan,
        foto_id: fotoId,
      });
      selesai("Titipan " + hasil.nomor + " masuk daftar Logistik.");
    } catch (masalah) {
      setGalat(pesanLogistik(masalah));
    } finally {
      setSibuk(false);
    }
  }

  return <PopupLogistik
    judul="Tambah titipan"
    keterangan="Barang di luar PO Supplier. Langsung masuk daftar Logistik."
    berubah={berubah}
    sibuk={sibuk}
    fokus={fokus}
    tutup={tutup}
    kaki={(batalkan) => <>
      <TombolAksi aksi="batal" disabled={sibuk} onClick={batalkan}>Batal</TombolAksi>
      <TombolAksi aksi="simpan" utama disabled={sibuk || !opsi.data || !!kendala} onClick={() => void simpan()}>
        {sibuk ? "Menyimpan…" : "Simpan"}
      </TombolAksi>
    </>}
  >
    {opsi.galat && <GalatMuat galat={opsi.galat} coba={opsi.muat} ulangGalatBiasa />}
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 text-sm">Barang <span className="text-destructive">*</span></legend>
      {baris.map((r, i) => <div key={r.kunci} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] items-center gap-2">
        <Input aria-label={"Nama barang " + (i + 1)} placeholder="Nama barang" maxLength={120}
          value={r.nama} disabled={sibuk} onChange={(e) => ubahBaris(r.kunci, { nama: e.target.value })} />
        <Input aria-label={"Jumlah barang " + (i + 1)} placeholder="Jumlah" maxLength={40}
          value={r.jumlah} disabled={sibuk} onChange={(e) => ubahBaris(r.kunci, { jumlah: e.target.value })} />
        <Button type="button" variant="ghost" size="icon" aria-label={"Hapus barang " + (i + 1)}
          disabled={sibuk || baris.length === 1}
          onClick={() => setBaris((lama) => lama.filter((x) => x.kunci !== r.kunci))}>
          <Trash2 className="text-action-primary" />
        </Button>
      </div>)}
      <Button type="button" variant="outline" className="w-fit" disabled={sibuk || baris.length >= 50}
        onClick={() => setBaris((lama) => [...lama, barisKosong()])}>
        <Plus aria-hidden />Tambah barang
      </Button>
    </fieldset>
    <BuktiLogistik label="Foto barang (tidak wajib)" foto={foto} aturFoto={setFoto} galat={setGalat} sibuk={sibuk} />
    {foto && <Button type="button" variant="ghost" size="sm" className="w-fit text-action-primary" disabled={sibuk}
      onClick={() => setFoto(null)}>
      <Trash2 aria-hidden />Hapus foto
    </Button>}
    <div className="grid gap-3 sm:grid-cols-2">
      <IsianLokasi label="Ambil di" opsi={lokasi} nilai={asal} ubah={setAsal}
        alamat={alamatAsal} ubahAlamat={setAlamatAsal} disabled={sibuk} />
      <IsianLokasi label="Antar ke" opsi={lokasi} nilai={tujuan} ubah={setTujuan}
        alamat={alamatTujuan} ubahAlamat={setAlamatTujuan} disabled={sibuk} />
    </div>
    <div className="grid gap-2 text-sm">
      <label htmlFor="titipan-tanggal">Ambil kapan</label>
      <PilihTanggal id="titipan-tanggal" nilai={tanggal} ubah={setTanggalManual}
        min={opsi.data?.hari_ini} disabled={sibuk || !tujuan} />
      <p className="text-xs text-muted-foreground">
        {!tujuan ? "Terisi otomatis setelah Antar ke dipilih."
          : tanggalManual ? "Diganti manual." : "Otomatis mengikuti rute terdekat ke tujuan, bisa diganti."}
      </p>
    </div>
    <label className="grid gap-1 text-sm">Catatan (tidak wajib)
      <Textarea maxLength={500} placeholder="Contoh: Tambahkan keterangan titipan…" value={catatan} disabled={sibuk} onChange={(e) => setCatatan(e.target.value)} />
    </label>
    <p className="text-sm text-muted-foreground" aria-live="polite">{kendala}</p>
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">{galat}</p>}
  </PopupLogistik>;
}
