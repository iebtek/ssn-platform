import { execFileSync } from "node:child_process";
import { portJalur } from "../scripts/lokal/port.mjs";

export function sqlP91(query: string, data: object = {}) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P91 hanya memakai database lokal.");
  }
  const payload = Buffer.from(JSON.stringify(data)).toString("base64");
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: "with fixture as (select convert_from(decode('" + payload + "','base64'),'UTF8')::jsonb as d) " + query,
    stdio: ["pipe", "pipe", "pipe"], encoding: "utf8",
  }).trim();
}

export const fotoP91 = { name: "foto-uji.png", mimeType: "image/png", buffer:
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };
