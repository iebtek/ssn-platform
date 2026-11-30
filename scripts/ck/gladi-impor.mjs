import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { bacaImpor } from "../../apps/web/app/central-kitchen/bahan-baku/baca-impor.ts";
import { bacaResepImpor } from "../../packages/domain/src/impor/index.ts";

const [workbook, supplierCsv] = process.argv.slice(2);
if (process.env.SSN_JALUR !== "3" || !workbook || !supplierCsv || process.argv.length !== 4) {
  console.error("Gunakan SSN_JALUR=3 node scripts/ck/gladi-impor.mjs <workbook.xlsx> <supplier.csv> setelah reset lokal tanpa seed.");
  process.exit(1);
}

const { read, utils } = createRequire(new URL("../../apps/web/package.json", import.meta.url))("xlsx");
const creamy = "Bumbu Kuah Creamy Kerry";
const sub = "Adonan Wonton tanpa daun Pre";
const bahanK2 = ["CK Cheese kerry Pure", "CK Keju Bubuk Kerry Mix", "Premix F"];
const namaDimsum = "CK-Dimsum Goreng Keju";
const aktor = "gladi-p11k";
const hari = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
const literal = (s) => "'" + String(s).replaceAll("'", "''") + "'";
const json = (obj) => "convert_from(decode(" + literal(Buffer.from(JSON.stringify(obj)).toString("base64")) + ", 'base64'), 'UTF8')::jsonb";

function sql(perintah, { owner = false, rollback = false } = {}) {
  const sesi = owner ? `set local role authenticated;
    select set_config('request.jwt.claim.sub',md5('${aktor}')::uuid::text,true) \\gset\n` : "";
  const hasil = spawnSync("docker", [
    "exec", "-i", "supabase_db_ssn-ck-jalur-3", "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres",
  ], { input: `begin;\nset local statement_timeout='30s';\n${sesi}${perintah}\n${rollback ? "rollback" : "commit"};\n`, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 });
  if (hasil.status !== 0) {
    const kode = hasil.stderr?.match(/ERROR:\s+([A-Z][A-Z_]+)(?=\s|$)/)?.[1];
    throw new Error(kode ?? "SQL_LOKAL_GAGAL");
  }
  return hasil.stdout.trim();
}

function rpc(fungsi, data, rollback = false) {
  try {
    return JSON.parse(sql(`select to_jsonb(public.${fungsi}(${json(data)}));`, { owner: true, rollback }) || "null");
  } catch (error) {
    throw new Error(fungsi.toUpperCase() + ": " + error.message);
  }
}
const hitung = () => JSON.parse(sql(`select json_build_object('bahan',(select count(*) from ck.bahan),
  'produk',(select count(*) from ck.produk), 'supplier',(select count(*) from ck.supplier));`));
const durasi = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
let langkah = "";
function ukur(nama, fn) {
  langkah = nama;
  const mulai = performance.now();
  const hasil = fn();
  console.log(nama, "·", durasi.format((performance.now() - mulai) / 1000), "detik");
  return hasil;
}

