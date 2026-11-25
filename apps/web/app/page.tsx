import Link from "next/link";

export default function Home() {
  return (
    <main className="home">
      <h1>SSN Platform</h1>
      <Link href="/gaya/stok/">Buka Daftar Stok Central Kitchen</Link>
      <Link href="/gaya/">Buka Pratinjau Gaya Central Kitchen</Link>
    </main>
  );
}
