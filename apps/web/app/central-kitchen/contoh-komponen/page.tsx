"use client";
import { useEffect, useState } from "react";
import { bolehLihatHarga } from "@ssn/db";
import { DaftarDokumen, FormDokumen } from "../_bersama/dokumen";
import { formatRupiah, JumlahSatuan, Pemilih } from "../_bersama/isian";
import { Card } from "../../gaya/b/_ui/card";
import { Pilihan } from "../_bersama/pilihan";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { Button } from "@ssn/ui/components/button";

const dokumenContoh = Array.from({ length: 25 }, (_, i) => ({
  id: "contoh-" + (i + 1), nomor: "FP-CONTOH-" + (i + 1), tanggal: "2026-11-27", status: "Diterima",
}));
const tanggalAwal = "2026-11-27";
const bahan = [{ id: "tepung", nama: "Tepung contoh", sku: "P3A-G", satuan: "gram" }];
const suppliers = [{ id: "supplier", nama: "Pemasok contoh" }];
const pilihanKategori = ["Semua kategori", "Bahan kering", "Bahan segar"].map((label) => ({
  label, value: label,
}));
const pilihanPaging = ["25", "50", "75", "100"].map((value) => ({ label: value, value }));

function PeragaFilter() {
  const [bulanan, setBulanan] = useState<Periode>(["2026-11-01", "2026-11-30"]);
  const [semua, setSemua] = useState<Periode>(["", ""]);
  const [kategori, setKategori] = useState(pilihanKategori[0].value);
  const [baris, setBaris] = useState("25");

  return (
    <Card role="region" aria-label="Peraga filter tanggal dan Select" className="gap-4 bg-sidebar p-4 md:p-6">
      <h2 className="text-base font-semibold">Peraga filter tanggal dan Select</h2>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid min-w-0 content-start gap-2" role="group" aria-label="Rentang bawaan November">
          <p className="text-sm font-medium">Rentang bawaan November</p>
          <RentangTanggal nilai={bulanan} ubah={(mulai, sampai) => setBulanan([mulai, sampai])} />
        </div>
        <div className="grid min-w-0 content-start gap-2" role="group" aria-label="Semua tanggal">
          <p className="text-sm font-medium">Semua tanggal</p>
          <RentangTanggal nilai={semua} semuaTanggal ubah={(mulai, sampai) => setSemua([mulai, sampai])} />
        </div>
        <div className="grid min-w-0 content-start gap-2">
          <label htmlFor="contoh-kategori" className="text-sm font-medium">Kategori</label>
          <Pilihan id="contoh-kategori" value={kategori} ubah={setKategori} opsi={pilihanKategori} />
        </div>
        <div className="grid min-w-0 content-start gap-2">
          <label htmlFor="contoh-paging" className="text-sm font-medium">Baris per halaman</label>
          <Pilihan id="contoh-paging" value={baris} ubah={setBaris} opsi={pilihanPaging} />
        </div>
      </div>
    </Card>
  );
}

export default function Contoh() {
  const [form, buka] = useState(false);
  const [tanggal, ubahTanggal] = useState(tanggalAwal);
  const [status, ubahStatus] = useState("Draf");
  const [barang, pilihBarang] = useState("tepung");
  const [supplier, pilihSupplier] = useState("supplier");
  const [qty, ubahQty] = useState("2");
  const [unit, ubahUnit] = useState("pak");
  const [harga, izin] = useState(false);
  const [pesan, beriPesan] = useState<string[]>([]);
  useEffect(() => {
    let aktif = true;
    void bolehLihatHarga()
      .then((v) => {
        if (aktif) izin(v);
      })
      .catch(() => {});
    return () => {
      aktif = false;
    };
  }, []);
  if (!form)
    return (
      <>
        <DaftarDokumen
          judul="Contoh komponen CK"
          buat={() => buka(true)}
          status={["Draf", "Diterima", "Void"]}
          daftar={[{ id: "contoh", nomor: "FP-CONTOH", tanggal, status }, ...dokumenContoh]}
        />
        <PeragaFilter />
      </>
    );
  return (
    <>
      <Button variant="outline" className="self-start" onClick={() => buka(false)}>
        Kembali ke daftar
      </Button>
      <FormDokumen
        judul="Contoh faktur"
        tanggal={tanggal}
        ubahTanggal={ubahTanggal}
        nomor="FP-CONTOH"
        status={status}
        kepala={<Pemilih jenis="Supplier" pilihan={suppliers} nilai={supplier} pilih={pilihSupplier} />}
        ringkasan={harga ? { label: "Harga per pak", nilai: formatRupiah(12000) } : undefined}
        peringatan={pesan}
        simpan={
          status === "Draf"
            ? (draf) => {
                ubahStatus(draf ? "Draf" : "Diterima");
                beriPesan(["Perubahan contoh disimpan di layar ini."]);
              }
            : undefined
        }
        batalkan={
          status === "Diterima"
            ? (alasan) => {
                ubahStatus("Void");
                beriPesan([alasan]);
              }
            : undefined
        }
      >
        <Pemilih jenis="Bahan" pilihan={bahan} nilai={barang} pilih={pilihBarang} />
        <JumlahSatuan
          units={{ base: "gram", conversions: { pak: 500, dus: 5000 } }}
          jumlah={qty}
          satuan={unit}
          ubah={(q, u) => {
            ubahQty(q);
            ubahUnit(u);
          }}
        />
      </FormDokumen>

    </>
  );
}
