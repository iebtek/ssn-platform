export function statusPilihSemua(memuat: boolean | undefined, tersedia: number) {
  return {
    disabled: !!memuat || tersedia === 0,
    alasan: !memuat && tersedia === 0 ? "Tidak ada baris yang memenuhi syarat" : undefined,
  };
}
