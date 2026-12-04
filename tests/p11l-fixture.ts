import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { portJalur } from "../scripts/lokal/port.mjs";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";

type Varian = { id: string; nama: string; satuan_hasil: string };

function uuid(id: string) {
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) throw Error("ID fixture P11l tidak valid.");
  return "'" + id + "'";
}

function sqlLokal<T>(perintah: string): T {
  const jalur = portJalur();
  if (process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + (jalur.api ?? 54321)) {
    throw Error("Fixture P11l membutuhkan database lokal pada jalur tes.");
  }
  return JSON.parse(execFileSync("docker", [
    "exec", "-i", "supabase_db_" + (jalur.id ?? "ssn-platform-local"),
    "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres",
  ], { input: perintah, encoding: "utf8" }));
}

export const peranAlur = ["owner", "manager", "inventory"] as const;

export async function fixtureSatuHari(peran: typeof peranAlur[number]) {
  const kode = randomUUID().slice(0, 8);
  const hari = hariProduksi;
  const owner = await sesiUji("qa-p11o-" + kode + "-owner", "owner", true);
  const sesi = peran === "owner" ? owner : await sesiUji("qa-p11o-" + kode + "-" + peran, peran, true);
  const { rpc: rpcOwner } = aksesProduksi(owner.access_token);
  const { rpc, permintaan } = aksesProduksi(sesi.access_token);
  const nama = "Saus " + kode;
  const namaTepung = "Tepung " + kode;
  const namaWadah = "Wadah " + kode;
  const pemasok = "Pemasok " + kode;
  const pembeli = "Pembeli " + kode;
  const label = ["Botol 10", "Botol 20"].map((n) => n + " " + kode);

  async function baca<T>(jalur: string): Promise<T> {
    const respons = await permintaan(jalur);
    if (!respons.ok) throw Error(jalur + " · " + respons.status);
    return respons.json();
  }

  const [tepung, wadah, supplierId, pembeliId, satuan] = await Promise.all([
    rpcOwner<string>("ck_simpan_bahan", { nama: namaTepung, sku: "P11L-T-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] }),
    rpcOwner<string>("ck_simpan_bahan", { nama: namaWadah, sku: "P11L-W-" + kode, satuan: [{ satuan: "pcs", konversi_ke_dasar: 1 }] }),
    rpcOwner<string>("ck_simpan_supplier", { nama: pemasok, telepon: "uji" }),
    rpcOwner<string>("ck_simpan_pembeli", { nama: pembeli, telepon: "uji" }),
    rpcOwner<string>("ck_atur_satuan_kemasan", { aksi: "tambah", nama: "Pcs " + kode }),
  ]);
  const acuan = await rpcOwner<{ produk_id: string; versi_id: string }>("ck_acuan_baru", { nama, jenis: "Produk", satuan_hasil: "g" });
  const packing = await Promise.all(label.map((namaPacking) => rpcOwner<string>("ck_simpan_acuan_packing", {
    nama: namaPacking, satuan_kemasan_id: satuan, bahan: [{ bahan_id: wadah, jumlah: 1 }],
  })));
  await rpcOwner("ck_simpan_draf_resep", {
    ...acuan, hasil_standar: 100, biaya_tambahan_pct: 0,
    baris: [{ jenis_item: "bahan", item_id: tepung, takaran: 80 }],
    kemasan: packing.map((id, i) => ({ acuan_packing_id: id, isi: i === 0 ? 10 : 20 })),
  });
  async function katalogAktif() {
    const [kecil, besar] = await baca<[Varian, Varian]>(
      "ck_produk?select=id,nama,satuan_hasil&produk_induk_id=eq." + acuan.produk_id + "&order=nama",
    );
    await rpcOwner("ck_ubah_harga_jual", { jenis_item: "produk", item_id: kecil.id, harga: 125 });

    return { kecil, besar };
  }

  function siapkanRencana(kecil: Varian, besar: Varian) {
    // Satu kepala per tanggal. Ambil kunci yang sama dengan RPC produksi sebelum menambah baris uji.
    const rencanaId = sqlLokal<string>(`
      begin;
      do $$
      declare
        hari date := (now() at time zone 'Asia/Jakarta')::date;
        kepala uuid;
        baris uuid;
      begin
        perform ck.kunci_acuan();
        select id into kepala from ck.rencana_produksi where tanggal=hari;
        if kepala is null then
          insert into ck.rencana_produksi(nomor,tanggal,status)
          values(ck.nomor('RP',hari),hari,'Aktif') returning id into kepala;
        else
          update ck.rencana_produksi set status='Aktif' where id=kepala and status<>'Aktif';
        end if;
        insert into ck.rencana_baris(rencana_id,produk_id,versi_id,batch,pic)
        values(kepala,${uuid(acuan.produk_id)},${uuid(acuan.versi_id)},1,'Tim uji') returning id into baris;
        insert into ck.rencana_packing(rencana_baris_id,varian_id,jumlah)
        values(baris,${uuid(kecil.id)},4),(baris,${uuid(besar.id)},3);
      end $$;
      select to_json(b.id) from ck.rencana_baris b join ck.rencana_produksi h on h.id=b.rencana_id
      where b.produk_id=${uuid(acuan.produk_id)} and h.tanggal=(now() at time zone 'Asia/Jakarta')::date;
      commit;
    `);
    return rencanaId;
  }

  function ukurBeranda() {
    // Satu snapshot untuk total Beranda dan kontribusi transaksi lain yang dikurangkan.
    return sqlLokal<{ stok: number; jual: number; status: string | null }>(`
      begin isolation level repeatable read read only;
      set local "request.jwt.claim.sub" = ${uuid(sesi.user.id)};
      with beranda as materialized (select public.ck_beranda() data)
      select json_build_object(
        'stok', (data->>'nilaiStok')::numeric - coalesce((
          select sum(greatest(saldo,0)*harga_modal) from ck.stok_saldo
          where item_id not in (${[tepung, wadah, acuan.produk_id].map(uuid).join(",")})
            and item_id not in (select id from ck.produk where produk_induk_id=${uuid(acuan.produk_id)})
        ),0),
        'jual', coalesce((select (j->>'nilai')::numeric from jsonb_array_elements(data->'penjualan') j
          where j->>'tanggal'=data->>'hari'),0) - coalesce((
          select sum(total) from ck.penjualan
          where status='Final' and tanggal=(data->>'hari')::date and pembeli_id<>${uuid(pembeliId)}
        ),0),
        'status', (select p->>'status' from jsonb_array_elements(data#>'{produksi,rencana}') p
          where p->>'nama'=(select nama from ck.produk where id=${uuid(acuan.produk_id)}))
      ) from beranda;
      commit;
    `);
  }

  return {
    hari, rpc, nama, namaTepung, namaWadah, tepung, wadah, pemasok, supplierId, pembeli, pembeliId, label, acuan, packing,
    baca, permintaan, katalogAktif, siapkanRencana, ukurBeranda, storageState: storageUji(sesi),
    async buatPOSebagaiPurchasing() {
      const akun = await sesiUji("qa-p11o-" + kode + "-purchasing", "purchasing", true);
      return aksesProduksi(akun.access_token).rpc<{ id: string }>("ck_simpan_po", {
        tanggal: hari, supplier_id: supplierId, baris: [
          { bahan_id: tepung, satuan: "g", qty: 100, harga_satuan: 10 },
          { bahan_id: wadah, satuan: "pcs", qty: 20, harga_satuan: 2 },
        ],
      });
    },
    aktifkanSebagaiOwner: () => rpcOwner("ck_aktifkan_resep", { versi_id: acuan.versi_id, alasan_perubahan: "Fixture alur satu hari" }),
  };
}
