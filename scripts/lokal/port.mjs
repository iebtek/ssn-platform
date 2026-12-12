export function portJalur(raw = process.env.SSN_JALUR) {
  if (!raw) return { preview: 4173, tes: 4174 };
  if (raw === "ci" || raw === "ci2") {
    if (process.env.GITHUB_ACTIONS !== "true") {
      throw new Error("Jalur ci dan ci2 khusus runner CI; agent pakai jalur 1/2/3/4");
    }
    const n = raw === "ci" ? 4 : 5;
    return { id: "ssn-ck-jalur-" + raw, api: 60001 + n * 100, preview: 4200 + n * 10, tes: 4201 + n * 10 };
  }
  if (!/^[1-4]$/.test(raw)) throw new Error("Pilih SSN_JALUR 1, 2, 3, 4, ci, atau ci2.");
  const n = raw === "4" ? 6 : Number(raw);
  return { id: "ssn-ck-jalur-" + raw, api: 60001 + n * 100, preview: 4200 + n * 10, tes: 4201 + n * 10 };
}
