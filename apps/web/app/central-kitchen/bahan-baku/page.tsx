"use client";
import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAkses } from "../../masuk/sesi";
import { bolehKelolaPembelian } from "@ssn/domain/peran";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../_bersama/muat";
import { DaftarInduk, IsiPemakaian, referensi, useDaftar } from "../_bersama/induk";
import { DialogHapus } from "../_bersama/dialog-konfirmasi";
import { jalankanCK } from "@ssn/db";
import { daftarBahan, hargaBahan, isiHargaBahan, type Bahan } from "./data";
const FormBahan = lazy(() => import("./form").then((m) => ({ default: m.FormBahan })));
const DialogImpor = lazy(() => import("./impor").then((m) => ({ default: m.DialogImpor })));

export default function Page() {
  const router = useRouter();
  const akses = useAkses(),
    daftar = useDaftar(daftarBahan, "bahan-baku");
  const [edit, setEdit] = useState<Bahan | null | undefined>(() =>
    typeof window !== "undefined" && new URLSearchParams(location.search).get("buat") === "1" ? null : undefined),
    [pesan, setPesan] = useState("");
  const [hapus, setHapus] = useState<Bahan>();
  const [hapusSibuk, setHapusSibuk] = useState(false);
  const [hapusError, setHapusError] = useState("");
  const [hapusPemakaian, setHapusPemakaian] = useState<ReturnType<typeof referensi>>(null);
  const [imporTerbuka, setImporTerbuka] = useState(false);
  const pemicuImpor = useRef<HTMLButtonElement>(null);
  const owner = akses.status === "aktif" && akses.peran === "owner";
  const kategori = daftar.data?.kategori ?? [];
  if (edit !== undefined && daftar.data && !(akses.status === "aktif" && akses.peran === "finance"))
    return (
      <Suspense fallback={<GarisMemuat />}>
        <>
        <FormDenganHarga
          bahan={edit}
          bolehUbahHarga={akses.status === "aktif" && bolehKelolaPembelian(akses.peran)}
          tandaTersedia={daftar.data.tandaTersedia}
          kategori={kategori}
          segarkanKategori={daftar.segarkan}
          galatDaftar={daftar.error && <GalatMuat galat={daftar.error} coba={daftar.segarkan} />}
          bolehHapus={akses.status === "aktif" && ["owner", "manager"].includes(akses.peran)}
          mintaHapus={() => { if (edit) { setHapusError(""); setHapusPemakaian(null); setHapus(edit); } }}
          kembali={(ok) => {
            setEdit(undefined);
            if (new URLSearchParams(location.search).get("buat") === "1") router.replace("/central-kitchen/bahan-baku/");
            if (ok) {
              setPesan("Bahan baku tersimpan.");
              daftar.muat();
            }
          }}
        />
      {hapus && <DialogHapus open nama="bahan baku" identitas={[{ label: "Nama", value: hapus.nama }, { label: "SKU", value: hapus.sku }]}
        deskripsi={hapus.nama + " akan dihapus dari daftar dan pilihan."} sibuk={hapusSibuk}
        tertolak={hapusPemakaian !== null}
        pesanTertolak={hapusPemakaian && <IsiPemakaian daftar={hapusPemakaian} satuan={hapus.satuan[0]?.nama} />}
        tutup={() => setHapus(undefined)} konfirmasi={async () => {
          if (hapusSibuk) return;
          setHapusSibuk(true); setHapusError("");
          try {
            await jalankanCK("ck_hapus_bahan", { id: hapus.id });
            const nama = hapus.nama;
            setHapus(undefined); setEdit(undefined); setPesan(nama + " dihapus."); daftar.muat();
          } catch (e) {
            const dipakai = referensi(e);
            setHapusPemakaian(dipakai);
            setHapusError(dipakai ? "" : e instanceof Error ? e.message : "Bahan baku belum bisa dihapus.");
          } finally { setHapusSibuk(false); }
        }}>
        {hapusError && <p role="alert">{hapusError}</p>}
      </DialogHapus>}
        </>
      </Suspense>
    );
  return (
    <DaftarInduk
      kosong={{ judul: "Belum ada bahan baku", catatan: "Impor data awal untuk mulai.",
        aksi: owner && <TombolAksi aksi="import" utama disabled={imporTerbuka}
          onClick={() => setImporTerbuka(true)}>Import data awal</TombolAksi> }}
      menyegarkan={daftar.menyegarkan}
      inert={imporTerbuka}
      judul="Bahan Baku"
      rows={daftar.data?.rows}
      error={daftar.error}
      muat={daftar.muat}
      pesan={pesan}
      kategori={kategori}
      cocokKategori={(r, id) => r.kategori_id === id}
      kolom={["SKU", "Nama", "Satuan dasar", "Kategori", "Status", "Dijual ke Outlet"]}
      kolomTersembunyiAwal={["Dijual ke Outlet"]}
      sel={(r) => [
        r.sku,
        r.nama,
        r.satuan[0]?.nama,
        kategori.find((k) => k.id === r.kategori_id)?.nama ?? "—",
        r.status === "aktif" ? "Aktif" : "Nonaktif",
        r.bisa_dijual ? "Ya" : "—",
      ]}
      satuanDasar={(r) => r.satuan[0]?.nama}
      cari={(r) => r.nama + " " + r.sku}
      edit={(r) => {
        setPesan("");
        daftar.segarkan();
        setEdit(r);
      }}
      hapus={owner || (akses.status === "aktif" && akses.peran === "manager") ? "ck_hapus_bahan" : undefined}
      aksi={
        owner && <>
          <TombolAksi aksi="import" ref={pemicuImpor} disabled={imporTerbuka}
            onClick={() => setImporTerbuka(true)}>Import data awal</TombolAksi>
          {imporTerbuka && <Suspense fallback={<GarisMemuat />}>
            <DialogImpor selesai={daftar.muat} terbuka={imporTerbuka} aturTerbuka={(buka) => {
              setImporTerbuka(buka);
              if (!buka) requestAnimationFrame(() => pemicuImpor.current?.focus());
            }} />
          </Suspense>}
        </>
      }
    />
  );
}

function FormDenganHarga({ bahan, ...props }: Omit<React.ComponentProps<typeof FormBahan>, "harga">) {
  const id = bahan?.id ?? undefined;
  const muat = useCallback(() => hargaBahan(id), [id]);
  const harga = useMuatDaftar(muat, id ? "bahan-baku:harga:" + id : undefined);
  if (harga.galat) return <GalatMuat galat={harga.galat} coba={harga.muat} ulangGalatBiasa />;
  if (harga.menyegarkan || !harga.data) return <GarisMemuat />;
  return <FormBahan {...props} bahan={bahan && isiHargaBahan(bahan, harga.data)} harga={harga.data.harga} />;
}
