export function portJalur(raw = process.env.SSN_JALUR) {
  if (!raw) return { preview: 4173, tes: 4174 };
  if (!/^[123]$/.test(raw)) throw new Error("Pilih SSN_JALUR 1, 2, atau 3.");
  const n = Number(raw);
  return { id: "ssn-ck-jalur-" + n, api: 60001 + n * 100, preview: 4200 + n * 10, tes: 4201 + n * 10 };
}
