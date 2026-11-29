import { db } from "@ssn/db";

type Slot = { nilai: unknown; sedang?: Promise<unknown>; panasSampai?: number };
const daftar = new Map<string, Slot>();

export function buangCacheCK() {
  daftar.clear();
}

export function bacaCacheDaftar<T>(kunci?: string) {
  return kunci ? daftar.get(kunci)?.nilai as T | undefined : undefined;
}

function muatCache<T>(kunci: string, ambil: () => Promise<T>, panaskan: boolean) {
  const lama = daftar.get(kunci);
  if (lama && (lama.sedang || (lama.panasSampai ?? 0) > Date.now())) {
    if (!panaskan) delete lama.panasSampai;
    return (lama.sedang as Promise<T> | undefined) ?? Promise.resolve(lama.nilai as T);
  }
  const slot: Slot = { nilai: lama?.nilai, panasSampai: panaskan ? Date.now() + 3000 : undefined };
  const sedang = ambil().then((hasil) => {
    if (daftar.get(kunci) === slot) {
      slot.nilai = hasil;
      delete slot.sedang;
    }
    return hasil;
  }, (galat: unknown) => {
    if (daftar.get(kunci) === slot) daftar.set(kunci, { nilai: lama?.nilai });
    throw galat;
  });
  slot.sedang = sedang;
  daftar.set(kunci, slot);
  return sedang;
}

export function segarkanCacheDaftar<T>(kunci: string | undefined, ambil: () => Promise<T>) {
  return kunci ? muatCache(kunci, ambil, false) : ambil();
}

// Hasil yang disiapkan dari klik menu boleh dipakai sekali oleh kunjungan tersebut.
export function panaskanCacheDaftar<T>(kunci: string, ambil: () => Promise<T>) {
  return muatCache(kunci, ambil, true);
}

export function awasiCacheCK(berubah: () => void) {
  let pengguna: string | undefined;
  let diketahui = false;
  const { data: { subscription } } = db().auth.onAuthStateChange((event, session) => {
    const id = session?.user.id;
    const ganti = diketahui && (id !== pengguna || event === "TOKEN_REFRESHED" || event === "USER_UPDATED");
    pengguna = id;
    diketahui = true;
    if (ganti || event === "SIGNED_OUT") {
      buangCacheCK();
      queueMicrotask(berubah);
    }
  });
  window.addEventListener("ssn:mutasi-ck", buangCacheCK);
  return () => {
    subscription.unsubscribe();
    window.removeEventListener("ssn:mutasi-ck", buangCacheCK);
    buangCacheCK();
  };
}
