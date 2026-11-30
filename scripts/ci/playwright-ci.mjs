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
    "## Tes Playwright flaky",
    "",
    `**${jumlah}** tes lulus pada retry dari **${perSpec.size}** spec.`,
    ...[...perSpec].sort(([a], [b]) => a.localeCompare(b)).map(([spec, hitung]) => `- \`${spec}\` — ${hitung}`),
    "",
  ].join("\n") + "\n";
}
