import { db } from "@ssn/db";

const daftar = new Map<string, { nilai: unknown; sedang?: Promise<unknown> }>();

export function buangCacheCK() {
  daftar.clear();
}

export function bacaCacheDaftar<T>(kunci?: string) {
  return kunci ? daftar.get(kunci)?.nilai as T | undefined : undefined;
}

export function segarkanCacheDaftar<T>(kunci: string | undefined, ambil: () => Promise<T>) {
  if (!kunci) return ambil();
  const lama = daftar.get(kunci);
  if (lama?.sedang) return lama.sedang as Promise<T>;
  const slot = {
    nilai: lama?.nilai,
    sedang: ambil().then((hasil) => {
      if (daftar.get(kunci) === slot) daftar.set(kunci, { nilai: hasil });
      return hasil;
    }, (galat: unknown) => {
      if (daftar.get(kunci) === slot) daftar.set(kunci, { nilai: lama?.nilai });
      throw galat;
    }),
  };
  daftar.set(kunci, slot);
  return slot.sedang;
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
