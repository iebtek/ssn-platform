"""Uji P107 pada replika Git lokal. Jalankan dengan jalur sumber gabung.sh."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import tempfile
import unittest

PATCH = Path(__file__).resolve().with_name("gabung-identitas.patch")
SHA_SUMBER = "fd5e441f8cb4b71949ce25cfb98ff914fedbc7fb5b78062dfdb4f94c4980c27a"
SUMBER = None
GIT = shutil.which("git")
BASH = shutil.which("bash")
NAMA = "Peran Sintetis P107"
EMAIL = "publik-p107" + chr(64) + "users.noreply.github.com"
NAMA_LAIN = "Identitas Sintetis Lain"
EMAIL_LAIN = "lain-p107" + chr(64) + "users.noreply.github.com"


def jalankan(args, cwd, env):
    return subprocess.run(args, cwd=cwd, env=env, capture_output=True)


def siapkan_sumber(sumber, asli, root):
    awal = sumber.read_bytes()
    if hashlib.sha256(awal).hexdigest() != SHA_SUMBER:
        raise SystemExit("SHA-256 sumber berbeda dari brief P107.")
    salinan = root / "gabung.sh"
    salinan.write_bytes(awal)
    if not asli:
        opsi = ["--unidiff-zero", str(PATCH)]
        for args in (
            [GIT, "apply", "--check", *opsi],
            [GIT, "apply", *opsi],
            [BASH, "-n", str(salinan)],
        ):
            if jalankan(args, root, lingkungan(root)).returncode:
                raise SystemExit("Patch atau sintaks salinan gagal diverifikasi.")
    return awal, salinan.read_text()


def lingkungan(root):
    return {
        "HOME": str(root),
        "XDG_CONFIG_HOME": str(root),
        "PATH": os.defpath,
        "TMPDIR": str(root),
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_CONFIG_GLOBAL": str(root / "global.gitconfig"),
        "GIT_ALLOW_PROTOCOL": "file",
        "GIT_TERMINAL_PROMPT": "0",
        "LC_ALL": "C",
    }


class GabungIdentitas(unittest.TestCase):
    def setUp(self):
        if SUMBER is None:
            self.skipTest("sumber gabung.sh hanya tersedia saat tes dijalankan dengan argumen CLI")
        tmp = tempfile.TemporaryDirectory(prefix="p107-git-")
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.repo = self.root / "induk"
        self.remote = self.root / "origin.git"
        self.bin = self.root / "bin"
        self.bin.mkdir()
        self.jejak = self.root / "push"
        self.env = lingkungan(self.root)

        self.git("init", "--template=", "--bare", "-b", "main", str(self.remote), cwd=self.root)
        self.git("init", "--template=", "-b", "main", str(self.repo), cwd=self.root)
        self.git("config", "user.name", NAMA)
        self.git("config", "user.email", EMAIL)
        self.git("commit", "--allow-empty", "-m", "Awal uji")
        self.git("remote", "add", "origin", str(self.remote))
        self.git("push", "origin", "main")
        self.awal = self.git("rev-parse", "HEAD").strip()
        self.git("switch", "-c", "codex/p107-uji")
        (self.repo / "uji.txt").write_text("Data sintetis P107\n")
        self.git("add", "uji.txt")
        self.git("commit", "-m", "Isi uji")
        self.git("push", "origin", "codex/p107-uji")
        self.kepala = self.git("rev-parse", "HEAD").strip()
        self.git("switch", "main")

        self.skrip = self.root / "gabung.sh"
        kode, repo_count = re.subn(r"(?m)^REPO=.*$", "REPO=" + shlex.quote(str(self.repo)), SUMBER)
        kode, alat_count = re.subn(r"(?m)^ALAT=.*$", "ALAT=" + shlex.quote(str(self.root)), kode)
        self.assertEqual((repo_count, alat_count), (1, 1))
        self.skrip.write_text(kode)
        self.env.update(
            PATH=str(self.bin) + os.pathsep + self.env["PATH"],
            P107_GIT=GIT,
            P107_JEJAK=str(self.jejak),
            P107_ALIAS=ALIAS_ORIGIN,
            P107_NAMA_LAIN=NAMA_LAIN,
            P107_EMAIL_LAIN=EMAIL_LAIN,
        )
        self.tulis_exe("git", GIT_TIRUAN)
        self.tulis_exe("gh", GH_TIRUAN)

    def tulis_exe(self, nama, kode):
        path = self.bin / nama
        path.write_text("#!" + BASH + "\n" + kode)
        path.chmod(0o700)

    def git(self, *args, cwd=None):
        hasil = jalankan([GIT, *args], cwd or self.repo, self.env)
        self.assertTrue(hasil.returncode == 0, "Git fixture gagal pada " + args[0])
        return hasil.stdout

    def tip_remote(self):
        return self.git("--git-dir", str(self.remote), "rev-parse", "refs/heads/main").strip()

    def gabung(self, *opsi, **ubah_env):
        hasil = jalankan(
            [BASH, str(self.skrip), *opsi, "codex/p107-uji", self.kepala.decode(), "Uji P107"],
            self.root,
            self.env | ubah_env,
        )
        keluaran = hasil.stdout + hasil.stderr
        for nilai in (NAMA, EMAIL, NAMA_LAIN, EMAIL_LAIN):
            self.assertTrue(nilai.encode() not in keluaran, "Nilai identitas muncul di keluaran.")
        self.assertTrue(str(self.root).encode() not in keluaran, "Jalur fixture muncul di keluaran.")
        self.assertEqual(self.git("worktree", "list", "--porcelain").count(b"worktree "), 1)
        return hasil

    def pastikan_batal(self, hasil, alasan=b"identitas Git", tip=None):
        self.assertNotEqual(hasil.returncode, 0, "Skenario berisiko berhasil.")
        self.assertTrue(alasan in hasil.stdout + hasil.stderr, "Alasan penolakan tidak sesuai.")
        self.assertFalse(self.jejak.exists(), "Skrip sempat memanggil push.")
        self.assertEqual(self.tip_remote(), tip or self.awal)

    def test_valid(self):
        hasil = self.gabung()
        self.assertTrue(hasil.returncode == 0, "Gabung valid gagal.")
        self.assertTrue(self.jejak.exists(), "Gabung valid tidak memanggil push.")
        tip = self.tip_remote()
        mentah = self.git("cat-file", "commit", tip.decode())
        header = mentah.split(b"\n\n", 1)[0].splitlines()
        self.assertEqual([line[7:] for line in header if line.startswith(b"parent ")],
                         [self.awal, self.kepala])
        nilai = (NAMA + " <" + EMAIL + "> ").encode()
        for peran in (b"author ", b"committer "):
            self.assertTrue(any(line.startswith(peran + nilai) for line in header))
        self.assertTrue(ATRIBUSI in mentah, "Atribusi sumber tidak ikut commit.")

    def test_identitas_lokal_tidak_ada_meskipun_global_cocok(self):
        self.git("config", "--global", "user.name", NAMA)
        self.git("config", "--global", "user.email", EMAIL)
        self.git("config", "--local", "--unset", "user.name")
        self.git("config", "--local", "--unset", "user.email")
        self.pastikan_batal(self.gabung())

    def test_email_lokal_bukan_github_noreply(self):
        self.git("config", "user.email", EMAIL_LAIN.replace("users.noreply.github.com", "example.invalid"))
        self.pastikan_batal(self.gabung())

    def test_noreply_lain_dari_konfigurasi_worktree(self):
        self.git("config", "extensions.worktreeConfig", "true")
        self.pastikan_batal(self.gabung(P107_WORKTREE_CONFIG="1"))

    def test_konfigurasi_ganda(self):
        self.git("config", "--add", "user.email", EMAIL)
        self.pastikan_batal(self.gabung())

    def test_override_author(self):
        self.pastikan_batal(self.gabung(GIT_AUTHOR_EMAIL=EMAIL_LAIN))

    def test_override_committer(self):
        self.pastikan_batal(self.gabung(GIT_COMMITTER_NAME=NAMA_LAIN))

    def test_override_konfigurasi_committer(self):
        self.git("config", "committer.email", EMAIL_LAIN)
        self.pastikan_batal(self.gabung())

    def test_metadata_author_berbeda_setelah_pra_cek(self):
        mailmap = self.root / "mailmap"
        mailmap.write_text(f"{NAMA} <{EMAIL}> {NAMA_LAIN} <{EMAIL_LAIN}>\n")
        self.git("config", "mailmap.file", str(mailmap))
        self.pastikan_batal(self.gabung(P107_GANTI_SAAT_MERGE="author"), b"metadata commit")

    def test_metadata_committer_berbeda_setelah_pra_cek(self):
        self.pastikan_batal(self.gabung(P107_GANTI_SAAT_MERGE="committer"), b"metadata commit")

    def test_tanpa_commit_baru(self):
        self.git("push", "origin", self.kepala.decode() + ":refs/heads/main")
        self.pastikan_batal(self.gabung(), b"tidak ada commit gabungan baru", tip=self.kepala)

    def test_push_objek_yang_dicek_meski_head_bergeser(self):
        hasil = self.gabung(P107_GESER_HEAD=self.awal.decode())
        self.assertTrue(hasil.returncode == 0, "Push commit terverifikasi gagal.")
        tip = self.tip_remote()
        self.assertNotEqual(tip, self.awal)
        self.assertTrue(tip + b":refs/heads/main\n" in self.jejak.read_bytes())
        singkat = self.git("rev-parse", "--short", tip.decode()).strip()
        self.assertTrue(singkat in hasil.stdout, "Laporan tidak merujuk commit yang dikirim.")

    def test_cek_tanpa_merge_atau_push(self):
        self.git("config", "--local", "--unset", "user.email")
        hasil = self.gabung("--cek", P107_TOLAK_MUTASI="1")
        self.assertTrue(hasil.returncode == 0 and b"LOLOS CEK:" in hasil.stdout)
        self.assertFalse(self.jejak.exists())
        self.assertEqual(self.tip_remote(), self.awal)


GIT_TIRUAN = r'''
set -eu
if [[ "$*" == "remote get-url origin" ]]; then
  printf '%s\n' "$P107_ALIAS"
  exit 0
fi
if [[ "$*" == 'worktree add '* ]]; then
  [[ "${P107_TOLAK_MUTASI:-}" != 1 ]] || exit 91
  if [[ "${P107_WORKTREE_CONFIG:-}" == 1 ]]; then
    "$P107_GIT" "$@"
    "$P107_GIT" -C "$5" config --worktree user.email "$P107_EMAIL_LAIN"
    exit
  fi
fi
if [[ "${1:-}" == "-C" && "${3:-}" == "merge" ]]; then
  case "${P107_GANTI_SAAT_MERGE:-}" in
    author) export GIT_AUTHOR_NAME="$P107_NAMA_LAIN" GIT_AUTHOR_EMAIL="$P107_EMAIL_LAIN" ;;
    committer) export GIT_COMMITTER_NAME="$P107_NAMA_LAIN" GIT_COMMITTER_EMAIL="$P107_EMAIL_LAIN" ;;
  esac
fi
if [[ "${1:-}" == "-C" && "${3:-}" == "push" ]]; then
  printf '%s\n' "$@" >> "$P107_JEJAK"
  if [[ -n "${P107_GESER_HEAD:-}" ]]; then
    "$P107_GIT" -C "$2" update-ref HEAD "$P107_GESER_HEAD"
  fi
fi
exec "$P107_GIT" "$@"
'''

GH_TIRUAN = r'''
case " $* " in
  *" --branch main "*) printf '%s\n' 'completed success' ;;
  *) printf '%s\n' '101 completed success' ;;
esac
'''


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sumber", type=Path)
    parser.add_argument("--asli", action="store_true", help="Uji pembanding tanpa patch.")
    args, tes = parser.parse_known_args()
    with tempfile.TemporaryDirectory(prefix="p107-salinan-") as directory:
        awal, SUMBER = siapkan_sumber(args.sumber, args.asli, Path(directory).resolve())
        pola_origin = rb" =~ (github\\\.com\[:/\][-\w]+/[-\w]+)\("
        ALIAS_ORIGIN = "https://" + re.search(pola_origin, awal)[1].decode().replace(r"\.", ".").replace("[:/]", "/")
        ATRIBUSI = re.search(rb'"(Co-Authored-By: [^"\n]+)"', awal)[1]
        unittest.main(argv=[__file__, *tes], verbosity=2)
