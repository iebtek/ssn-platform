import { relative, sep } from "node:path";

export function diCI(env = process.env) {
  return env.CI === "true" || env.GITHUB_ACTIONS === "true";
}

export function jumlahWorker(bebanSemenit, cpu) {
  return Math.min(cpu, bebanSemenit >= cpu ? 2 : 3);
}

export function argumenBagianBrowser(bagian, shard, laptopCI) {
  const proyek = {
    "": [],
    "chromium-360": ["chromium-360"],
    "chromium-1280": ["chromium-1280"],
    webkit: ["webkit-360"],
    "chromium-laptop": ["chromium-360", "chromium-1280"],
    "webkit-laptop": ["webkit-360"],
  };
  if (!Object.hasOwn(proyek, bagian) || (bagian.endsWith("-laptop") && !laptopCI)) {
    throw new Error("PW_CI_PART tidak dikenal untuk runner ini.");
  }
  if (bagian === "webkit" ? !/^[1-3]\/3$/.test(shard) : shard !== "") {
    throw new Error("PW_CI_SHARD wajib 1/3, 2/3, atau 3/3 khusus untuk WebKit hosted.");
  }
  const argumen = proyek[bagian].map((nama) => "--project=" + nama);
  if (bagian && !bagian.endsWith("-laptop")) argumen.push("--add-reporter=blob");
  if (shard) argumen.push("--shard", shard, "--global-timeout", "1080000");
  if (laptopCI && bagian === "") argumen.push("--global-timeout", "2700000");
  if (laptopCI && bagian.endsWith("-laptop")) argumen.push("--global-timeout", "2160000");
  return argumen;
}

function percobaanAktif(item) {
  return item.results.filter(({ status, steps }) =>
    status !== "skipped" || steps?.some(({ category }) => category !== "hook"));
}

export function ringkasanProfil(tes) {
  const profil = new Map();
  for (const item of tes) {
    const nama = item.parent.project()?.name ?? "";
    const catatan = profil.get(nama) ?? { kasus: 0, jalan: 0, durasi: 0, mulai: Infinity, akhir: -Infinity };
    const percobaan = percobaanAktif(item);
    catatan.kasus++;
    if (percobaan.length) catatan.jalan++;
    for (const hasil of percobaan) {
      const mulai = hasil.startTime.getTime();
      catatan.durasi += hasil.duration;
      catatan.mulai = Math.min(catatan.mulai, mulai);
      catatan.akhir = Math.max(catatan.akhir, mulai + hasil.duration);
    }
    profil.set(nama, catatan);
  }
  return ["### Durasi per profil Playwright", "",
    "Rentang mencakup jeda dan dapat tumpang tindih. Waktu worker menjumlahkan semua percobaan.", "",
    "| Profil | Kasus berjalan / terdaftar | Rentang (detik) | Waktu worker (detik) |",
    "| --- | ---: | ---: | ---: |",
    ...[...profil].sort(([a], [b]) => a.localeCompare(b)).map(([nama, r]) =>
      `| ${nama} | ${r.jalan}/${r.kasus} | ${r.jalan ? ((r.akhir - r.mulai) / 1000).toFixed(2) : "—"} | ${(r.durasi / 1000).toFixed(2)} |`),
    "", "",
  ].join("\n");
}

export function ringkasanFlaky(tes, direktori) {
  const perSpec = new Map();
  let jumlah = 0;
  for (const item of tes) {
    if (item.outcome() !== "flaky") continue;
    const spec = relative(direktori, item.location.file).split(sep).join("/");
    perSpec.set(spec, (perSpec.get(spec) ?? 0) + 1);
    jumlah++;
  }
  return [
    "### Tes Playwright flaky",
    "",
    `**${jumlah}** tes lulus pada retry dari **${perSpec.size}** spec.`,
    ...[...perSpec].sort(([a], [b]) => a.localeCompare(b)).map(([spec, hitung]) => `- \`${spec}\` — ${hitung}`),
    "",
  ].join("\n") + "\n";
}

export function ringkasanDurasi(tes, direktori) {
  const kasus = new Map();
  for (const item of tes) {
    // Hook saja juga bisa tercatat ketika badan tes dilewati.
    const percobaan = percobaanAktif(item);
    if (!percobaan.length) continue;
    const profil = item.parent.project()?.name ?? "";
    const berkas = relative(direktori, item.location.file).split(sep).join("/");
    const jalurJudul = item.titlePath().slice(3);
    const kunci = JSON.stringify([profil, berkas, jalurJudul, item.location.line, item.location.column]);
    const judul = jalurJudul.map((bagian) => bagian.includes(" › ") ? JSON.stringify(bagian) : bagian).join(" › ");
    const baris = kasus.get(kunci) ?? { profil, berkas, judul, durasi: 0, jumlah: 0 };
    for (const hasil of percobaan) baris.durasi += hasil.duration;
    baris.jumlah += percobaan.length;
    kasus.set(kunci, baris);
  }
  const urut = ([a, x], [b, y]) => y.durasi - x.durasi || (a < b ? -1 : a > b ? 1 : 0);
  const sel = (teks) => teks.replace(/[&<>\\|`*_\[\]\r\n]/g, (c) =>
    c === "\r" || c === "\n" ? " " : "&#" + c.charCodeAt(0) + ";");
  const baris = [...kasus].sort(urut).slice(0, 20).map(([, r]) =>
    `| ${sel(r.profil)} | ${sel(r.berkas)} | ${sel(r.judul)} | ${(r.durasi / 1000).toFixed(2)} | ${r.jumlah} |`);
  return [
    "### Hingga 20 tes Playwright terlama",
    "",
    "Detik per kasus menjumlahkan waktu kerja semua percobaan. Beberapa tes bisa berjalan serentak.",
    "",
    ...(baris.length ? [
      "| Profil | Berkas | Judul kasus | Detik total | Percobaan |",
      "| --- | --- | --- | ---: | ---: |",
      ...baris,
    ] : ["Tidak ada tes yang dijalankan."]),
    "",
  ].join("\n") + "\n";
}
