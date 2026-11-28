import assert from "node:assert/strict";
import { test } from "node:test";
import { portJalur } from "./port.mjs";

test("jalur ci hanya tersedia di GitHub Actions", (t) => {
  const semula = process.env.GITHUB_ACTIONS;
  t.after(() => {
    if (semula === undefined) delete process.env.GITHUB_ACTIONS;
    else process.env.GITHUB_ACTIONS = semula;
  });

  delete process.env.GITHUB_ACTIONS;
  const pesan = { message: "Jalur ci khusus runner CI; agent pakai jalur 1/2/3" };
  assert.throws(() => portJalur("ci"), pesan);
  process.env.GITHUB_ACTIONS = "false";
  assert.throws(() => portJalur("ci"), pesan);
  assert.deepEqual(["1", "2", "3"].map((jalur) => portJalur(jalur).tes), [4211, 4221, 4231]);

  process.env.GITHUB_ACTIONS = "true";
  assert.deepEqual(portJalur("ci"), { id: "ssn-ck-jalur-ci", api: 60401, preview: 4240, tes: 4241 });
});
