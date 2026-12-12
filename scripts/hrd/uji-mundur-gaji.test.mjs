import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { periodeUjiGajiFiktif } from "../../packages/domain/test/p53-fixture.mjs";

const skrip = fileURLToPath(new URL("./uji-mundur-gaji.mjs", import.meta.url));
const repo = fileURLToPath(new URL("../../", import.meta.url));

test("rincian uji mundur hanya ditulis ke berkas privat baru di luar repo", t => {
  const ruang = mkdtempSync(join(realpathSync(tmpdir()), "p53-rincian-"));
  t.after(() => rmSync(ruang, { recursive: true }));
  const masukan = join(ruang, "periode.json");
  const rincian = join(ruang, "hasil.uji-mundur-gaji.json");
  writeFileSync(masukan, JSON.stringify(periodeUjiGajiFiktif()), { mode: 0o600 });
  const jalankan = (tujuan, cwd = ruang) => spawnSync(
    process.execPath, [skrip, "--berkas", masukan, "--rincian", tujuan], { cwd, encoding: "utf8" },
  );

  const langsung = join(repo, "uji-p53-dilarang.uji-mundur-gaji.json");
  const tautan = join(ruang, "repo");
  symlinkSync(repo, tautan, "dir");
  const worktree = join(ruang, "worktree-fiktif");
  mkdirSync(worktree);
  writeFileSync(join(worktree, ".git"), "gitdir: git-fiktif\n");
  const tujuanDilarang = [
    [langsung, ruang],
    ["uji-p53-dilarang.uji-mundur-gaji.json", repo],
    [join(tautan, "uji-p53-dilarang.uji-mundur-gaji.json"), ruang],
    [join(worktree, "uji-p53-dilarang.uji-mundur-gaji.json"), ruang],
  ];
  for (const [tujuan, cwd] of tujuanDilarang) {
    const proses = jalankan(tujuan, cwd);
    assert.equal(proses.status, 2);
    assert.match(proses.stderr, /di luar repo Git/);
  }
  assert.equal(existsSync(langsung), false);
  assert.equal(existsSync(tujuanDilarang[3][0]), false);

  const proses = jalankan(rincian);
  assert.equal(proses.status, 0, proses.stderr);
  assert.doesNotMatch(proses.stdout, /UJI-OUT|UJI-CK/);
  assert.equal(statSync(rincian).mode & 0o777, 0o600);
  assert.equal(JSON.parse(readFileSync(rincian, "utf8")).lulus, true);
  assert.equal(jalankan(rincian).status, 2);
});
