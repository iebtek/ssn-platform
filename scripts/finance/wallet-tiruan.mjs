import { createServer } from "node:http";

export async function walletTiruan({ port = 0, awalanRecord = "record-", kategori = [
  { id: "kategori-bahan", name: "Bahan Pasar dan Bahan" }, { id: "kategori2", name: "Bumbu contoh" },
] } = {}) {
  const akun = ["Kasir", "Akun B", "Akun C"].map((name, i) => ({
    name, id: ["contoh-kasir", "contoh-b", "contoh-c"][i], accountType: i ? "general" : "credit_card",
  }));
  const labels = ["QRIS", "Transfer", "Tunai"].map((name) => ({ id: "label-" + name.toLowerCase(), name }));
  const records = [];
  const kiriman = [];
  const jejak = [];
  const skenario = [];
  const hapusan = [];
  const rujukan = new Map();
  let galatBaca;
  let gagalOtorisasi = false;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    function jawab(status, body, headers = {}) {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(JSON.stringify(body));
    }
    const jalur = url.pathname.replace("/v1/api/", "");
    jejak.push({ metode: req.method, jalur, query: [...url.searchParams] });
    if (gagalOtorisasi) return jawab(401, {});
    if (req.method === "GET") {
      if (jalur === "accounts") return jawab(200, { accounts: akun });
      if (jalur === "labels") return jawab(200, { labels });
      if (jalur === "categories") return jawab(200, { categories: kategori });
      if (jalur === "records/references") {
        const ids = url.searchParams.get("id")?.split(",") ?? [];
        return jawab(200, Object.fromEntries(ids.map((id) => [id,
          records.some((r) => r.id === id) ? rujukan.get(id) ?? {} : { error: "not found" },
        ])));
      }
      if (jalur === "records") {
        if (galatBaca) return jawab(galatBaca, {});
        const note = url.searchParams.get("note");
        const akun = url.searchParams.get("accountId");
        const amount = url.searchParams.get("amount");
        const cocok = records.filter((r) =>
          (!akun || r.accountId === akun) &&
          (!amount || "eq." + r.amount.value === amount) &&
          (!note || (note.startsWith("contains.") ? r.note.includes(note.slice(9)) : "eq." + r.note === note)) &&
          url.searchParams.getAll("recordDate").every((f) => f.startsWith("gte.")
            ? Date.parse(r.recordDate) >= Date.parse(f.slice(4)) : Date.parse(r.recordDate) <= Date.parse(f.slice(4))));
        return jawab(200, { records: cocok });
      }
    }
    if (req.method === "DELETE" && jalur === "records") {
      try {
        const { ids } = JSON.parse(await Array.fromAsync(req).then((chunks) => Buffer.concat(chunks).toString()));
        if (!Array.isArray(ids) || !ids.length || ids.length > 10 || !ids.every((id) => typeof id === "string"))
          return jawab(400, {});
        hapusan.push(ids);
        const results = ids.map((id, inputIndex) => {
          const index = records.findIndex((r) => r.id === id);
          if (index < 0) return { inputIndex, id, success: false, errorType: "client_error" };
          records.splice(index, 1);
          return { inputIndex, id, success: true };
        });
        return jawab(200, { results });
      } catch {
        return jawab(400, {});
      }
    }
    if (req.method === "POST" && jalur === "records") {
      try {
        const body = JSON.parse(await Array.fromAsync(req).then((chunks) => Buffer.concat(chunks).toString()));
        kiriman.push(body);
        if (!Array.isArray(body) || body.length !== 1) return jawab(400, {});
        const aksi = skenario.shift();
        if (aksi === 429) return jawab(429, {}, { "X-RateLimit-Remaining": "0", "Retry-After": "120" });
        if (aksi === 500 || aksi === 401) return jawab(aksi, {});
        if (aksi === "tunggu") return;
        const id = awalanRecord + (records.length + 1);
        records.push({ ...body[0], id });
        if (aksi === "tersimpan-putus") return req.socket.destroy();
        return jawab(200, { results: [{ inputIndex: 0, success: true, id }] },
          aksi === "batas" ? { "RateLimit-Remaining": "0" } : {});
      } catch {
        return jawab(400, {});
      }
    }
    return jawab(404, {});
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  const alamat = "http://127.0.0.1:" + server.address().port;
  return {
    alamat, labels, records, kiriman, jejak, skenario, hapusan, rujukan,
    galatPencocokan(status) { galatBaca = status; },
    otorisasiGagal(gagal) { gagalOtorisasi = gagal; },
    async tutup() {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      });
    },
  };
}
