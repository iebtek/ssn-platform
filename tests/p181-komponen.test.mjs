import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const popup = await readFile("apps/web/app/central-kitchen/_bersama/popup-pilih-barang.tsx", "utf8");
const pilihan = await readFile("apps/web/app/central-kitchen/_bersama/pilihan.tsx", "utf8");

test("P181 popup menahan pilihan sebagai draf dan menyediakan slot kategori/pagination", () => {
  assert.match(popup, /const \[draf, setDraf\] = useState\(terpilih\)/);
  assert.match(popup, /setDraf\(pilih \?/);
  assert.match(popup, /ubahTerpilih\(draf\)/);
  assert.match(popup, /setCari\(""\)/);
  assert.match(popup, /saringanKategori\?: ReactNode/);
  assert.match(popup, /pagination\?: ReactNode/);
});

test("P181 Pilihan cari mempertahankan name dan mencari label saja", () => {
  assert.match(pilihan, /<input type="hidden" name=\{name\} value=\{value\}/);
  assert.match(pilihan, /value=\{o\.label\} keywords=\{\[o\.label\]\}/);
  assert.doesNotMatch(pilihan, /value=\{`\$\{o\.label\} \$\{o\.value\}`\}/);
});
