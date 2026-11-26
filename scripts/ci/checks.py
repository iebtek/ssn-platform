"""Pilih langkah CI dari seluruh perubahan cabang terhadap main."""
import os
import subprocess


def select(ref):
    if not ref.startswith("refs/heads/codex/"):
        return True, True, True
    paths = subprocess.check_output([
        "git", "diff", "--name-only", "--no-renames", "-z", "origin/main...HEAD",
    ]).decode(errors="surrogateescape").split("\0")
    code = db = web = False
    for path in paths:
        if not path or path.startswith("docs/") or path.endswith(".md"):
            continue
        code = True
        shared = path.startswith(("packages/db/", "packages/domain/", "scripts/ci/")) or path in {
            ".github/workflows/ci.yml", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
        }
        db |= shared or path.startswith(("supabase/", "scripts/ck/"))
        web |= shared or path.startswith(("apps/web/", "packages/ui/", "tests/")) or path in {
            ".env.example", "turbo.json", "tsconfig.base.json", "playwright.config.ts", "wrangler.jsonc",
        }
    return code, db, web


if __name__ == "__main__":
    checks = select(os.environ["GITHUB_REF"])
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        for name, enabled in zip(("code", "db", "web"), checks):
            print(f"{name}={str(enabled).lower()}", file=output)
