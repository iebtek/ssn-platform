export function jalankanMulaiCI(mulai, bersihkan, env = process.env) {
  try {
    return mulai();
  } catch (error) {
    if (env.GITHUB_ACTIONS !== "true") throw error;
    console.error("Supabase start gagal di CI, membersihkan lalu mencoba sekali lagi:", error);
    try {
      bersihkan();
    } catch (bersihkanError) {
      console.error("Pembersihan Supabase sebelum percobaan kedua gagal:", bersihkanError);
    }
    return mulai();
  }
}
