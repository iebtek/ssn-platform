const batasDiam = 24 * 60 * 60 * 1_000;
const jarakCatat = 60_000;
const kunci = "ssn:aktivitas-sesi";

type Aktivitas = { sesi: string; waktu: number };

// ID sesi stabil saat token diperbarui dan berbeda di setiap login baru.
export function idSesi(token: string) {
  try {
    const isi = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const { session_id } = JSON.parse(atob(isi));
    return typeof session_id === "string" ? session_id : null;
  } catch {
    return null;
  }
}

export function pantauAktivitas() {
  let lokal: Aktivitas | undefined;
  let tercatat = 0;
  let penyimpananDitolak = false;

  function periksa(catat: boolean, baru?: string, paksaSimpan = false) {
    if (penyimpananDitolak || (!baru && !lokal)) return false;
    try {
      const kini = Date.now();
      const aktif = baru ?? lokal!.sesi;
      const raw = localStorage.getItem(kunci);
      let tersimpan: Aktivitas | undefined;
      try {
        tersimpan = raw ? JSON.parse(raw) : undefined;
      } catch {
        // Format yang lama atau rusak dianggap belum punya waktu aktivitas.
      }
      if (!baru && tersimpan?.sesi !== aktif) return false;
      const dicatat = tersimpan?.sesi === aktif ? tersimpan?.waktu : undefined;
      const ada = dicatat !== undefined && Number.isFinite(dicatat);
      const terakhir = ada ? Math.min(kini, dicatat) : 0;
      const waktuTab = lokal?.sesi === aktif ? lokal.waktu : 0;
      const waktu = Math.max(terakhir, Math.min(kini, waktuTab));
      if (ada && kini - waktu >= batasDiam) {
        // Penyimpanan yang hanya bisa dibaca juga tidak dipakai untuk logout otomatis.
        if (raw !== null) localStorage.setItem(kunci, raw);
        return true;
      }

      lokal = { sesi: aktif, waktu: catat || !ada ? kini : waktu };
      tercatat = terakhir;
      if (!ada || lokal.waktu > terakhir && (paksaSimpan || lokal.waktu - terakhir >= jarakCatat)) {
        localStorage.setItem(kunci, JSON.stringify(lokal));
        tercatat = lokal.waktu;
      }
      return false;
    } catch {
      penyimpananDitolak = true;
      return false;
    }
  }

  return {
    mulai(sesi: string) {
      return periksa(!document.hidden, sesi);
    },
    catat(paksaPeriksa = false) {
      if (!lokal || penyimpananDitolak || document.hidden) return false;
      const kini = Date.now();
      if (paksaPeriksa || kini - tercatat >= jarakCatat || kini < lokal.waktu) return periksa(true);
      lokal.waktu = kini;
      return false;
    },
    cek() {
      return periksa(false);
    },
    simpan() {
      if (lokal && lokal.waktu > tercatat) periksa(false, undefined, true);
    },
    berhenti() {
      lokal = undefined;
      tercatat = 0;
    },
  };
}
