// Pola dari brief P9s. Pesan protokol WebKit muncul di run 46296328669 dan 46297351447.
// Tiga pesan sisanya menandakan target tertutup, koneksi putus, atau browser berhenti.
const POLA_CRASH = [
  /^Cannot find parent object browser\b/,
  /^Target page, context or browser has been closed(?:[.:]|$)/,
  /^browser has disconnected(?:[.:]|$)/i,
  /^Browser closed(?:[.:]|$)/,
];

function pesanCrash(galat) {
  const baris = typeof galat === "string" ? galat.split(/\r?\n/, 1)[0] : "";
  // Reporter dapat menambahkan nama jenis galat dan nama API, misalnya "Error: page.goto:".
  const pesan = baris.replace(/^(?:(?:\w*Error|\w+(?:\.\w+)+): )+/, "");
  return POLA_CRASH.some((pola) => pola.test(pesan)) ? pesan : undefined;
}

export function bacaJson(baca) {
  try {
    return JSON.parse(baca());
  } catch {
    return undefined;
  }
}

function bacaTes(laporan) {
  if (Array.isArray(laporan?.tests) && laporan.tests.every((tes) =>
    typeof tes?.id === "string" && Array.isArray(tes.results))) return laporan.tests;
}

export function tesCrash(laporan, terakhir) {
  if (!Array.isArray(laporan?.errors) || laporan.errors.length ||
      terakhir?.status !== "failed" || !Array.isArray(terakhir.failedTests)) return [];

  const daftarTes = bacaTes(laporan);
  if (!daftarTes) return [];

  const gagal = [];
  for (const tes of daftarTes) {
    if (tes.status === "flaky" || tes.results.some((hasil) => !hasil || hasil.status === "interrupted")) return [];
    if (tes.status !== "unexpected") continue;
    const pesan = [];
    for (const hasil of tes.results) {
      if (hasil.status !== "failed" || !Array.isArray(hasil.errors) || !hasil.errors.length) return [];
      const daftar = hasil.errors.map(pesanCrash);
      if (daftar.some((isi) => !isi)) return [];
      pesan.push(...daftar);
    }
    if (!tes.id || typeof tes.proyek !== "string" || typeof tes.nama !== "string" || !pesan.length) return [];
    gagal.push({ id: tes.id, nama: tes.nama, proyek: tes.proyek, pesan: [...new Set(pesan)].join(" | ") });
  }

  // --last-failed juga bisa memuat tes yang belum sempat berjalan. Hanya izinkan daftar yang tepat.
  const idGagal = new Set(gagal.map(({ id }) => id));
  return idGagal.size === gagal.length && idGagal.size === terakhir.failedTests.length &&
    terakhir.failedTests.every((id) => idGagal.delete(id)) ? gagal : [];
}

export function idTesLulus(laporan) {
  return new Set((bacaTes(laporan) ?? [])
    .filter((tes) => tes.status === "expected" && tes.results.at(-1)?.status === "passed")
    .map(({ id }) => id));
}