try {
  ukur("Periksa database kosong dan siapkan Owner uji", () => {
    assert.deepEqual(hitung(), { bahan: 0, produk: 0, supplier: 0 });
    assert.equal(sql("select mulai is null from ck.aturan_stok_produksi;"), "t");
    sql(`insert into public.undangan(alamat,peran) values('${aktor}'||chr(64)||'example.test','owner');
      insert into auth.users(id,email,raw_app_meta_data) values(md5('${aktor}')::uuid,
        '${aktor}'||chr(64)||'example.test','{"provider":"google"}');`);
  });

  const { hasilInduk, resep } = ukur("Baca sumber dengan parser aplikasi", () => {
    const buffer = readFileSync(workbook);
    const excel = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    const hasilInduk = bacaImpor(excel, readFileSync(supplierCsv, "utf8"));
    const buku = read(excel, { sheets: "HPP Database" });
    const resep = utils.sheet_to_json(buku.Sheets["HPP Database"], { header: 1, range: 0, raw: true, defval: null, blankrows: true });
    return { hasilInduk, resep };
  });
  const { data } = hasilInduk;
  const jumlah = Object.fromEntries(Object.entries(data).map(([jenis, daftar]) => [jenis, daftar.length]));
  console.log("Master terbaca", jumlah);
  assert.deepEqual(jumlah, { bahan: 122, produk: 52, supplier: 28 });
  const awal = ukur("Impor data induk", () => {
    assert.deepEqual(rpc("ck_periksa_nama_impor", data), { bahan: [], produk: [] });
    const hasil = rpc("ck_impor_awal", data);
    assert.deepEqual(hitung(), jumlah);
    return hasil;
  });
  console.log(awal);
  assert.deepEqual(awal, { dibuat: 202, diperbarui: 0, dilewati: 0 });
  const ulang = ukur("Impor ulang sebelum resep", () => {
    const hasil = rpc("ck_impor_awal", data);
    assert.deepEqual(hitung(), jumlah);
    return hasil;
  });
  console.log(ulang);
  assert.deepEqual(ulang, { dibuat: 0, diperbarui: 0, dilewati: 202 });

  const katalog = () => JSON.parse(sql(`select json_build_object(
    'bahan',(select json_agg(json_build_object('nama',b.nama,'sku',b.sku,'satuanDasar',u.satuan)) from ck_bahan b
      left join ck_bahan_satuan u on u.bahan_id=b.id and u.urutan=1),
    'produk',(select json_agg(json_build_object('nama',p.nama,'satuanDasar',p.satuan_hasil,'produkInduk',i.nama)) from ck_produk p
      left join ck_produk i on i.id=p.produk_induk_id));`, { owner: true }));
  const bacaResep = () => bacaResepImpor({ baris: resep, ...katalog() });
  const calon = ukur("Baca kebutuhan master K2", bacaResep).draf;
  const calonCreamy = calon.find(({ nama }) => nama === creamy);
  const sumberDimsum = calon.find(({ nama }) => nama === namaDimsum).baris
    .find(({ jenis, nama }) => jenis === "produk" && /adonan wonton/i.test(nama));
  assert.ok(calonCreamy?.satuanDasar && calonCreamy.hasilStandar && sumberDimsum?.satuanDasar);
  const masterSub = ukur("Siapkan master K2", () => {
    for (const [i, nama] of bahanK2.entries()) {
      const unit = [...new Set(resep.filter((baris) => String(baris[3] ?? "").trim().toLowerCase() === nama.toLowerCase())
        .map((baris) => String(baris[5] ?? "").trim().toLowerCase().replace(/^(gram|gr)$/, "g")).filter(Boolean))];
      assert.equal(unit.length, 1);
      rpc("ck_simpan_bahan", { nama, sku: "P11K-UJI-" + (i + 1), satuan: [{ satuan: unit[0], konversi_ke_dasar: 1 }] });
    }
    // Form Sub Produk dapat menyimpan Draf tanpa Kemasan jual. Impor mengisi jenis definitif Creamy Kerry.
    const siapkan = (nama, satuan_hasil, hasil_standar) => {
      const baru = rpc("ck_acuan_baru", { nama, jenis: "Sub Produk", satuan_hasil });
      rpc("ck_simpan_draf_resep", { ...baru, hasil_standar, biaya_tambahan_pct: 0, toleransi_waste_pct: 5, baris: [], kemasan: [] });
      return baru;
    };
    const masterCreamy = siapkan(creamy, calonCreamy.satuanDasar, calonCreamy.hasilStandar);
    rpc("ck_buang_draf_resep", { versi_id: masterCreamy.versi_id });
    // Nilai Draf sub-resep ini sintetis. Resep tanpa daun Pre harus diisi manual hari-H.
    const master = siapkan(sub, sumberDimsum.satuanDasar, 1);
    assert.deepEqual(hitung(), { bahan: 125, produk: 54, supplier: 28 });
    return master;
  });
  console.log("Master tambahan", { bahan: 3, produk: 2 });

  const pre = ukur("Periksa calon Resep Draf", bacaResep);
  const daftarAcuan = rpc("ck_acuan_produksi", {});
  // Dialog hanya mengirim nama produk yang cocok secara unik pada daftar Acuan.
  const kunci = (nama) => nama.trim().replace(/\s+/g, " ").toLowerCase();
  const draf = pre.draf.filter((d) => daftarAcuan.filter((p) => kunci(p.nama) === kunci(d.nama)).length === 1);
  const ringkas = (daftar) => Object.fromEntries([...new Set(daftar.map((m) => m.kode))]
    .map((kode) => [kode, daftar.filter((m) => m.kode === kode).length]));
  console.log("Pratinjau", { calon: draf.length, diLuarDaftarAcuan: pre.draf.length - draf.length,
    perluTinjau: draf.filter((d) => d.perluTinjau).length, kemasan: pre.laporan.perluKemasanJual.length,
    dilewati: ringkas(pre.laporan.dilewati), masalah: ringkas(pre.laporan.masalah),
    pertanyaan: ringkas(pre.laporan.pertanyaan), peringatan: ringkas(pre.laporan.peringatan),
    ditolak: ringkas(pre.laporan.ditolak) });
  const hasilResep = ukur("Impor Resep Draf", () => rpc("ck_impor_resep_draf", { draf, usulanAcuanPacking: pre.usulanAcuanPacking }));
  console.log(hasilResep);
  assert.equal(hasilResep.dibuat, draf.length);
  assert.equal(hasilResep.dilewati, 0);

  ukur("Verifikasi Creamy Kerry dan ubah rujukan Dimsum", () => {
    // Atur Bahan hanya menawarkan produk dengan versi Aktif. Sub-resep ini semata fixture gladi.
    const bahanUji = sql("select id from ck.bahan where harga_modal_awal>0 order by nama limit 1;");
    assert.ok(bahanUji);
    rpc("ck_simpan_draf_resep", { ...masterSub, baris: [{ jenis_item: "bahan", item_id: bahanUji, takaran: 1 }] });
    rpc("ck_aktifkan_resep", { versi_id: masterSub.versi_id, alasan_perubahan: "Fixture gladi lokal" });
    const subId = masterSub.produk_id;
    const daftar = rpc("ck_acuan_produksi", {});
    const detail = (nama) => rpc("ck_acuan_produksi", { produk_id: daftar.find((p) => p.nama === nama).id })[0];
    const cekCreamy = detail(creamy);
    assert.equal(cekCreamy.jenis_produk, "Produk");
    assert.equal(cekCreamy.versi[0].status, "Draf");
    assert.deepEqual(cekCreamy.versi[0].baris.map((b) => b.item_id).sort(), JSON.parse(sql(
      `select json_agg(id order by id) from ck.bahan where nama in (${bahanK2.map(literal).join(",")});`,
    )));
    const subTersimpan = detail(sub);
    assert.equal(subTersimpan.jenis_produk, "Sub Produk");
    assert.equal(subTersimpan.versi[0].status, "Aktif");
    const dimsum = detail(namaDimsum);
    const versi = dimsum.versi[0];
    const lama = daftar.find((p) => p.nama === sumberDimsum.nama).id;
    assert.ok(versi.baris.some((b) => b.item_id === lama));
    rpc("ck_simpan_draf_resep", { produk_id: dimsum.id, versi_id: versi.id,
      baris: versi.baris.map((b) => ({
        jenis_item: b.jenis_item, item_id: b.item_id === lama ? subId : b.item_id,
        takaran: b.item_id === lama ? 1 : b.takaran, menyusut: b.menyusut, catatan: b.catatan,
      })) });
    const sesudah = detail(namaDimsum).versi[0];
    assert.equal(sesudah.status, "Draf");
    assert.deepEqual(sesudah.baris.map((b) => b.item_id), versi.baris.map((b) => b.item_id === lama ? subId : b.item_id));
  });

  ukur("Opname awal satu barang", () => {
    const contoh = data.bahan[0];
    const id = sql(`select id from ck.bahan where nama=${literal(contoh.nama)};`);
    assert.ok(id);
    const opname = rpc("ck_simpan_opname", { tanggal: hari, draf: false,
      baris: [{ item_id: id, jenis_item: "bahan", rincian_satuan: { [contoh.satuan[0].satuan]: 1 } }] });
    assert.equal(sql(`select status from ck.stok_opname where id=${literal(opname.id)};`), "Tersimpan");
    assert.equal(sql(`select kolom_daftar from ck.kartu_stok where dokumen_id=${literal(opname.id)};`), "Awal");
    assert.equal(Number(sql(`select saldo from ck.stok_saldo where jenis_item='bahan' and item_id=${literal(id)};`)), 1);
    console.log("Opname awal terverifikasi", { barang: 1, kolom: "Awal" });
  });
  ukur("Simpan dan baca kembali cut-off lokal", () => {
    sql(`update ck.aturan_stok_produksi set mulai=${literal(hari)}::date where tunggal and mulai is null;`);
    assert.equal(sql("select mulai from ck.aturan_stok_produksi;"), hari);
    console.log("Cut-off tersimpan");
  });
  ukur("Uji pagar impor ulang setelah resep", () => {
    const sebelum = hitung();
    assert.throws(() => rpc("ck_impor_awal", data, true), { message: "CK_IMPOR_AWAL: PRODUK_SUDAH_PUNYA_ACUAN" });
    assert.deepEqual(hitung(), sebelum);
    console.log("Impor ulang setelah resep ditolak secara utuh");
  });
  console.log("Master akhir", hitung());
} catch (error) {
  // Jangan tampilkan data, rincian query, atau isi workbook pada kegagalan.
  const kode = error instanceof Error && /^(?:CK_[A-Z_]+: )?[A-Z][A-Z_]+$/.test(error.message) ? error.message : "PERIKSA_HASIL_GLADI";
  console.error(langkah || "Persiapan", "gagal", kode);
  process.exitCode = 1;
}
