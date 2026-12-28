"use client";

import { useMemo, useState, type FormEvent } from "react";
import { LockKeyhole, Plus, Trash2 } from "lucide-react";
import { formatNumber, labelOutlet, type JadwalOpname } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Switch } from "@ssn/ui/components/switch";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { maksNama, panjangNama, pesanBatasNama } from "../../central-kitchen/bahan-baku/batas-nama";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { AngkaBilah } from "../../central-kitchen/_bersama/angka-bilah";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Status as LencanaStatus } from "../../central-kitchen/_bersama/status";
import { Isian, KembaliInduk, PesanInduk, kartu, periksaForm } from "../../central-kitchen/_bersama/induk";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import {
  cariSatuanCocok,
  formatRupiahOutlet,
  type DataBahanOutlet,
  type MuatanSimpanBahan,
  type OutletBahan,
  type PilihanCkItem,
  type StatusBahan,
  type SumberBahan,
} from "../_bersama/data-bahan";
import { Frekuensi, bacaJadwal } from "./jadwal";
import { PilihBarangCk } from "./pilih-barang-ck";

type BarisSatuanForm = {
  key: string;
  id?: string;
  satuan: string;
  faktor: string;
  sku: string;
  harga: string;
  status: StatusBahan;
};

const satuanBaru = (satuan = "", faktor = "1"): BarisSatuanForm => ({
  key: crypto.randomUUID(),
  satuan,
  faktor,
  sku: "",
  harga: "",
  status: "aktif",
});

