import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

export function proyekUji(nama, env) {
  const lokal = nama === "supabase_db_ssn-p92-test";
  const ci = env.GITHUB_ACTIONS === "true" && env.CI === "true"
    && /^\d+$/.test(env.GITHUB_RUN_ID ?? "") && Boolean(env.GITHUB_WORKFLOW)
    && ["ssn-ck-jalur-ci", "ssn-ck-jalur-ci2"].includes(env.SUPABASE_CI_PROJECT)
    && nama === "supabase_db_" + env.SUPABASE_CI_PROJECT;
  assert.ok(lokal || ci, "P92 hanya boleh memakai proyek ssn-p92-test atau kontainer sementara CI aktif.");
  return nama.slice("supabase_db_".length);
}

export function koneksiDockerLokal(nama, proyek) {
  const { DOCKER_HOST, DOCKER_CONTEXT, ...env } = process.env;
  const host = (!DOCKER_CONTEXT && DOCKER_HOST) || execFileSync("docker",
    ["context", "inspect", ...(DOCKER_CONTEXT ? [DOCKER_CONTEXT] : []), "--format", "{{.Endpoints.docker.Host}}"],
    { encoding: "utf8" }).trim();
  assert.ok(host.startsWith("unix:///"), "P92 memerlukan soket Docker lokal.");
  const docker = ["--host", host];
  const [idKontainer, label] = execFileSync("docker", [...docker, "container", "inspect", "--format",
    '{{.Id}} {{index .Config.Labels "com.supabase.cli.project"}}', nama], { encoding: "utf8", env }).trim().split(" ");
  assert.equal(label, proyek, "Label proyek kontainer Docker harus cocok.");
  return { docker, env, idKontainer };
}
