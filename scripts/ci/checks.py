"""Pilih langkah CI dari seluruh perubahan cabang terhadap main."""
import json
import os
from pathlib import Path
import re
import subprocess


CK = "apps/web/app/central-kitchen/"
AREA = {
    CK + "bahan-baku/": ("p3-", "satuan-bahan.spec.ts"),
    CK + "supplier/": ("p3-", "satuan-bahan.spec.ts"),
    CK + "contoh-komponen/": ("p3a-fondasi.spec.ts",),
    CK + "purchase-order/": ("p4-", "faktur.spec.ts", "alur-"),
    CK + "faktur-pembelian/": ("p4-", "faktur.spec.ts", "alur-"),
    CK + "inventori-stok/": ("p5-", "alur-", "p9r-inventori-stok.spec.ts"),
    CK + "stok-opname/": ("p5-", "alur-"),
    CK + "stok-terbuang/": ("p5-", "alur-"),
}
BERSAMA = ("bersama-komponen.spec.ts", "akses-peran-ck.spec.ts", "ck-tema-gelap.spec.ts")


def dokumentasi(path):
    return path.startswith("docs/") or path.endswith(".md")


def diff(base):
    return subprocess.check_output([
        "git", "diff", "--name-only", "--no-renames", "-z", base,
    ]).decode(errors="surrogateescape").split("\0")


def pilih_spec(paths, tersedia):
    dipilih = set(BERSAMA)
    for path in paths:
        if not path or dokumentasi(path):
            continue
        if re.fullmatch(r"tests/[^/]+\.spec\.ts", path):
            dipilih.add(path.removeprefix("tests/"))
            continue
        for folder, awalan in AREA.items():
            if path.startswith(folder):
                dipilih.update(nama for nama in tersedia if nama.startswith(awalan))
                break
        else:
            # Perubahan bersama dan jalur lain yang belum dipetakan diuji penuh.
            return []
    return ["tests/" + nama for nama in sorted(dipilih.intersection(tersedia))]


def select(ref, before=None):
    if not ref.startswith("refs/heads/codex/"):
        if before and ref == "refs/heads/main" and re.fullmatch(r"[a-f0-9]{40}", before):
            punya_before = subprocess.run(
                ["git", "cat-file", "-e", before + "^{commit}"], stderr=subprocess.DEVNULL,
            ).returncode == 0
            if punya_before:
                paths = [path for path in diff(before + "..HEAD") if path]
                if paths and all(map(dokumentasi, paths)):
                    return False, False, False, False, []
        return True, True, True, True, []
    paths = diff("origin/main...HEAD")
    code = db = web = backup = False
    for path in paths:
        if not path or dokumentasi(path):
            continue
        code = True
        backup |= path.startswith(("scripts/cadangan/", "scripts/ci/")) or path in {
            ".github/workflows/prod.yml", ".github/workflows/cadangan.yml", ".github/workflows/uji-pulih.yml", ".github/workflows/ci.yml",
        }
        shared = path.startswith(("packages/db/", "packages/domain/", "scripts/ci/")) or path in {
            ".github/workflows/ci.yml", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
        }
        db |= shared or path.startswith(("supabase/", "scripts/ck/"))
        web |= shared or path.startswith(("apps/web/", "packages/", "tests/", "supabase/migrations/")) or path in {
            ".env.example", "turbo.json", "tsconfig.base.json", "playwright.config.ts", "wrangler.jsonc",
        }
    tersedia = {path.name for path in Path("tests").glob("*.spec.ts")}
    specs = pilih_spec(paths, tersedia) if web else []
    return code, db, web, backup, specs


if __name__ == "__main__":
    checks = select(os.environ["GITHUB_REF"], os.environ.get("PUSH_BEFORE"))
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        for name, enabled in zip(("code", "db", "web", "backup"), checks):
            print(f"{name}={str(enabled).lower()}", file=output)
        print("specs=" + json.dumps(checks[-1]), file=output)
