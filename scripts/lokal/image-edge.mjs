import { execFileSync } from "node:child_process";

export const JEDA_COBA_ULANG_MS = [5_000, 15_000, 30_000];

function tungguMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function siapkanImageEdge(cli, dir, jalan = execFileSync, tunggu = tungguMs) {
  const { services } = JSON.parse(jalan(cli, ["services", "--output-format", "json"], {
    cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }));
  const versi = services.find(({ name }) => name === "supabase/edge-runtime")?.local;
  if (!versi) throw new Error("Versi image Edge Runtime lokal tidak ditemukan pada Supabase CLI.");

  const image = "public.ecr.aws/supabase/edge-runtime:" + versi;
  try {
    jalan("docker", ["image", "inspect", image], { stdio: "ignore" });
    return;
  } catch {
    // Image belum ada. Unduh sebelum waktu pemeriksaan endpoint dimulai.
  }

  for (let i = 0; i <= JEDA_COBA_ULANG_MS.length; i++) {
    try {
      jalan("docker", ["pull", image], { stdio: "inherit", timeout: 180_000 });
      return;
    } catch (galat) {
      const jeda = JEDA_COBA_ULANG_MS[i];
      if (jeda === undefined) throw galat;
      process.stderr.write(
        `Unduhan image Edge Runtime gagal (percobaan ${i + 1}/${JEDA_COBA_ULANG_MS.length + 1}). Mencoba lagi dalam ${jeda / 1000} detik.\n`,
      );
      tunggu(jeda);
    }
  }
}
