import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const direktori = fileURLToPath(new URL("./app/central-kitchen/", import.meta.url));
const dialogBersama = join("_bersama", "dialog-konfirmasi.tsx");

function teks(node) {
  if (ts.isStringLiteralLike(node) || ts.isJsxText(node)) return [node.text];
  if (ts.isJsxExpression(node)) return node.expression ? teks(node.expression) : [];
  if (ts.isParenthesizedExpression(node)) return teks(node.expression);
  if (ts.isJsxElement(node) || ts.isJsxFragment(node)) return node.children.flatMap(teks);
  if (ts.isConditionalExpression(node)) return [...teks(node.whenTrue), ...teks(node.whenFalse)];
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return teks(node.left);
  if (ts.isTemplateExpression(node)) return [node.head.text];
  return [];
}

test("popup Void dan Hapus Central Kitchen memakai dialog bersama", () => {
  const pelanggaran = [];
  for (const berkas of readdirSync(direktori, { recursive: true })) {
    if (!berkas.endsWith(".tsx") || berkas === dialogBersama) continue;
    const isi = readFileSync(join(direktori, berkas), "utf8");
    const sumber = ts.createSourceFile(berkas, isi, ts.ScriptTarget.Latest, true);
    function catat(node, pesan) {
      const { line } = sumber.getLineAndCharacterOfPosition(node.getStart(sumber));
      pelanggaran.push(`${berkas}:${line + 1} ${pesan}`);
    }
    function periksa(node) {
      if (ts.isJsxElement(node)) {
        const nama = node.openingElement.tagName.getText(sumber);
        if (/(?:^|\.)(?:Alert)?DialogTitle$/.test(nama) &&
          node.children.flatMap(teks).some((v) => /^\s*(Hapus|Void)\b/i.test(v))) {
          catat(node, "Gunakan DialogHapus atau DialogVoid.");
        }
        if (/^(?:label|Label|FieldLabel)$/.test(nama) &&
          node.children.flatMap(teks).some((v) => /^\s*Alasan Void\s*$/i.test(v))) {
          catat(node, "Isian Alasan Void harus berada di DialogVoid.");
        }
      }
      if (ts.isJsxAttribute(node) && node.initializer && /^(?:label|aria-label|name)$/.test(node.name.getText(sumber)) &&
        teks(node.initializer).some((v) => /^\s*Alasan Void\s*$/i.test(v))) {
        catat(node, "Isian Alasan Void harus berada di DialogVoid.");
      }
      ts.forEachChild(node, periksa);
    }
    periksa(sumber);
  }
  assert.deepEqual(pelanggaran, []);
});
