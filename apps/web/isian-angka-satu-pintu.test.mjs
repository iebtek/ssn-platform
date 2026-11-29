import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const direktori = new URL("./app/central-kitchen/", import.meta.url);
const isianBersama = join("_bersama", "input-angka.tsx");

function nilaiAtribut(atribut) {
  const nilai = atribut.initializer;
  if (!nilai) return;
  if (ts.isStringLiteral(nilai)) return nilai.text;
  if (ts.isJsxExpression(nilai) && nilai.expression && ts.isStringLiteralLike(nilai.expression)) {
    return nilai.expression.text;
  }
}

test("isian angka Central Kitchen melewati InputAngka", () => {
  const pelanggaran = [];
  for (const berkas of readdirSync(direktori, { recursive: true })) {
    if (!berkas.endsWith(".tsx")) continue;
    const isi = readFileSync(join(fileURLToPath(direktori), berkas), "utf8");
    const sumber = ts.createSourceFile(berkas, isi, ts.ScriptTarget.Latest, true);
    function catat(node, alasan) {
      const { line } = sumber.getLineAndCharacterOfPosition(node.getStart(sumber));
      pelanggaran.push(`${berkas}:${line + 1} ${alasan}`);
    }
    function cariParse(node) {
      if (ts.isCallExpression(node)) {
        const fungsi = node.expression;
        const nama = ts.isPropertyAccessExpression(fungsi) ? fungsi.name : fungsi;
        if (ts.isIdentifier(nama) && nama.text === "parseNonNegativeNumber") {
          catat(node, "parseNonNegativeNumber di onChange");
        }
      }
      ts.forEachChild(node, cariParse);
    }
    function periksa(node) {
      if (ts.isJsxAttribute(node)) {
        const nama = node.name.getText(sumber);
        const nilai = nilaiAtribut(node);
        if (nama === "ketat" || nama === "nonNegatif") {
          catat(node, `prop ${nama} sudah menjadi bawaan InputAngka`);
        }
        const isianAngka = (nama === "inputMode" && (nilai === "decimal" || nilai === "numeric")) ||
          (nama === "type" && nilai === "number");
        if (isianAngka && berkas !== isianBersama) {
          catat(node, `${nama}="${nilai}"`);
        }
        if (nama === "onChange" && node.initializer) cariParse(node.initializer);
      }
      ts.forEachChild(node, periksa);
    }
    periksa(sumber);
  }
  assert.deepEqual(pelanggaran, [], "Gunakan InputAngka untuk isian berikut");
});
