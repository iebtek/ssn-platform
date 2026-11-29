"use client";
import { tombolUtamaHP } from "../_bersama/tabel";
import { SatuanTersimpan } from "../_bersama/isian";
import { InfoTelatInput, useInfoTelatInput } from "../_bersama/info-telat-input";
import { BilahFilter } from "../_bersama/bilah-filter";
import { GalatMuat, GarisMemuat, KerangkaMuat } from "../_bersama/muat";
import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Check, Trash2 } from "lucide-react";
import { galatKoneksiCK, jalankanCK } from "@ssn/db";
import { toBase, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../gaya/b/_ui/dialog";
import { TeksSel } from "../_bersama/tabel-dasar";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { RiwayatStatus } from "../_bersama/status";
import { bersihkanFoto, FotoTerbuang } from "../stok-terbuang/foto";

import { hariIni, katalog, periode } from "../daftar-stok/data";
import { Card } from "../../gaya/b/_ui/card";
import {
  Field,
  FieldSet,
  FieldGroup,
  FieldLabel,
} from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Pilihan, pilihanSatuan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { RentangTanggal } from "../_bersama/rentang-tanggal";
import { ProductFilter as FilterStatus } from "../_bersama/filter";
import { ProductFilter } from "../daftar-stok/filter";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@ssn/ui/components/alert-dialog";
import {
  Aksi,
  Kembali,
  angka,
  LabelStatus as StatusDokumen,
  formLayout,
  daftarLayout,
  Ringkasan,
  Tabel,
  tanggalTabel,
  kartu,
  judul,
  useMuat,
} from "../daftar-stok/tampilan";
import {
  baru,
  daftar,
  detail,
  fisik,
  FotoWajib,
  hapusDraf,
  simpan,
  units,
  type Isian,
  type Jenis,
} from "./transaksi";
const alasan = ["Kedaluwarsa", "Rusak", "Gagal QC", "Lainnya"];
const latarIsian = "bg-background dark:bg-background";
type Dokumen = Awaited<ReturnType<typeof daftar>>[number];
type AksiDokumen = "void" | "final" | "hapus";

function KartuCatatan({
  nilai,
  ubah,
}: {
  nilai: string;
  ubah?: (nilai: string) => void;
}) {
  return (
    <Card className={kartu}>
      <Field>
        <FieldLabel htmlFor="catatan-dokumen">Catatan</FieldLabel>
        <Textarea
          id="catatan-dokumen"
          className={"min-h-30 " + latarIsian}
          disabled={!ubah}
          rows={4}
          value={nilai}
          onChange={ubah && ((e) => ubah(e.target.value))}
        />
      </Field>
    </Card>
  );
}

function NilaiTersimpan({ label, nilai }: { label: string; nilai: string }) {
  return (
    <Input
      aria-label={label}
      title={nilai || "—"}
      value={nilai || "—"}
      disabled
      className="min-w-20"
    />
  );
}

function useSaldoTanggal(tanggal: string) {
  return useMuat(
    useCallback(async () => {
      if (!tanggal) return new Map<string, number>();
      const data = await periode(tanggal, tanggal);
      return new Map(data.map((r) => [r.item_id, r.saldo_akhir]));
    }, [tanggal]),
  );
}

export function Layar({ jenis }: { jenis: Jenis }) {
  const so = jenis === "opname",
    nama = so ? "Stok Opname" : "Stok Terbuang";
  const [id, setId] = useState(""),
    [edit, setEdit] = useState(false),
    [versi, refresh] = useState(0);
  const [tanggal, setTanggal] = useState(hariIni),
    [rows, setRows] = useState<Isian[]>([]);
  const [dialog, setDialog] = useState<"" | "barang" | AksiDokumen>(""),
    [pilih, setPilih] = useState<string[]>([]);
  const [q, setQ] = useState(""),
    [qDetail, cariDetail] = useState(""),
    [dari, setDari] = useState(""),
    [akhir, setAkhir] = useState(""),
    [status, setStatus] = useState<string[]>([]),
    [nomor, cariNomor] = useState("");
  const [kolomDok, setKolomDok] = useState(["Tanggal", "Status"]);
  const [alasanVoid, isiAlasan] = useState(""),
    [galat, setGalat] = useState(""),
    [sibuk, setSibuk] = useState(false),
    kunci = useRef(false);
  const [asalStok, setAsalStok] = useState(""),
    [catatan, setCatatan] = useState(""),
    [sukses, setSukses] = useState(""),
    [kategori, setKategori] = useState<string[]>([]);
  const [galatBaris, setGalatBaris] = useState<Record<string, string>>({});
  const [fotoWajib, setFotoWajib] = useState<string[]>([]);
  const katalogData = useMuat(
    useCallback(() => {
      void versi;
      return katalog();
    }, [versi]),
    "stok:katalog",
  );
  const docs = useMuat(
    useCallback(() => {
      void versi;
      return daftar(jenis);
    }, [jenis, versi]),
    "stok:dokumen:" + jenis,
  );
  const isi = useMuat(
    useCallback(() => {
      void versi;
      return id
        ? detail(jenis, id)
        : Promise.resolve({ baris: [], riwayat: [] });
    }, [jenis, id, versi]),
  );
  const doc = docs.data?.find((d) => d.id === id),
    items = katalogData.data ?? [],
    map = new Map(items.map((b) => [b.id, b]));
  const cekTelat = !so && dialog === "final";
  const menungguDraf = cekTelat && !edit && (!doc || !isi.data);
  const infoTelat = useInfoTelatInput(
    cekTelat && !menungguDraf ? (edit ? tanggal : doc?.tanggal ?? "") : "",
    (edit ? rows : isi.data?.baris.map((b) => b.row) ?? [])
      .filter((b) => (parseNonNegativeNumber(b.qty) ?? 0) > 0).map((b) => b.id),
  );
  const tanggalSaldo = edit
    ? tanggal
    : !so && doc?.status === "Draf"
      ? doc.tanggal
      : "";
  const saldoTanggal = useSaldoTanggal(tanggalSaldo);
  useEffect(() => {
    function sync() {
      setAsalStok(new URLSearchParams(location.search).get("stok") || "");
      setSukses("");
      setDialog("");
      setId(new URLSearchParams(location.search).get("id") ?? "");
      setEdit(false);
      setGalat("");
      setGalatBaris({});
      setFotoWajib([]);
      cariDetail("");
    }
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function arah(next: string) {
    history.pushState(
      null,
      "",
      location.pathname +
        (next
          ? "?id=" +
            encodeURIComponent(next) +
            (asalStok ? "&stok=" + encodeURIComponent(asalStok) : "")
          : ""),
    );
    if (!next) setAsalStok("");
    setSukses("");
    setDialog("");
    setId(next);
    setEdit(false);
    setGalat("");
    setGalatBaris({});
    setFotoWajib([]);
    cariDetail("");
  }
  function form(draf = doc, baris = isi.data?.baris) {
    setSukses("");
    setCatatan(draf?.catatan ?? "");
    setGalatBaris({});
    setFotoWajib([]);
    setRows(draf ? (baris?.map((b) => b.row) ?? []) : []);
    setTanggal(draf?.tanggal ?? hariIni());
    setGalat("");
    katalogData.segarkan();
    setEdit(true);
  }
  function aksi(mode: AksiDokumen, dokumen?: Dokumen) {
    if (kunci.current) return;
    if (dokumen) arah(dokumen.id);
    isiAlasan("");
    setDialog(mode);
  }
  const [drafMuat, setDrafMuat] = useState<Dokumen>();
  async function ubahDariDaftar(draf: Dokumen) {
    if (kunci.current) return;
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setDrafMuat(draf);
    try {
      const { baris } = await detail(jenis, draf.id);
      setDrafMuat(undefined);
      arah(draf.id);
      form(draf, baris);
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "Gagal membuka draf.";
      if (!pesan.includes(galatKoneksiCK)) setDrafMuat(undefined);
      setGalat(pesan);
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  function ubah(k: string, patch: Partial<Isian>) {
    setRows((rs) => rs.map((r) => (r.id === k ? { ...r, ...patch } : r)));
  }
  async function kirim(mode: "draf" | AksiDokumen) {
    if (kunci.current) return;
    setGalatBaris({});
    setFotoWajib([]);
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setDialog("");
    let idDrafBaru: string | undefined;
    const barisDokumen = edit ? rows : (isi.data?.baris.map((b) => b.row) ?? []);
    try {
      if (mode === "hapus") {
        await hapusDraf(jenis, id);
        refresh((v) => v + 1);
        arah("");
        if (!so) {
          try {
            await bersihkanFoto(id);
          } catch {
            setGalat("Draf dihapus, tetapi fotonya belum bisa dibersihkan.");
            return;
          }
        }
        setSukses((doc?.nomor ?? nama) + " dihapus.");
        return;
      }
      const hasil =
        mode === "void"
          ? await jalankanCK(so ? "ck_void_opname" : "ck_void_terbuang", {
              id,
              alasan_void: alasanVoid.trim(),
            })
          : await simpan(
              jenis,
              id || undefined,
              edit ? tanggal : doc!.tanggal,
              barisDokumen,
              mode === "draf",
              edit ? catatan : (doc?.catatan ?? ""),
              (item) => map.get(item)?.nama ?? "barang",
              (draf) => { if (draf !== id) idDrafBaru = draf; },
            );
      if (!hasil.id)
        throw Error("Nomor dokumen belum terbaca. Periksa daftar.");
      refresh((v) => v + 1);
      arah(hasil.id);
      const hasilAksi =
        mode === "void"
          ? "dibatalkan."
          : mode === "draf"
            ? "tersimpan sebagai draf."
            : "tersimpan.";
      setSukses([ (hasil.nomor ?? doc?.nomor ?? nama) + " " + hasilAksi,
        ...hasil.peringatan ].join(" "));
    } catch (e) {
      if (e instanceof FotoWajib) {
        setFotoWajib(e.barang);
        return;
      }
      if (idDrafBaru) {
        const query = new URLSearchParams(location.search);
        query.set("id", idDrafBaru);
        history.replaceState(null, "", location.pathname + "?" + query);
        setId(idDrafBaru);
        refresh((v) => v + 1);
      }
      if (
        e instanceof Error &&
        e.cause &&
        typeof e.cause === "object" &&
        "details" in e.cause &&
        typeof e.cause.details === "string"
      ) {
        try {
          const detail = JSON.parse(e.cause.details);
          if (Array.isArray(detail))
            setGalatBaris(
              Object.fromEntries(
                detail
                  .filter(
                    (d) =>
                      typeof d.item_id === "string" && Array.isArray(d.galat),
                  )
                  .map((d) => [
                    d.item_id,
                    d.galat
                      .map((g: { message: string }) => g.message)
                      .join(" "),
                  ]),
              ),
            );
        } catch {
          /* Pesan umum dari database tetap ditampilkan. */
        }
      }
      const pesan = e instanceof Error ? e.message : "Gagal memproses dokumen.";
      const penyebab = e instanceof Error ? e.cause : undefined;
      if (penyebab && typeof penyebab === "object" &&
        "message" in penyebab && penyebab.message === "FOTO_TERBUANG_WAJIB" &&
        "details" in penyebab && typeof penyebab.details === "string") {
        const rincian = ", " + penyebab.details + ", ";
        const barang = barisDokumen.filter((r) => rincian.includes(", " + map.get(r.id)?.nama + ", "));
        if (barang.length) {
          setFotoWajib(barang.map((r) => r.id));
        } else {
          setGalat("Foto wajib untuk " + penyebab.details + ".");
        }
        return;
      }
      setGalat(
        penyebab && typeof penyebab === "object" &&
          "message" in penyebab && penyebab.message === "VOID_HANYA_FINAL"
          ? "Hanya dokumen tersimpan yang bisa di-Void."
          : pesan,
      );
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  const fotoKurang = (edit ? rows : (isi.data?.baris.map((b) => b.row) ?? []))
    .filter((r) => fotoWajib.includes(r.id))
    .map((r) => map.get(r.id)?.nama ?? "barang");
  const error =
    galat ||
    (fotoKurang.length ? "Foto wajib untuk " + fotoKurang.join(", ") + "." : "") ||
    saldoTanggal.galat ||
    docs.galat ||
    katalogData.galat ||
    (id && isi.galat);
  const kolomDaftar = ["Nomor", ...["Tanggal", "Status"].filter((k) => kolomDok.includes(k)), "Aksi"];
  const pesan = error && error.includes(galatKoneksiCK) ? (
    <GalatMuat galat={error} coba={() => {
      if (galat) {
        setGalat("");
        if (drafMuat) void ubahDariDaftar(drafMuat);
      }
      for (const sumber of [docs, katalogData, isi, saldoTanggal]) {
        if (sumber.galat) sumber.muat();
      }
    }} />
  ) : error ? (
    <p
      role="alert"
      className="rounded-lg border border-destructive bg-destructive/10 p-3 text-foreground"
    >
      {error}
    </p>
  ) : sukses ? (
    <p
      role="status"
      className="flex items-center gap-2 rounded-lg bg-success p-3 text-success-foreground"
    >
      <Check size={16} />
      {sukses}
    </p>
  ) : null;
  const dasarDaftar = (docs.data ?? []).filter((d) =>
    d.nomor.toLowerCase().includes(nomor.toLowerCase()) &&
    (!dari || d.tanggal >= dari) && (!akhir || d.tanggal <= akhir),
  );
  if (!id && !edit)
    return (
      <section className={"relative " + daftarLayout}>
        {docs.menyegarkan && !error && <GarisMemuat />}
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className={judul}>{nama}</h1>
            <p className="text-muted-foreground">
              {so
                ? "Riwayat penghitungan fisik barang"
                : "Riwayat pengeluaran barang terbuang"}
            </p>
          </div>
          <Button className={tombolUtamaHP} onClick={() => form()} disabled={sibuk || !katalogData.data}>
            <Plus />
            Buat dokumen
          </Button>
        </header>
        {pesan}
        <BilahFilter
          label="Pencarian dan filter dokumen"
          cari={
            <Input
              className="h-8 w-40 max-w-full lg:w-56"
              aria-label="Cari nomor"
              placeholder="Cari nomor…"
              value={nomor}
              onChange={(e) => cariNomor(e.target.value)}
            />
          }
          filter={
            <>
              <RentangTanggal semuaTanggal
                nilai={[dari, akhir]}
                ubah={(a, b) => {
                  setDari(a);
                  setAkhir(b);
                }}
              />
              <FilterStatus
                label="Status"
                statusBaris={dasarDaftar.map((d) => d.status)}
                values={["Draf", "Tersimpan", "Void"]}
                selected={status}
                onChange={setStatus}
              />
            </>
          }
          kolom={
            <ProductFilter
              columns
              label="Kolom"
              values={["Tanggal", "Status"]}
              selected={kolomDok}
              onChange={setKolomDok}
            />
          }
        />
        {dari && akhir && dari > akhir ? (
          <p role="alert">Periksa urutan tanggal.</p>
        ) : docs.data ? (
          <Tabel
            periode={dari + "/" + akhir}
            rapat
            kolom={kolomDaftar}
            baris={dasarDaftar
              .filter((d) => !status.length || status.includes(d.status))
              .map((d) => ({
                id: d.id,
                sel: [
                  d.status === "Void" ? (
                    <a key="nomor" className="underline" href={"?id=" + d.id}>
                      {d.nomor}
                    </a>
                  ) : (
                    d.nomor
                  ),
                  ...(kolomDok.includes("Tanggal")
                    ? [tanggalTabel(d.tanggal)]
                    : []),
                  ...(kolomDok.includes("Status")
                    ? [<StatusDokumen key="s" nilai={d.status} />]
                    : []),
                  d.status !== "Void" && (
                    <Aksi
                      key="aksi"
                      nama={d.nomor}
                      pilihan={[
                        { label: "Lihat detail", href: "?id=" + d.id },
                        ...(d.status === "Draf"
                          ? [
                              { label: "Hapus", buka: () => aksi("hapus", d) },
                              { label: "Ubah", buka: () => void ubahDariDaftar(d) },
                              { label: "Simpan Final", buka: () => aksi("final", d) },
                            ]
                          : [{ label: "Void", buka: () => aksi("void", d) }]),
                      ]}
                    />
                  ),
                ],
              }))}
          />
        ) : (
          !error && <KerangkaMuat kolom={kolomDaftar} garis={false} />
        )}
      </section>
    );
  const list = "/central-kitchen/stok-" + jenis + "/";
  const kembali =
    edit && id ? (
      <Kembali
        href={
          list +
          "?id=" +
          encodeURIComponent(id) +
          (asalStok ? "&stok=" + encodeURIComponent(asalStok) : "")
        }
        asal={"Detail " + nama}
        buka={() => {
          setEdit(false);
          setGalat("");
          setGalatBaris({});
          setFotoWajib([]);
          setSukses("");
        }}
      />
    ) : asalStok ? (
      <Kembali
        href={
          "/central-kitchen/daftar-stok/?stok=" + encodeURIComponent(asalStok)
        }
        asal="Detail Stok"
      />
    ) : (
      <Kembali href={list} asal={nama} buka={() => arah("")} />
    );
  if (id && (!docs.data || !isi.data || !katalogData.data || !doc))
    return (
      <section className={kartu}>
        <KepalaDetail kembali={kembali} judul={nama} />
        {pesan || (docs.data && !doc ? <p role="status">Dokumen tidak ditemukan.</p> : (
          <KerangkaMuat kolom={so
            ? ["Barang", "Stok Sistem", "Stok Fisik", "Selisih saat hitung", "Telat Input", "Total", "Catatan"]
            : ["Barang", "Stok Tersedia", "Jumlah", "Satuan", "Alasan", "Catatan", "Foto"]} />
        ))}
      </section>
    );
  const active = items.filter((b) => b.bolehPilih),
    chosen = new Set(pilih);
  const hasil = active.filter(
    (b) =>
      (b.nama + " " + b.sku).toLowerCase().includes(q.toLowerCase()) &&
      (!kategori.length || kategori.includes(b.kategori)),
  );
  function namaBarang(n: string, galat?: string) {
    return (
      <div className="w-28 lg:w-52">
        <TeksSel className="block font-semibold">{n}</TeksSel>
        {galat && (
          <p className="mt-1 border-l-2 border-destructive pl-2 text-xs whitespace-normal wrap-anywhere">{galat}</p>
        )}
      </div>
    );
  }

  return (
    <section className={"relative " + formLayout}>
      {edit && katalogData.menyegarkan && <GarisMemuat />}
      <KepalaDetail kembali={kembali} judul={nama} status={doc?.status ?? "Draf"}
        identitas={doc?.nomor || nomorOtomatis} />
      {pesan}
      <Card className={kartu}>
        <h2 className="text-base font-semibold">Informasi dokumen</h2>
        <FieldSet>
          <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field className="min-w-0">
              <FieldLabel htmlFor="tanggal">Tanggal</FieldLabel>
              <PilihTanggal id="tanggal" disabled={!edit}
                nilai={edit ? tanggal : doc!.tanggal} ubah={setTanggal} />
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor="nomor">Nomor dokumen</FieldLabel>
              <Input
                id="nomor"
                disabled
                value={doc?.nomor ?? "Otomatis saat disimpan"}
              />
            </Field>
            <Field className="min-w-0">
              <span className="font-medium">Status</span>
              <div>
                <StatusDokumen nilai={doc?.status ?? "Draf"} />
                {doc && "otomatis_sistem" in doc && doc.otomatis_sistem === true && (
                  <span className="ml-2 text-sm text-muted-foreground">Penyesuaian otomatis</span>
                )}
              </div>
            </Field>
          </FieldGroup>
        </FieldSet>
      </Card>
      {edit ? (
        <>
          <Card className={kartu}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Rincian Barang</h2>
              <Button
                variant="outline"
                onClick={() => {
                  setPilih(rows.map((r) => r.id));
                  setQ("");
                  setKategori([]);
                  katalogData.segarkan();
                  setDialog("barang");
                }}
              >
                <Plus className="size-4" />
                Atur Barang
              </Button>
            </div>
            <Tabel
              pagerAktif={false}
              nama="Rincian Barang"
              kolom={
                so
                  ? [
                      "Barang",
                      "Stok Sistem",
                      "Stok Fisik",
                      "Selisih",
                      "Catatan",
                      "Aksi",
                    ]
                  : [
                      "Barang",
                      "Stok Tersedia",
                      "Jumlah",
                      "Satuan",
                      "Alasan",
                      "Foto",
                      "Aksi",
                    ]
              }
              baris={rows.map((r) => {
                const b = map.get(r.id);
                if (!b)
                  return {
                    id: r.id,
                    sel: [
                      "Barang tidak tersedia.",
                      "—",
                      "—",
                      "—",
                      "—",
                      ...(!so ? ["—"] : []),
                      <Button
                        key="hapus"
                        variant="ghost"
                        size="icon"
                        aria-label="Hapus barang tidak tersedia"
                        onClick={() =>
                          setRows((rs) => rs.filter((x) => x.id !== r.id))
                        }
                      >
                        <Trash2 className="text-destructive" />
                      </Button>,
                    ],
                  };
                const sistem = saldoTanggal.data
                  ? (saldoTanggal.data.get(r.id) ?? 0)
                  : null;
                const qty = (n: number | null) =>
                  n === null ? "…" : angka(n) + " " + b.dasar;
                const hapus = (
                  <Button
                    key="hapus"
                    variant="ghost"
                    size="icon"
                    aria-label={"Hapus " + b.nama}
                    onClick={() =>
                      setRows((rs) => rs.filter((x) => x.id !== r.id))
                    }
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                );
                const namaSel = namaBarang(b.nama, galatBaris[r.id]);
                const cat = (
                  <Input
                    key="catatan"
                    aria-label={"Catatan " + b.nama}
                    className={"min-w-32 " + latarIsian}
                    value={r.catatan}
                    onChange={(e) => ubah(r.id, { catatan: e.target.value })}
                  />
                );
                if (so) {
                  let total = null,
                    invalid = false;
                  try {
                    total = fisik(r, b);
                  } catch {
                    invalid = true;
                  }
                  return {
                    id: r.id,
                    sel: [
                      namaSel,
                      qty(sistem),
                      <div key="fisik" className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                        {b.satuan.map((s) => (
                          <label
                            key={s.nama}
                            className="flex items-center gap-1"
                          >
                            <InputAngka
                              aria-label={s.nama}
                              className={"w-20 " + latarIsian}
                              value={r.rincian[s.nama] ?? ""}
                              ubah={(nilai) =>
                                ubah(r.id, {
                                  rincian: {
                                    ...r.rincian,
                                    [s.nama]: nilai,
                                  },
                                })
                              }
                            />
                            {s.nama}
                          </label>
                        ))}
                        </div>
                        <output>
                          {invalid
                            ? "Periksa jumlah."
                            : total === null
                              ? null
                              : Object.entries(r.rincian).some(([u, v]) => u !== b.dasar && v.trim())
                                ? "= " + qty(total)
                                : null}
                        </output>
                      </div>,
                      sistem !== null && total !== null
                        ? qty(total - sistem)
                        : "—",
                      cat,
                      hapus,
                    ],
                  };
                }
                let dasar = "";
                try {
                  const n = parseNonNegativeNumber(r.qty);
                  if (n !== undefined && r.satuan !== b.dasar)
                    dasar = "= " + qty(toBase(units(b), n, r.satuan));
                } catch {
                  dasar = "Periksa jumlah dan satuan.";
                }
                return {
                  id: r.id,
                  sel: [
                    namaSel,
                    qty(sistem),
                    <div key="jumlah">
                      <InputAngka
                        aria-label="Jumlah"
                        className={"w-24 " + latarIsian}
                        value={r.qty}
                        ubah={(nilai) =>
                          ubah(r.id, { qty: nilai })
                        }
                      />
                      {dasar && <output className="block" aria-label="Jumlah dasar">{dasar}</output>}
                    </div>,
                    <Pilihan
                      key="satuan"
                      label="Satuan"
                      className={pilihanSatuan}
                      opsi={b.satuan.map((s) => ({ label: s.nama, value: s.nama }))}
                      placeholder="Pilih satuan"
                      value={r.satuan}
                      ubah={(satuan) => ubah(r.id, { satuan })}
                    />,
                    <Pilihan
                      key="alasan"
                      label="Alasan"
                      opsi={alasan.map((label) => ({ label, value: label }))}
                      placeholder="Pilih alasan"
                      value={r.alasan}
                      ubah={(alasan) => ubah(r.id, { alasan })}
                    />,
                    <FotoTerbuang
                      key="foto"
                      nama={b.nama}
                      file={r.fotoBaru}
                      path={r.fotoPath}
                      sibuk={sibuk}
                      pilih={(fotoBaru) => {
                        ubah(r.id, { fotoBaru });
                        if (fotoBaru) setFotoWajib((kurang) => kurang.filter((id) => id !== r.id));
                      }}
                    />,
                    hapus,
                  ],
                };
              })}
            />
          </Card>
          <KartuCatatan nilai={catatan} ubah={setCatatan} />
          <Ringkasan jumlah={rows.length}>
            <Button
              variant="outline"
              disabled={sibuk}
              onClick={() => kirim("draf")}
            >
              Simpan Draf
            </Button>
            <Button className={tombolUtamaHP} disabled={sibuk} onClick={() => setDialog("final")}>
              Simpan Final
            </Button>
          </Ringkasan>
        </>
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Detail barang</h2>
            <label>
              Cari barang
              <Input
                className={latarIsian}
                value={qDetail}
                onChange={(e) => cariDetail(e.target.value)}
              />
            </label>
            <Tabel
              pagerAktif={false}
              kolom={
                so
                  ? [
                      "Barang",
                      "Stok Sistem",
                      "Stok Fisik",
                      "Selisih saat hitung",
                      "Telat Input",
                      "Total",
                      "Catatan",
                    ]
                  : [
                      "Barang",
                      "Stok Tersedia",
                      "Jumlah",
                      "Satuan",
                      "Alasan",
                      "Catatan",
                      "Foto",
                    ]
              }
              baris={(isi.data?.baris ?? []).flatMap(
                ({ row: r, total, sistem, selisih, telat, jumlahDokumen, awal }) => {
                  const b = map.get(r.id),
                    n = b?.nama ?? "Barang terhapus",
                    dasar = b?.dasar ?? "";
                  if (!n.toLowerCase().includes(qDetail.toLowerCase()))
                    return [];
                  const qty = (v: number | null) =>
                    v == null ? "—" : angka(v) + " " + dasar;
                  const namaSel = namaBarang(n, galatBaris[r.id]);
                  const satuanFisik = [
                    ...new Set([
                      ...(b?.satuan.map((s) => s.nama) ?? []),
                      ...Object.keys(r.rincian),
                    ]),
                  ];
                  return [
                    {
                      id: r.id,
                      sel: so
                        ? [
                            <div key="barang">
                              {namaSel}
                              {selisih !== null && <span className="block text-xs text-muted-foreground">
                                Telat input · {angka(jumlahDokumen)} dokumen
                              </span>}
                            </div>,
                            qty(sistem),
                            <div key="fisik" className="flex items-center gap-2">
                              <div className="flex items-center gap-2">
                              {satuanFisik.map((u) => (
                                <div key={u} className="flex items-center gap-1">
                                  <NilaiTersimpan label={u + " · " + n} nilai={r.rincian[u] ?? ""} />
                                  <span>{u}</span>
                                </div>
                              ))}
                              </div>
                              {total !== null &&
                                Object.entries(r.rincian).some(([u, v]) => u !== dasar && v.trim()) &&
                                  <span>= {qty(total)}</span>}
                            </div>,
                            awal ? "Awal · " + qty(selisih) : qty(selisih),
                            qty(telat),
                            qty(
                              selisih == null
                                ? null
                                : (awal ? 0 : selisih) + telat,
                            ),
                            <NilaiTersimpan key="catatan" label={"Catatan " + n} nilai={r.catatan} />,
                          ]
                        : [
                            namaSel,
                            qty(
                              sistem ??
                                (saldoTanggal.data && tanggalSaldo
                                  ? (saldoTanggal.data.get(r.id) ?? 0)
                                  : null),
                            ),
                            <div key="jumlah" className="flex items-center gap-2">
                              <NilaiTersimpan label={"Jumlah " + n} nilai={r.qty} />
                              {dasar && r.satuan !== dasar && total != null && <span>= {qty(total)}</span>}
                            </div>,
                            <SatuanTersimpan key="satuan" nilai={r.satuan} />,
                            <NilaiTersimpan key="alasan" label={"Alasan " + n} nilai={r.alasan} />,
                            <NilaiTersimpan key="catatan" label={"Catatan " + n} nilai={r.catatan} />,
                            <FotoTerbuang key="foto" nama={n} path={r.fotoPath} />,
                          ],
                    },
                  ];
                },
              )}
            />
          </Card>
          <Card className={kartu}>
            <RiwayatStatus baris={isi.data?.riwayat ?? []} />
          </Card>
          <KartuCatatan nilai={doc!.catatan ?? ""} />
          <Ringkasan jumlah={isi.data?.baris.length ?? 0}>
            {doc?.status === "Tersimpan" && (
              <Button
                variant="outline"
                className="border-destructive text-foreground"
                disabled={sibuk}
                onClick={() => aksi("void")}
              >
                Void
              </Button>
            )}
            {doc?.status === "Draf" && (
              <>
                <Button
                  variant="outline"
                  className="border-destructive text-foreground"
                  disabled={sibuk}
                  onClick={() => aksi("hapus")}
                >
                  Hapus
                </Button>
                <Button
                  variant="outline"
                  disabled={sibuk}
                  onClick={() => form()}
                >
                  Ubah
                </Button>
                <Button className={tombolUtamaHP + " max-md:col-start-2"} disabled={sibuk} onClick={() => aksi("final")}>
                  Simpan Final
                </Button>
              </>
            )}
          </Ringkasan>
        </>
      )}
      <Dialog
        open={dialog === "barang"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-w-[min(calc(100%-2rem),72rem)]">
          <DialogHeader className="shrink-0">
            <DialogTitle>Atur Barang</DialogTitle>
            <DialogDescription>
              Pilih barang yang akan dicatat.
            </DialogDescription>
          </DialogHeader>
          <div className="flex shrink-0 flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 basis-40">
              Cari nama atau SKU
              <Input
                className="h-8"
                placeholder="Cari nama atau SKU"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <ProductFilter
              label="Kategori"
              values={[...new Set(active.map((b) => b.kategori))]}
              selected={kategori}
              onChange={setKategori}
            />
            {so && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setPilih([
                    ...new Set([
                      ...pilih,
                      ...active
                        .filter((b) => b.jenis === "bahan")
                        .map((b) => b.id),
                    ]),
                  ])
                }
              >
                Pilih semua bahan
              </Button>
            )}
          </div>
          <div className="flex min-h-0 min-w-0 flex-col [&>div]:flex">
            <Tabel
              nama="Pilihan barang"
              pagerAktif={false}
              pilihSemua={
                <input
                  aria-label="Pilih semua hasil"
                  type="checkbox"
                  checked={
                    hasil.length > 0 && hasil.every((b) => chosen.has(b.id))
                  }
                  onChange={(e) =>
                    setPilih(
                      e.target.checked
                        ? [...new Set([...pilih, ...hasil.map((b) => b.id)])]
                        : pilih.filter((id) => !hasil.some((b) => b.id === id)),
                    )
                  }
                />
              }
              kolom={[
                "Pilih",
                "Nama",
                "SKU",
                "Kategori",
                "Satuan",
                "Jenis",
                so ? "Stok Sistem" : "Stok Tersedia",
              ]}
              baris={hasil.map((b) => ({
                id: b.id,
                sel: [
                  <input
                    key="centang"
                    type="checkbox"
                    aria-label={b.nama + " " + b.sku}
                    checked={chosen.has(b.id)}
                    onChange={(e) =>
                      setPilih(
                        e.target.checked
                          ? [...pilih, b.id]
                          : pilih.filter((id) => id !== b.id),
                      )
                    }
                  />,
                  <TeksSel key="nama" className="min-w-28">{b.nama}</TeksSel>,
                  b.sku,
                  b.kategori,
                  b.satuan.map((s) => s.nama).join(", "),
                  b.jenis === "produk" ? "Produk" : "Bahan",
                  saldoTanggal.data
                    ? angka(saldoTanggal.data.get(b.id) ?? 0) + " " + b.dasar
                    : "…",
                ],
              }))}
            />
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t pt-3">
            <p className="mr-auto">{angka(pilih.length)} dipilih</p>
            <Button variant="outline" onClick={() => setDialog("")}>
              Batal
            </Button>
            <Button
              onClick={() => {
                const berikut = pilih.flatMap((k) => {
                  const lama = rows.find((r) => r.id === k);
                  if (lama) return [lama];
                  const barang = map.get(k);
                  return barang?.bolehPilih ? [baru(barang)] : [];
                });
                setRows(berikut);
                setDialog("");
                setGalat(berikut.length < pilih.length ? "Sebagian barang yang dipilih sudah tidak tersedia." : "");
              }}
            >
              Terapkan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={dialog === "final" || dialog === "void" || dialog === "hapus"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dialog === "void"
                ? "Void dokumen"
                : dialog === "hapus"
                  ? "Hapus draf?"
                  : "Simpan final?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialog === "void"
                ? "Pembatalan disimpan di riwayat dokumen."
                : dialog === "hapus"
                  ? `Draf ${doc?.nomor} akan dihapus permanen. Nomornya tidak akan dipakai ulang.`
                  : "Dokumen final memperbarui saldo stok."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {menungguDraf
            ? <p role="status" className="text-sm">Memuat isi draf…</p>
            : cekTelat && <InfoTelatInput hasil={infoTelat} />}
          {dialog === "void" && (
            <Field>
              <FieldLabel htmlFor="alasan-void">Alasan Void</FieldLabel>
              <Textarea
                id="alasan-void"
                className={"min-h-30 " + latarIsian}
                rows={4}
                value={alasanVoid}
                onChange={(e) => isiAlasan(e.target.value)}
              />
            </Field>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={sibuk || (dialog === "void" && !alasanVoid.trim()) ||
                (cekTelat && (menungguDraf || infoTelat.menyegarkan || !!infoTelat.galat))}
              onClick={() => {
                if (dialog === "void" || dialog === "hapus" || dialog === "final")
                  void kirim(dialog);
              }}
            >
              {dialog === "void"
                ? "Void dokumen"
                : dialog === "hapus"
                  ? "Ya, hapus"
                  : "Ya, simpan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
