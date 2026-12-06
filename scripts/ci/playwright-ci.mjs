import { relative, sep } from "node:path";

export function diCI(env = process.env) {
  return env.CI === "true" || env.GITHUB_ACTIONS === "true";
}

export function jumlahWorker(bebanSemenit, cpu) {
  return Math.min(cpu, bebanSemenit >= cpu ? 2 : 3);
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
    const percobaan = item.results.filter(({ status, steps }) =>
      status !== "skipped" || steps.some(({ category }) => category !== "hook"));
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
  const baris = [...kasus].sort(urut).slice(0, 10).map(([, r]) =>
    `| ${sel(r.profil)} | ${sel(r.berkas)} | ${sel(r.judul)} | ${(r.durasi / 1000).toFixed(2)} | ${r.jumlah} |`);
  return [
    "### Hingga 10 tes Playwright terlama",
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
