export async function kecilkanFoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const gambar = new Image();
    gambar.src = url;
    await gambar.decode();
    const skala = Math.min(1, 1280 / Math.max(gambar.naturalWidth, gambar.naturalHeight));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.max(1, Math.round(gambar.naturalWidth * skala));
    kanvas.height = Math.max(1, Math.round(gambar.naturalHeight * skala));
    const ctx = kanvas.getContext("2d");
    if (!ctx) throw Error("Foto tidak bisa diproses.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    const jpeg = await new Promise<Blob | null>((resolve) =>
      kanvas.toBlob(resolve, "image/jpeg", 0.7),
    );
    if (!jpeg || jpeg.size > 2 * 1024 * 1024) throw Error("Foto melebihi 2 MB.");
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}
