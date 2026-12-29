import type { Page } from "@playwright/test";

export async function pasangKameraTiruan(page: Page, tolakKamera = false) {
  await page.addInitScript((tolakKamera) => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      async getUserMedia() {
        if (tolakKamera && !sessionStorage.getItem("kamera-uji-pernah-ditolak")) {
          sessionStorage.setItem("kamera-uji-pernah-ditolak", "sudah");
          throw new DOMException("Izin uji", "NotAllowedError");
        }
        const kanvas = document.createElement("canvas");
        kanvas.width = 320;
        kanvas.height = 480;
        const gambar = kanvas.getContext("2d")!;
        let selang = false;
        function lukis() {
          // Ubah warna sedikit tiap bingkai agar WebKit memicu onPlaying.
          gambar.fillStyle = selang ? "#7b6d60" : "#73665a";
          gambar.fillRect(0, 0, 320, 480);
          gambar.fillStyle = "#dbc6b0";
          gambar.beginPath();
          gambar.ellipse(160, 210, 54, 70, 0, 0, Math.PI * 2);
          gambar.fill();
          gambar.fillStyle = "#616979";
          gambar.fillRect(82, 294, 156, 140);
          selang = !selang;
        }
        // Isi kanvas sebelum captureStream agar bingkai pertama langsung tersedia.
        lukis();
        const gerak = kanvas.captureStream(10);
        const [track] = gerak.getVideoTracks();
        let hitunganMacet = 0;
        const frame = window.setInterval(() => {
          lukis();
          // WebKit Linux: sesudah satu video kamera ditutup, video berikutnya bisa tertahan di readyState 0
          // sampai stream yang sama dipasang ulang (10 hitungan = 1 detik). Tanpa play(): itu tugas aplikasi.
          for (const video of document.querySelectorAll("video")) {
            if (video.srcObject !== gerak || video.readyState !== HTMLMediaElement.HAVE_NOTHING) continue;
            if (++hitunganMacet < 10) continue;
            hitunganMacet = 0;
            video.srcObject = null;
            video.srcObject = gerak;
          }
        }, 100);
        const stop = track.stop.bind(track);
        track.stop = () => { window.clearInterval(frame); stop(); };
        return gerak;
      },
    } });
  }, tolakKamera);
}
