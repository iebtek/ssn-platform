import { useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Card } from "@ssn/ui/components/card";
import { Input } from "@ssn/ui/components/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ssn/ui/components/table";
import { categories, stock, type StockItem } from "./demo-data";

const pageSize = 6;

function StockStatus({ item }: { item: StockItem }) {
  if (item.quantity <= 0) return <span className="status" data-status="empty">Habis</span>;
  if (item.quantity < item.minimum) return <span className="status" data-status="low">Di Bawah Minimum</span>;
  return <span className="status" data-status="ok">Aman</span>;
}

export function StockList() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const query = search.trim().toLocaleLowerCase("id-ID");
  const filtered = stock.filter((item) =>
    item.name.toLocaleLowerCase("id-ID").includes(query) && (!category || item.category === category),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const offset = (page - 1) * pageSize;
  const visible = filtered.slice(offset, offset + pageSize);

  return (
    <section className="screen">
      <div className="screen-header">
        <div>
          <h1>Daftar Stok</h1>
          <p>Stok sekarang dan harga modal rata-rata per satuan.</p>
        </div>
      </div>
      <Card className="stock-panel">
        <div className="stock-filters">
          <div className="search-field">
            <label className="sr-only" htmlFor="stock-search">Cari Nama Bahan</label>
            <Search aria-hidden="true" />
            <Input
              type="search"
              id="stock-search"
              placeholder="Cari nama bahan…"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
          </div>
          <label className="sr-only" htmlFor="stock-category">Kategori</label>
          <select
            className="select-control"
            id="stock-category"
            value={category}
            onChange={(event) => { setCategory(event.target.value); setPage(1); }}
          >
            <option value="">Semua Kategori</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>

        {visible.length > 0 ? (
          <>
            <div className="stock-table">
              <Table>
                <caption className="sr-only">Stok Bahan Central Kitchen</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Nama Bahan</TableHead>
                    <TableHead scope="col">Kategori</TableHead>
                    <TableHead scope="col" className="align-number">Stok</TableHead>
                    <TableHead scope="col">Satuan</TableHead>
                    <TableHead scope="col" className="align-number">Harga Modal</TableHead>
                    <TableHead scope="col">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="item-name">{item.name}</TableCell>
                      <TableCell>{item.category}</TableCell>
                      <TableCell className="align-number">{formatNumber(item.quantity)}</TableCell>
                      <TableCell>{item.unit}</TableCell>
                      <TableCell className="align-number">{formatRupiah(item.cost)}</TableCell>
                      <TableCell><StockStatus item={item} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="stock-cards" aria-label="Stok Bahan Central Kitchen">
              {visible.map((item) => (
                <li key={item.id}>
                  <div className="stock-card-top">
                    <div><h2>{item.name}</h2><p>{item.category}</p></div>
                    <StockStatus item={item} />
                  </div>
                  <dl>
                    <div><dt>Stok</dt><dd>{formatNumber(item.quantity)} {item.unit}</dd></div>
                    <div><dt>Harga Modal</dt><dd>{formatRupiah(item.cost)} / {item.unit}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="empty-state">Bahan tidak ditemukan. Coba ubah kata kunci atau kategori.</p>}

        <footer className="stock-footer">
          <p role="status">
            {filtered.length ? `${offset + 1}–${offset + visible.length} dari ${filtered.length} bahan` : "0 bahan"}
          </p>
          <nav className="pagination" aria-label="Halaman Daftar Stok">
            <Button type="button" variant="outline" size="icon" aria-label="Halaman Sebelumnya" disabled={page === 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span>{page} / {pages}</span>
            <Button type="button" variant="outline" size="icon" aria-label="Halaman Berikutnya" disabled={page === pages} onClick={() => setPage(page + 1)}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        </footer>
      </Card>
    </section>
  );
}
