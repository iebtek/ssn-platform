import { execFileSync } from "node:child_process";

export function siapkanImageEdge(cli, dir, jalan = execFileSync) {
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

  function unduh() {
    jalan("docker", ["pull", image], { stdio: "inherit", timeout: 180_000 });
  }
  try {
    unduh();
  } catch {
    process.stderr.write("Unduhan image Edge Runtime belum selesai. Mencoba sekali lagi.\n");
    // Beri registry waktu singkat untuk melepas pembatasan sebelum retry.
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5_000);
    unduh();
  }
}