export function FormBahanOutlet({
  bahan,
  outletAktif,
  outletList,
  daftarCk,
  bolehUbah,
  bolehHapus,
  sibuk,
  hapusSibuk,
  galatServer,
  kembali,
  simpan,
  mintaHapus,
}: {
  bahan: DataBahanOutlet | null;
  outletAktif: string;
  outletList: { outlet_id: string; outlet_nama: string }[];
  daftarCk: PilihanCkItem[];
  bolehUbah: boolean;
  bolehHapus: boolean;
  sibuk: boolean;
  hapusSibuk: boolean;
  galatServer: string;
  kembali: () => void;
  simpan: (muatan: MuatanSimpanBahan) => Promise<void>;
  mintaHapus?: (bahan: DataBahanOutlet) => void;
}) {
  const { batal, dialog } = useBatalUbah();
  const [nama, setNama] = useState(bahan?.nama ?? "");
  const [sku, setSku] = useState(bahan?.sku ?? "");
  const [status, setStatus] = useState<StatusBahan>(bahan?.status ?? "aktif");
  const [monitor, setMonitor] = useState(bahan?.monitor ?? false);
  const [minStok, setMinStok] = useState(String(bahan?.min_stok ?? 0));
  const [frekuensi, setFrekuensi] = useState<JadwalOpname | null>(() => bacaJadwal(bahan?.frekuensi_opname));
  const [sumber, setSumber] = useState<SumberBahan>(bahan?.sumber ?? "Supplier luar");
  const [ckTerpilih, setCkTerpilih] = useState<PilihanCkItem | null>(() => {
    if (!bahan?.tautan_ck_item_id) return null;
    const cocok = daftarCk.find((c) => c.jenis_item === bahan.tautan_ck_jenis && c.item_id === bahan.tautan_ck_item_id);
    if (cocok) return cocok;
    if (!bahan.tautan_ck) return null;
    return { ...bahan.tautan_ck, dipakai_oleh_id: bahan.id, dipakai_oleh_nama: bahan.nama, dipakai_oleh_status: bahan.status };
  });
  const [units, setUnits] = useState<BarisSatuanForm[]>(() =>
    bahan?.satuan.length
      ? bahan.satuan.map((u) => ({
          key: u.id ?? crypto.randomUUID(),
          id: u.id,
          satuan: u.satuan,
          faktor: String(u.konversi_ke_dasar),
          sku: u.sku ?? "",
          harga: u.harga_beli != null ? String(u.harga_beli) : "",
          status: u.status,
        }))
      : [satuanBaru("", "1")],
  );
  const [outletState, setOutletState] = useState<OutletBahan[]>(() => {
    const peta = new Map((bahan?.outlet ?? []).map((o) => [o.outlet_id, o]));
    return outletList.map((o) => peta.get(o.outlet_id) ?? {
      outlet_id: o.outlet_id,
      outlet_nama: o.outlet_nama,
      berlaku: true,
      min_stok: null,
      harga_modal_awal: null,
      saldo: 0,
      harga_modal: null,
      modal_awal_terkunci: false,
    });
  });
  const [periksaCk, setPeriksaCk] = useState(false);
  const [error, setError] = useState("");
  const [berubah, setBerubah] = useState(false);

  const jumlahKarakter = panjangNama(nama);
  const namaKepanjangan = jumlahKarakter > maksNama && nama.trim() !== bahan?.nama;
  const satuanDasar = units[0]?.satuan.trim() || "dasar";
  const dariCk = sumber === "CK";
  const ckTidakDijual = Boolean(dariCk && ckTerpilih && !ckTerpilih.satuan);
  const ckSamaDenganLama = Boolean(
    bahan?.tautan_ck_item_id && ckTerpilih
    && ckTerpilih.jenis_item === bahan.tautan_ck_jenis
    && ckTerpilih.item_id === bahan.tautan_ck_item_id,
  );
  const satuanCkCocok = ckTerpilih?.satuan ? cariSatuanCocok(units, ckTerpilih.satuan) : undefined;
  const faktorCk = Number(satuanCkCocok?.faktor ?? 0);
  const modalOutlet = (bahan?.outlet ?? [])
    .filter((o) => o.berlaku && (outletAktif === "semua" || o.outlet_id === outletAktif))
    .map((o) => o.harga_modal);
  const hargaModalDasar = modalOutlet[0] ?? null;
  const modalBerbeda = modalOutlet.some((modal) => modal !== hargaModalDasar);
  const semuaBerlaku = useMemo(() => outletState.length > 0 && outletState.every((o) => o.berlaku), [outletState]);

  const masalahCk = !dariCk ? ""
    : !ckTerpilih ? "Pilih barang CK sebelum menyimpan."
    : ckTerpilih.dipakai_oleh_id && ckTerpilih.dipakai_oleh_id !== bahan?.id
      ? `Barang CK sudah dipakai ${ckTerpilih.dipakai_oleh_nama}. Pilih barang lain.`
    : ckTidakDijual
      ? (ckSamaDenganLama ? "" : "Barang CK tidak lagi dijual. Pilih barang CK lain.")
    : !satuanCkCocok
      ? `Satuan ${ckTerpilih.satuan} belum ada di bahan ini. Tambahkan di tabel Satuan bahan atau pilih barang CK lain.`
    : "";

  const keluar = () => batal(bolehUbah && berubah, kembali);
  useJejakDetail(bahan ? bahan.nama : "Buat bahan baku", keluar);

  function ubahUnit(index: number, perubahan: Partial<BarisSatuanForm>) {
    if (!bolehUbah) return;
    setBerubah(true);
    setUnits((lama) => lama.map((u, i) => (i === index ? { ...u, ...perubahan } : u)));
  }

  function ubahOutlet(outletId: string, perubahan: Partial<OutletBahan>) {
    if (!bolehUbah) return;
    setBerubah(true);
    setOutletState((lama) => lama.map((o) => (o.outlet_id === outletId ? { ...o, ...perubahan } : o)));
  }

  function ubahSemuaOutlet(aktif: boolean) {
    if (!bolehUbah) return;
    if (!aktif && outletState.some((o) => o.berlaku && o.saldo !== 0)) {
      setError("Semua outlet hanya bisa dilepas saat seluruh stok 0.");
      return;
    }
    setBerubah(true);
    setError("");
    setOutletState((lama) => lama.map((o) => (aktif
      ? { ...o, berlaku: true }
      : { ...o, berlaku: false, min_stok: null, harga_modal_awal: null })));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah || sibuk || hapusSibuk) return;
    setPeriksaCk(true);
    if (masalahCk) {
      setError("");
      document.getElementById("sumber-bahan")?.scrollIntoView({ block: "center" });
      return;
    }
    const masalah = periksaForm(event.currentTarget);
    if (masalah) {
      setError(masalah);
      return;
    }
    if (namaKepanjangan) {
      setError(pesanBatasNama);
      return;
    }
    if (!nama.trim() || !sku.trim()) {
      setError("Nama bahan dan SKU bahan wajib diisi.");
      return;
    }
    if (!units[0]?.satuan.trim()) {
      setError("Satuan dasar wajib diisi.");
      return;
    }
    if (units.some((u, i) => !u.satuan.trim() || (i > 0 && !(Number(u.faktor) > 0)))) {
      setError("Lengkapi nama satuan dan konversinya.");
      return;
    }
    setError("");
    await simpan({
      id: bahan?.id,
      sku: sku.trim(),
      nama: nama.trim(),
      status,
      monitor,
      min_stok: Number(minStok || 0),
      frekuensi_opname: frekuensi,
      sumber,
      tautan_ck_jenis: dariCk ? ckTerpilih?.jenis_item ?? null : null,
      tautan_ck_item_id: dariCk ? ckTerpilih?.item_id ?? null : null,
      satuan: units.map((u, i) => ({
        id: u.id,
        satuan: u.satuan.trim(),
        konversi_ke_dasar: i === 0 ? 1 : Number(u.faktor),
        sku: u.sku.trim() || null,
        harga_beli: u.harga !== "" ? Number(u.harga) : null,
        status: u.status,
      })),
      outlet: outletState.map((o) => ({
        outlet_id: o.outlet_id,
        berlaku: o.berlaku,
        min_stok: o.berlaku ? o.min_stok : null,
        ...(o.modal_awal_terkunci ? {} : { harga_modal_awal: o.berlaku ? o.harga_modal_awal : null }),
      })),
    });
  }

  const labelStatus = status === "aktif" ? "Aktif" : "Nonaktif";
  const pesanGalat = error || galatServer;

  return (
    <section className={formHalaman}>
      <KepalaDetail
        judul="Bahan Baku"
        status={labelStatus}
        identitas={bahan ? `${bahan.sku} · ${bahan.nama}` : "Data baru"}
        kembali={<KembaliInduk judul="Bahan Baku" href="/outlet/bahan-baku/" kembali={keluar} />}
      />
      {pesanGalat && <PesanInduk gagal>{pesanGalat}</PesanInduk>}
      <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-1 flex-col gap-4">
        <Card className={kartu}>
          <h2 className="text-base font-semibold">{bahan ? "Ubah" : "Buat"} bahan baku</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-1">
              <Isian label="Nama bahan">
                <Input
                  name="nama"
                  value={nama}
                  required
                  disabled={!bolehUbah}
                  aria-invalid={namaKepanjangan}
                  onChange={(e) => { setNama(e.target.value); setBerubah(true); }}
                />
              </Isian>
              <p className="text-sm text-muted-foreground">
                {jumlahKarakter}/{maksNama}{namaKepanjangan && " · " + pesanBatasNama}
              </p>
            </div>
            <Isian label="SKU bahan">
              <Input
                name="sku"
                value={sku}
                required
                disabled={!bolehUbah}
                onChange={(e) => { setSku(e.target.value); setBerubah(true); }}
              />
            </Isian>
            <div className="min-w-0 space-y-1.5">
              <p className="text-sm font-medium">Status</p>
              <div className="flex h-9 items-center gap-2">
                <Switch
                  aria-label="Status bahan"
                  checked={status === "aktif"}
                  disabled={!bolehUbah}
                  onCheckedChange={(aktif) => { setStatus(aktif ? "aktif" : "nonaktif"); setBerubah(true); }}
                />
                <LencanaStatus nilai={labelStatus} />
              </div>
            </div>
          </div>
        </Card>

        <Card className={kartu}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Satuan bahan</h2>
              <p className="text-sm text-muted-foreground">Maksimal 3 satuan. Satuan dasar selalu berada di baris pertama.</p>
            </div>
            {bolehUbah && units.length < 3 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => { setBerubah(true); setUnits((lama) => [...lama, satuanBaru("", "")]); }}
              >
                <Plus className="size-4" aria-hidden="true" />
                Tambah satuan
              </Button>
            )}
          </div>
          <div className="mt-4 min-w-0 overflow-hidden rounded-lg border">
            <Table aria-label="Satuan bahan" className="bg-background [&_input]:text-ellipsis">
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead className="sticky left-0 z-10 w-full bg-muted">Nama satuan</TableHead>
                  <TableHead angka>Konversi ke {satuanDasar}</TableHead>
                  <TableHead>SKU satuan</TableHead>
                  <TableHead angka>Harga beli (Rp)</TableHead>
                  <TableHead angka>Harga modal (Rp)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead><span className="sr-only">Aksi</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {units.map((u, index) => {
                  const dasar = index === 0;
                  const terkunciCk = Boolean(
                    dariCk && ckTerpilih?.satuan && u.satuan.trim().toLowerCase() === ckTerpilih.satuan.trim().toLowerCase(),
                  );
                  const terkunciNama = !bolehUbah || (dasar && Boolean(bahan)) || terkunciCk;
                  const terkunciHapus = dasar || terkunciCk;
                  const faktor = dasar ? 1 : Number(u.faktor);
                  const hargaModalSatuan = hargaModalDasar != null && faktor > 0 ? hargaModalDasar * faktor : null;
                  return (
                    <TableRow key={u.key} className={dasar ? "bg-muted" : undefined}>
                      <TableCell className={`sticky left-0 z-10 min-w-44 ${dasar ? "bg-muted" : "bg-background"}`}>
                        <div className="relative max-w-90">
                          <Input
                            aria-label={dasar ? "Satuan dasar" : `Nama satuan ${index + 1}`}
                            className={`${latarIsian} ${dasar ? "pr-22" : ""}`}
                            required
                            disabled={terkunciNama}
                            value={u.satuan}
                            onChange={(e) => ubahUnit(index, { satuan: e.target.value })}
                          />
                          {dasar && (
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 whitespace-nowrap text-xs text-muted-foreground">
                              · satuan dasar
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell angka className="min-w-28 [&_input]:text-right">
                        <Angka
                          aria-label={`Konversi satuan ${index + 1}`}
                          wajib
                          positif
                          desimal={3}
                          disabled={!bolehUbah || dasar}
                          value={dasar ? "1" : u.faktor}
                          ubah={(v) => ubahUnit(index, { faktor: v })}
                        />
                      </TableCell>
                      <TableCell className="min-w-28">
                        <Input
                          aria-label={`SKU satuan ${index + 1}`}
                          className={latarIsian}
                          disabled={!bolehUbah}
                          placeholder="Opsional"
                          value={u.sku}
                          onChange={(e) => ubahUnit(index, { sku: e.target.value })}
                        />
                      </TableCell>
                      <TableCell angka className="min-w-32 [&_input]:text-right">
                        {bolehUbah ? (
                          <Angka
                            uang
                            placeholder="0"
                            value={u.harga}
                            ubah={(v) => ubahUnit(index, { harga: v })}
                          />
                        ) : (
                          <TeksSel>{u.harga ? formatRupiahOutlet(Number(u.harga)) : "—"}</TeksSel>
                        )}
                      </TableCell>
                      <TableCell angka>
                        <div className="flex h-9 items-center justify-end tabular-nums">
                          <TeksSel>{modalBerbeda ? "Beda per outlet" : formatRupiahOutlet(hargaModalSatuan)}</TeksSel>
                        </div>
                      </TableCell>
                      <TableCell><LencanaStatus nilai={u.status === "aktif" ? "Aktif" : "Nonaktif"} /></TableCell>
                      <TableCell className="text-right">
                        {terkunciHapus ? (
                          <span
                            role="img"
                            aria-label={dasar ? "Satuan dasar tidak bisa dihapus" : "Satuan tertaut ke barang CK tidak bisa dihapus"}
                            title={dasar ? "Satuan dasar tidak bisa dihapus" : "Satuan tertaut ke barang CK tidak bisa dihapus"}
                            className="inline-flex size-9 items-center justify-center text-muted-foreground"
                          >
                            <LockKeyhole className="size-4" aria-hidden="true" />
                          </span>
                        ) : bolehUbah ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label={`Hapus satuan ${index + 1}`}
                            onClick={() => {
                              setBerubah(true);
                              setUnits((lama) => lama.filter((_, i) => i !== index));
                            }}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card className={kartu}>
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:gap-x-10">
            <h2 className="text-base font-semibold md:pt-6">Persediaan umum</h2>
            <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-1">
              <p className="text-sm font-medium">Monitor</p>
              <div className="flex h-9 items-center">
                <Switch
                  aria-label="Monitor"
                  checked={monitor}
                  disabled={!bolehUbah}
                  onCheckedChange={(aktif) => { setMonitor(aktif); setBerubah(true); }}
                />
              </div>
            </div>
            {monitor && (
              <>
                <div className="w-44 [&_input]:h-9">
                  <Isian label={`Stok minimum (${satuanDasar})`}>
                    <Angka
                      desimal={3}
                      wajib
                      disabled={!bolehUbah}
                      value={minStok}
                      ubah={(v) => { setMinStok(v); setBerubah(true); }}
                    />
                  </Isian>
                </div>
                <Frekuensi
                  nilai={frekuensi}
                  disabled={!bolehUbah}
                  ubah={(jadwal) => { setFrekuensi(jadwal); setBerubah(true); }}
                />
              </>
            )}
          </div>
        </Card>

        <Card className={kartu}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Berlaku di outlet</h2>
              <p className="text-sm text-muted-foreground">Outlet dengan stok bukan 0 tidak bisa dilepas.</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch
                aria-label="Semua outlet"
                checked={semuaBerlaku}
                disabled={!bolehUbah}
                onCheckedChange={ubahSemuaOutlet}
              />
              Semua outlet
            </label>
          </div>
          <div className="mt-4 overflow-x-auto rounded-lg border">
            <Table aria-label="Pengaturan outlet" className={monitor ? "min-w-[820px]" : "min-w-[660px]"}>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead className="sticky left-0 z-10 bg-muted">Outlet</TableHead>
                  <TableHead>Berlaku</TableHead>
                  <TableHead angka>Stok sekarang</TableHead>
                  {monitor && <TableHead angka>Stok minimum</TableHead>}
                  <TableHead angka>Harga awal / {satuanDasar}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {outletState.map((o) => {
                  const terkunci = o.berlaku && o.saldo !== 0;
                  return (
                    <TableRow key={o.outlet_id}>
                      <TableCell className="sticky left-0 z-10 bg-background font-medium">
                        {labelOutlet(o.outlet_id, o.outlet_nama)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            aria-label={`Berlaku di ${labelOutlet(o.outlet_id, o.outlet_nama)}`}
                            checked={o.berlaku}
                            disabled={!bolehUbah || terkunci}
                            onCheckedChange={(aktif) => {
                              if (!aktif && o.saldo !== 0) {
                                setError(`Outlet ${o.outlet_id} hanya bisa dilepas saat stoknya 0.`);
                                return;
                              }
                              setError("");
                              ubahOutlet(o.outlet_id, aktif
                                ? { berlaku: true }
                                : { berlaku: false, min_stok: null, harga_modal_awal: null });
                            }}
                          />
                          <span className="text-sm">{o.berlaku ? "Berlaku" : "Dilepas"}</span>
                        </div>
                        {terkunci && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Stok {formatNumber(o.saldo).replace(/^-/, "−")} {satuanDasar}
                          </p>
                        )}
                      </TableCell>
                      <TableCell angka>
                        <TeksSel>{`${formatNumber(o.saldo).replace(/^-/, "−")} ${satuanDasar}`}</TeksSel>
                      </TableCell>
                      {monitor && (
                        <TableCell angka className="min-w-36 [&_input]:text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-28">
                              <Angka
                                desimal={3}
                                placeholder={formatNumber(Number(minStok || 0))}
                                disabled={!bolehUbah || !o.berlaku}
                                value={o.berlaku && o.min_stok != null ? String(o.min_stok) : ""}
                                ubah={(v) => ubahOutlet(o.outlet_id, { min_stok: v === "" ? null : Number(v) })}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">{satuanDasar}</span>
                          </div>
                        </TableCell>
                      )}
                      <TableCell angka className="min-w-44 [&_input]:text-right">
                        <div className="flex items-center justify-end gap-2">
                          {bolehUbah ? (
                            <Angka
                              uang
                              placeholder="0"
                              disabled={!o.berlaku || o.modal_awal_terkunci}
                              value={o.berlaku && o.harga_modal_awal != null ? String(o.harga_modal_awal) : ""}
                              ubah={(v) => ubahOutlet(o.outlet_id, { harga_modal_awal: v === "" ? null : Number(v) })}
                            />
                          ) : (
                            <TeksSel>{o.berlaku ? formatRupiahOutlet(o.harga_modal_awal) : "—"}</TeksSel>
                          )}
                          <span className="text-sm text-muted-foreground">/{satuanDasar}</span>
                        </div>
                        {o.berlaku && o.modal_awal_terkunci && (
                          <p className="mt-1 text-xs text-muted-foreground">Terkunci setelah penerimaan pertama menetapkan nilai modal</p>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card id="sumber-bahan" className={kartu}>
          <h2 className="text-base font-semibold">Sumber bahan</h2>
          <div className="space-y-3 text-sm">
            {bolehUbah ? (
              <ToggleGroup
                type="single"
                variant="outline"
                aria-label="Sumber bahan"
                aria-invalid={Boolean(masalahCk) || undefined}
                aria-describedby={masalahCk ? "galat-sumber-bahan" : undefined}
                value={sumber}
                disabled={sibuk}
                className="flex-wrap"
                onValueChange={(baru) => {
                  if (baru === "Supplier luar" || baru === "CK") {
                    setBerubah(true);
                    setPeriksaCk(false);
                    setSumber(baru);
                    if (baru === "Supplier luar") setCkTerpilih(null);
                  }
                }}
              >
                <ToggleGroupItem value="Supplier luar">Supplier luar</ToggleGroupItem>
                <ToggleGroupItem value="CK">Central Kitchen</ToggleGroupItem>
              </ToggleGroup>
            ) : (
              <p className="font-medium">{dariCk ? "Central Kitchen" : "Supplier luar"}</p>
            )}
            {dariCk ? (
              <>
                <p className="text-muted-foreground">
                  Harga mengikuti Harga Produk Central Kitchen yang dipilih.
                </p>
                <div className="flex flex-wrap items-center gap-3 border-t pt-3">
                  {ckTerpilih ? (
                    <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                      {ckTidakDijual ? (
                        <span className="font-medium text-destructive">Barang CK tidak lagi dijual</span>
                      ) : (
                        <>
                          <span className="font-medium">{ckTerpilih.nama}</span>
                          <span className="text-muted-foreground">{ckTerpilih.sku}</span>
                          <span className="font-medium tabular-nums sm:ml-auto sm:text-right">
                            <span className="whitespace-nowrap">
                              {formatRupiahOutlet(ckTerpilih.harga_jual)} / {ckTerpilih.satuan}
                            </span>
                            {satuanCkCocok && satuanCkCocok !== units[0] && faktorCk > 0 && ckTerpilih.harga_jual != null && (
                              <>
                                {" · "}
                                <span className="whitespace-nowrap">
                                  {formatRupiahOutlet(ckTerpilih.harga_jual / faktorCk)} / {satuanDasar}
                                </span>
                              </>
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="grow text-muted-foreground">Belum ada barang CK dipilih</p>
                  )}
                  {bolehUbah && (
                    <PilihBarangCk
                      daftarCk={daftarCk}
                      bahanId={bahan?.id}
                      nilai={ckTerpilih}
                      satuan={units}
                      disabled={sibuk}
                      terapkan={(item) => {
                        setBerubah(true);
                        setCkTerpilih(item);
                      }}
                    />
                  )}
                </div>
                {bolehUbah && (periksaCk || ckTerpilih) && masalahCk && (
                  <p id="galat-sumber-bahan" role="alert" className="text-destructive">{masalahCk}</p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Harga diisi dari Faktur Pembelian dan dicek oleh Purchasing.</p>
            )}
          </div>
        </Card>

        {bolehUbah && (
          <BilahAksi
            ringkasan={<AngkaBilah label="Jumlah satuan" nilai={units.length} />}
            sekunder={[
              bahan && bolehHapus && mintaHapus && {
                aksi: "hapus",
                label: "Hapus",
                merusak: true,
                disabled: sibuk || hapusSibuk,
                jalankan: () => mintaHapus(bahan),
              },
              { aksi: "batal", label: "Batal", disabled: sibuk || hapusSibuk, jalankan: keluar },
            ]}
            utama={
              <TombolAksi type="submit" aksi="simpan" utama disabled={sibuk || hapusSibuk}>
                Simpan
              </TombolAksi>
            }
          />
        )}
      </form>
      {dialog}
    </section>
  );
}
