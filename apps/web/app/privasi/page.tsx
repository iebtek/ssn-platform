import Link from "next/link";

export const metadata = { title: "Kebijakan Privasi SN System" };

export default function Privasi() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-10 leading-relaxed">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Kebijakan Privasi SN System</h1>
        <p className="text-sm text-muted-foreground">
          Berlaku sejak <time dateTime="2026-11-26">26 November 2026</time>
        </p>
      </header>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Data saat masuk</h2>
        <p>
          Saat Anda masuk dengan Google, SN System menerima nama dan alamat email akun Google Anda. Kata
          sandi tetap dikelola Google. Kami menggunakan data akun untuk mencocokkan undangan, menentukan
          peran, mencatat siapa yang menyimpan data, dan memproses permintaan akun Team Outlet.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Akses dan penyimpanan</h2>
        <p>
          Pengguna dapat melihat data sesuai perannya. Management mengelola undangan dan hak akses. Kami menyimpan
          data di Supabase wilayah Singapura dan menggunakan enkripsi untuk salinan cadangan.
        </p>
        <p>
          Data karyawan dipakai untuk administrasi kerja dan pemeriksaan perubahan data. Nomor identitas, rekening,
          dan foto KTP dibatasi untuk pengelola yang berwenang. Pembukaan data rahasia dicatat.
        </p>
        <p>Kami tidak menjual data atau membagikannya kepada pihak lain.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Pencabutan akses dan penghapusan data</h2>
        <p>Hubungi Management perusahaan untuk meminta agar akses akun Anda dicabut atau data Anda dihapus.</p>
      </section>
      <Link href="/outlet/" className="inline-block text-sm underline">
        Kembali ke Team Outlet
      </Link>
    </main>
  );
}
