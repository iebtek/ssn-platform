"use client";
import { Pilihan } from "./pilihan";
import { namaiPenjagaFokus } from "./fokus";
import { useState } from "react";
import { Angka } from "../bahan-baku/angka";
import { formatNumber, ringkasJadwalOpname, type JadwalOpname } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { InputAngka } from "./input-angka";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "../../gaya/b/_ui/dialog";
import { hariIni } from "./tanggal-ck";
import { Isian, PesanInduk } from "./induk";

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const urutan = ["pertama", "kedua", "ketiga", "keempat", "kelima", "terakhir"];
export const awalJadwalOpname: JadwalOpname = {
  setiap: 1, periode: "minggu", hari: ["Senin"], urutan: "pertama", tanggal: 1, bulanan: "hari",
};

export function DialogJadwalOpname({ nilai, simpan, namaProduk }: {
  nilai: JadwalOpname | null;
  simpan: (jadwal: JadwalOpname | null) => void | Promise<void>;
  namaProduk?: string;
}) {
  const produk = namaProduk !== undefined;
  const [ubah, setUbah] = useState(false);
  const [draft, setDraft] = useState(awalJadwalOpname);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  function field<K extends keyof JadwalOpname>(k: K, v: JadwalOpname[K]) {
    setDraft((prev) => ({ ...prev, [k]: v }));
  }
  const tanggalSah = Number.isInteger(draft.tanggal) && draft.tanggal >= 1 && draft.tanggal <= 31;
  const sah = (produk ? Number.isSafeInteger(draft.setiap) : Number.isInteger(draft.setiap)) && draft.setiap > 0
    && (draft.periode !== "minggu" || draft.hari.length > 0)
    && (draft.periode !== "bulan" || draft.bulanan !== "tanggal" || tanggalSah);

  async function terapkan(jadwal: JadwalOpname | null) {
    setGalat("");
    if (produk) setSibuk(true);
    try {
      await simpan(jadwal);
      setUbah(false);
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Jadwal opname gagal disimpan.");
    } finally {
      if (produk) setSibuk(false);
    }
  }
  function simpanDraf() {
    const sama = nilai && nilai.setiap === draft.setiap && nilai.periode === draft.periode &&
      (draft.periode === "hari" ||
        (draft.periode === "minggu" && [...nilai.hari].sort().join() === [...draft.hari].sort().join()) ||
        (draft.periode === "bulan" && nilai.bulanan === draft.bulanan &&
          (draft.bulanan === "tanggal" ? nilai.tanggal === draft.tanggal
            : nilai.hari[0] === draft.hari[0] && nilai.urutan === draft.urutan)));
    void terapkan(sama ? nilai : { ...draft, mulai: hariIni() });
  }
  return (
    <Dialog open={ubah} onOpenChange={(open) => {
      if (sibuk) return;
      if (open) {
        setDraft(nilai ?? awalJadwalOpname);
        setGalat("");
      }
      setUbah(open);
    }}>
      <DialogTrigger render={<Button variant="outline" type="button" className={produk ? "px-3.5 shadow-none" : undefined} />}>{produk ? "Atur jadwal" : "Atur frekuensi"}</DialogTrigger>
      <DialogContent ref={namaiPenjagaFokus} showCloseButton={!produk}
        className={produk ? "max-h-[calc(100dvh-2rem)] w-[400px] max-w-[calc(100%-3rem)] gap-3.5 overflow-y-auto bg-card p-5 shadow-lg sm:max-w-[400px]" : undefined}>
        {produk ? <div className="space-y-3">
          <DialogTitle className="text-[17px] leading-6 font-bold">Jadwal opname · {namaProduk}</DialogTitle>
          <DialogDescription className="text-[13px] leading-[1.45]">Sama dengan dialog Frekuensi opname di Bahan Baku.</DialogDescription>
        </div> : <>
          <DialogTitle>Frekuensi opname</DialogTitle>
          <DialogDescription>Atur pengulangan jadwal hitung stok.</DialogDescription>
        </>}
        <div className={produk ? "grid grid-cols-2 gap-4" : "grid grid-cols-2 gap-3"}>
          <Isian label="Ulangi setiap">
            {produk ? <InputAngka
              className="h-9 bg-card"
              value={draft.setiap ? formatNumber(draft.setiap) : ""}
              ubah={(v) => field("setiap", Number(v.replaceAll(".", "")))}
              desimal={0}
            /> : <Angka
              value={String(draft.setiap || "")}
              ubah={(v) => field("setiap", Number(v))}
              positif
              desimal={0}
            />}
          </Isian>
          <Isian label="Periode">
            <Pilihan
              className={produk ? "min-h-9 bg-card" : undefined}
              value={draft.periode}
              ubah={(periode) =>
                setDraft({ ...draft, periode, hari: draft.hari.length ? draft.hari : [hari[0]] })
              }
              opsi={["hari", "minggu", "bulan"].map((v) => ({ label: v, value: v }))}
            />
          </Isian>
        </div>
        {draft.periode === "minggu" && (
          <fieldset>
            <legend className={produk ? "sr-only" : undefined}>Hari</legend>
            <div className={produk ? "flex flex-wrap gap-1.5" : "flex flex-wrap gap-3"}>
              {hari.map((h) => (
                <label key={h} className={produk ? "cursor-pointer rounded-md border bg-card px-2 py-1 text-[13px] has-checked:border-transparent has-checked:bg-sidebar-accent has-checked:font-medium has-checked:text-sidebar-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-ring" : undefined}>
                  <input
                    type="checkbox"
                    className={produk ? "sr-only" : undefined}
                    checked={draft.hari.includes(h)}
                    onChange={(e) =>
                      field(
                        "hari",
                        e.target.checked ? [...draft.hari, h] : draft.hari.filter((v) => v !== h),
                      )
                    }
                  />{" "}
                  {h}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {draft.periode === "bulan" && (
          <>
            <Isian label="Ulangi berdasarkan">
              <Pilihan
                value={draft.bulanan}
                ubah={(v) => field("bulanan", v)}
                opsi={[
                  { label: "Hari dalam bulan", value: "hari" },
                  { label: "Tanggal", value: "tanggal" },
                ]}
              />
            </Isian>
            {draft.bulanan === "tanggal" ? (
              <Isian label="Tanggal">
                <InputAngka
                  aria-label="Tanggal"
                  value={draft.tanggal ? formatNumber(draft.tanggal) : ""}
                  ubah={(v) => field("tanggal", Number(v.replaceAll(".", "")))}
                  desimal={0}
                  aria-invalid={!tanggalSah}
                />
              </Isian>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Isian label="Hari">
                  <Pilihan
                    value={draft.hari[0] ?? hari[0]}
                    ubah={(v) => field("hari", [v])}
                    opsi={hari.map((v) => ({ value: v, label: v }))}
                  />
                </Isian>
                <Isian label="Urutan">
                  <Pilihan
                    value={draft.urutan}
                    ubah={(v) => field("urutan", v)}
                    opsi={urutan.map((v) => ({ value: v, label: v }))}
                  />
                </Isian>
              </div>
            )}
            <p className="text-sm text-muted-foreground">Bulan tanpa hari atau tanggal pilihan dilewati.</p>
          </>
        )}
        <p className={produk ? "rounded-lg bg-muted px-3 py-2.5 text-sm" : "rounded-md bg-muted p-3"}>
          {ringkasJadwalOpname(draft)}
        </p>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <div className={produk ? "flex flex-wrap justify-end gap-2" : "flex flex-wrap gap-2"}>
          <Button type="button" variant="outline" disabled={sibuk}
            className={produk ? "mr-auto border-transparent bg-sidebar-accent px-3.5 text-sidebar-accent-foreground shadow-none" : undefined}
            onClick={() => void terapkan(null)}>Hapus jadwal</Button>
          <Button type="button" variant="outline" disabled={sibuk} className={produk ? "px-3.5 shadow-none" : undefined}
            onClick={() => setUbah(false)}>Batal</Button>
          <Button type="button" disabled={!sah || sibuk} className={produk ? "px-3.5 shadow-none" : undefined}
            onClick={simpanDraf}>{produk ? "Simpan" : "Terapkan"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
