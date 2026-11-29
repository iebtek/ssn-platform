"""Cadangan logis SSN. Proses anak tidak menulis pesan database/rahasia ke log."""
import argparse
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess as sp
import sys
import tarfile
import tempfile
from urllib.parse import unquote, urlsplit
from uuid import uuid4

PREFIX = "cadangan/"
ID = r"[0-9]{8}T[0-9]{6}Z-[0-9a-f]{12}"
PSQL = ["psql", "-XqAtw", "-v", "ON_ERROR_STOP=1"]
# Skema milik layanan Supabase. auth dan supabase_migrations sengaja ikut.
SCHEMAS = """
SELECT nspname FROM pg_namespace
WHERE nspname !~ '^pg_' AND nspname NOT IN
('information_schema','extensions','graphql','graphql_public','_realtime','realtime',
 'storage','vault','pgbouncer','supabase_functions','net','cron','pgsodium','pgsodium_masks')
"""
MEMBERS = ("roles.sql", "database.dump", "extensions.sql")


class Failure(Exception):
    pass


# Hanya kategori tetap yang boleh masuk log. Stderr bisa berisi SQL, data, atau URI.
AWS_CODES = {
    "AccessDenied", "InvalidAccessKeyId", "SignatureDoesNotMatch", "NoSuchBucket",
    "NoSuchKey", "ExpiredToken", "InvalidToken", "InvalidRequest", "InvalidArgument",
    "NotImplemented", "BadDigest", "InvalidDigest", "XAmzContentSHA256Mismatch",
    "MissingContentLength", "RequestTimeTooSkewed", "InternalError", "SlowDown", "ServiceUnavailable",
}
ERROR_PHRASES = {
    "postgres": ("password authentication failed", "permission denied", "connection refused",
                 "could not translate host name", "connection timed out", "syntax error",
                 "server version mismatch", "does not exist", "duplicate key value"),
    "age": ("no identity matched any of the recipients", "unknown recipient type",
            "failed to read header", "invalid header", "failed to decrypt"),
    "aws": ("could not connect to the endpoint URL", "unable to locate credentials",
            "SSL validation failed", "checksum mismatch"),
}


def command_failure(label, command, status, stderr, env):
    message = stderr.decode(errors="replace")
    # Hapus nilai dari lingkungan proses anak juga (misalnya PGPASSWORD terurai).
    for name, value in env.items():
        if value and re.search(r"SECRET|TOKEN|KEY|PASSWORD|DATABASE_URL|_DB_URL|^R2_|^AGE_|^PGHOST|^PGUSER", name):
            for part in value.strip().splitlines():
                if part:
                    message = message.replace(part, "[disamarkan]")
    details = [f"{command} exit {status}"]
    group = "postgres" if command in ("psql", "pg_dump", "pg_dumpall", "pg_restore") else command
    if group == "aws":
        error = re.search(r"An error occurred \(([A-Za-z0-9]+)\) when calling", message)
        code = error.group(1) if error else ""
        if code in AWS_CODES:
            details.append(code)
        http = re.search(r"\b(?:HTTP(?:/[0-9.]+)?|status code)[:= ]+([45][0-9]{2})\b",
                         message, re.IGNORECASE)
        if http:
            details.append("HTTP " + http.group(1))
        elif re.fullmatch(r"[45][0-9]{2}", code):
            details.append("HTTP " + code)
    for phrase in ERROR_PHRASES.get(group, ()):
        if phrase.lower() in message.lower():
            details.append(phrase)
            break
    return Failure(f"{label} ({', '.join(details)})")


def run(args, label, **kwargs):
    result = sp.run(args, stderr=sp.PIPE, stdout=sp.PIPE, **kwargs)
    if result.returncode:
        raise command_failure(label, args[0], result.returncode, result.stderr,
                              kwargs.get("env", os.environ))
    return result.stdout


def sql(statement, env):
    return run(PSQL, "Kueri PostgreSQL gagal", input=statement.encode(), env=env).decode().strip()


def check_cloud_secrets(action):
    required = {"R2_BUCKET": "R2_BUCKET", "R2_ENDPOINT": "R2_ENDPOINT"}
    if action == "backup":
        if not os.environ.get("BACKUP_DATABASE_URL", "").strip():
            required["BACKUP_DATABASE_URL atau SUPABASE_STAGING_DB_URL"] = "SUPABASE_STAGING_DB_URL"
        required.update(AGE_RECIPIENT="AGE_RECIPIENT",
                        R2_ACCESS_KEY_ID="AWS_ACCESS_KEY_ID", R2_SECRET_ACCESS_KEY="AWS_SECRET_ACCESS_KEY")
    else:
        required.update(AGE_IDENTITY="AGE_IDENTITY", R2_READ_ACCESS_KEY_ID="AWS_ACCESS_KEY_ID",
                        R2_READ_SECRET_ACCESS_KEY="AWS_SECRET_ACCESS_KEY")
    missing = [secret for secret, env in required.items() if not os.environ.get(env, "").strip()]
    if missing:
        raise Failure("GitHub Secret belum diisi: " + ", ".join(missing))


def pooler_env(address):
    try:
        uri = urlsplit(address.strip())
    except ValueError:
        raise Failure("Host pooler tidak valid") from None
    if uri.scheme not in ("postgres", "postgresql"):
        raise Failure("Skema URL harus postgres atau postgresql")
    if not re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", uri.hostname or ""):
        raise Failure("Host pooler tidak valid")
    try:
        port = uri.port
    except ValueError:
        port = None
    if port != 5432:
        raise Failure("Port Session pooler harus 5432")
    if uri.path != "/postgres":
        raise Failure("Path database harus /postgres")
    if not re.fullmatch(r"[^.\s]+\.[a-z0-9]+", unquote(uri.username or "")):
        raise Failure("User Session pooler harus menyertakan referensi project")
    if not uri.password:
        raise Failure("Kata sandi kosong")
    return dict(PGHOST=uri.hostname, PGPORT="5432", PGUSER=unquote(uri.username),
                PGPASSWORD=unquote(uri.password), PGDATABASE="postgres", PGSSLMODE="require")


def source_env():
    # PG* terpisah mencegah URI dan kata sandi muncul di argumen proses.
    if os.environ.get("LOCAL_STORE"):
        return dict(os.environ, PGHOST="127.0.0.1", PGPORT="57422", PGUSER="postgres",
                    PGDATABASE="postgres")
    for name in ("BACKUP_DATABASE_URL", "SUPABASE_STAGING_DB_URL"):
        address = os.environ.get(name, "").strip()
        if not address:
            continue
        try:
            connection = pooler_env(address)
        except Failure as error:
            if name == "SUPABASE_STAGING_DB_URL":
                raise Failure(f"{name}: {error}") from None
            print(f"::warning::{error}. Hapus atau betulkan BACKUP_DATABASE_URL.",
                  file=sys.stderr)
            continue
        print(f"Sumber cadangan: {name}", file=sys.stderr)
        return dict(os.environ, **connection)
    raise Failure("Isi BACKUP_DATABASE_URL atau SUPABASE_STAGING_DB_URL yang valid")


def drill_env():
    return dict(os.environ, PGHOST="127.0.0.1", PGPORT=os.environ.get("SSN_DRILL_PORT", "57432"), PGUSER="supabase_admin",
                PGDATABASE="p6a_drill", PGPASSWORD="", PGSSLMODE="disable",
                PGOPTIONS="-c log_min_messages=panic -c log_min_error_statement=panic -c log_statement=none")


@contextmanager
def snapshot(env):
    with tempfile.TemporaryFile() as errors, sp.Popen(
            PSQL, env=env, stdin=sp.PIPE, stdout=sp.PIPE, stderr=errors,
            text=True) as session:
        try:
            session.stdin.write("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n"
                                "SELECT pg_export_snapshot();\n")
            session.stdin.flush()
            token = session.stdout.readline().strip()
            if not re.fullmatch(r"[0-9A-Fa-f-]+", token):
                session.stdin.close()
                status = session.wait()
                if status:
                    errors.seek(0)
                    raise command_failure("Snapshot database gagal", "psql", status, errors.read(), env)
                raise Failure("Snapshot database gagal")
            yield token
        finally:
            session.stdin.close()


def transaction(token):
    return ("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n"
            + (f"SET TRANSACTION SNAPSHOT '{token}';\n" if token else "")
            + "SET LOCAL row_security=off;\n")


def counts(env, token=None):
    statement = transaction(token) + r"""
SELECT format('SELECT json_build_array(%L,%L,count(*)) FROM %I.%I',
              n.nspname,c.relname,n.nspname,c.relname)
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE c.relkind IN ('r','p') AND n.nspname IN (""" + SCHEMAS + r""")
ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C"
\gexec
COMMIT;
"""
    return [json.loads(line) for line in sql(statement, env).splitlines()]


def migration_history(env, token=None):
    query = transaction(token) + r"""
SELECT format($cmd$
  SELECT json_build_array(%L,%L,encode(sha256(convert_to(coalesce(
    string_agg(to_jsonb(t)::text,chr(10) ORDER BY to_jsonb(t)::text COLLATE "C"),''),'UTF8')),'hex'))
  FROM %I.%I t
$cmd$,nspname,relname,nspname,relname)
FROM pg_class JOIN pg_namespace ON relnamespace=pg_namespace.oid
WHERE relkind='r' AND (nspname='supabase_migrations'
  OR (nspname='auth' AND relname='schema_migrations'))
ORDER BY nspname COLLATE "C",relname COLLATE "C"
\gexec
COMMIT;
"""
    return [json.loads(line) for line in sql(query, env).splitlines()]


def checksum(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def store_object(path, name, upload):
    if "LOCAL_STORE" in os.environ:
        stored = Path(os.environ["LOCAL_STORE"]) / PREFIX / name
        if upload:
            stored.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, stored.with_suffix(".part"))
            stored.with_suffix(".part").replace(stored)
        else:
            shutil.copyfile(stored, path)
        return
    remote = f's3://{os.environ["R2_BUCKET"]}/{PREFIX}{name}'
    pair = [str(path), remote] if upload else [remote, str(path)]
    run(["aws", "--endpoint-url", os.environ["R2_ENDPOINT"], "s3", "cp", "--only-show-errors",
         *pair], "Transfer berkas R2 gagal")


def inventory():
    if "LOCAL_STORE" in os.environ:
        base = Path(os.environ["LOCAL_STORE"]) / PREFIX
        return [(p.name, datetime.fromtimestamp(p.stat().st_mtime, timezone.utc))
                for p in base.glob("*") if p.is_file()]
    raw = run(["aws", "--endpoint-url", os.environ["R2_ENDPOINT"], "s3api", "list-objects-v2",
               "--bucket", os.environ["R2_BUCKET"], "--prefix", PREFIX, "--output", "json"],
              "Daftar objek R2 gagal")
    return [(o["Key"][len(PREFIX):], datetime.fromisoformat(o["LastModified"].replace("Z", "+00:00")))
            for o in json.loads(raw).get("Contents", [])]


def encrypt(path):
    target = path.with_suffix(path.suffix + ".age")
    run(["age", "-r", os.environ["AGE_RECIPIENT"], "-o", str(target), str(path)],
        "Enkripsi gagal")
    return target


def decrypt(path, target):
    identity = os.environ.get("AGE_IDENTITY_FILE") or "-"
    secret = os.environ["AGE_IDENTITY"].strip().encode() + b"\n" if identity == "-" else None
    run(["age", "-d", "-i", identity, "-o", str(target), str(path)],
        "Kunci/dekripsi gagal", input=secret)


def backup(work):
    env = source_env()
    if sql("SELECT 1;", env) != "1":
        raise Failure("Pemeriksaan baca harian gagal")
    version = sql("SELECT current_setting('server_version');", env)
    if not version.startswith("17."):
        raise Failure("Sumber memerlukan peninjauan versi Postgres")
    run(["pg_dumpall", "--roles-only", "--no-role-passwords", "--no-password",
         "-f", str(work / "roles.sql")], "Salin peran gagal", env=env)
    with snapshot(env) as token:
        now = datetime.now(timezone.utc)
        # Pola pg_dump diberi tanda kutip agar nama skema diperlakukan harfiah.
        names = json.loads(sql(transaction(token) + "SELECT json_agg(nspname) FROM ("
                               + SCHEMAS + ") s;", env))
        if "auth" not in names:
            raise Failure("Skema auth tidak ditemukan")
        selectors = ['--schema="' + name.replace('"', '""') + '"' for name in names]
        # Ekstensi bawaan runner dipasang sebelum skema aplikasi. Ekstensi nonstandar
        # yang dibutuhkan aplikasi harus tersedia juga di image uji pulih.
        extensions = sql(transaction(token) + """
SELECT format('CREATE SCHEMA IF NOT EXISTS %I; CREATE EXTENSION IF NOT EXISTS %I WITH SCHEMA %I;',
              nspname,extname,nspname)
FROM pg_extension JOIN pg_namespace ON extnamespace=pg_namespace.oid
WHERE nspname='extensions' ORDER BY extname;
""", env)
        (work / "extensions.sql").write_text(extensions + "\n")
        run(["pg_dump", "-w", "-Fc", "--large-objects", "--snapshot", token, *selectors,
             "-f", str(work / "database.dump")], "Salin skema/data gagal", env=env)
        rows = counts(env, token)
        history = migration_history(env, token)
    ident = now.strftime("%Y%m%dT%H%M%SZ-") + uuid4().hex[:12]
    archive = work / "database.tar"
    with tarfile.open(archive, "w") as tar:
        for name in MEMBERS:
            tar.add(work / name, arcname=name)
    blob = encrypt(archive)
    manifest = work / "manifest.json"
    manifest.write_text(json.dumps(dict(id=ident, utc=now.isoformat(), postgres=version,
                                        size=blob.stat().st_size, sha256=checksum(blob),
                                        rows=rows, history=history), ensure_ascii=True))
    store_object(blob, ident + ".tar.age", True)
    # Manifest adalah penanda unggah lengkap, selalu diterbitkan terakhir.
    store_object(encrypt(manifest), ident + ".manifest.age", True)
    cutoff = datetime.now(timezone.utc) - timedelta(days=31)
    stale = sum(modified < cutoff for _, modified in inventory())
    if stale:
        raise Failure(f"Periksa retensi R2: {stale} objek berumur lebih dari 31 hari")
    return f"Cadangan {ident} terunggah, {len(rows)} tabel."


def unpack(work, ident=None):
    if ident is None:
        ids = [n.split(".")[0] for n, _ in inventory() if re.fullmatch(ID + r"\.manifest\.age", n)]
        if not ids:
            raise Failure("Manifest cadangan belum tersedia")
        ident = max(ids)
    if not re.fullmatch(ID, ident):
        raise Failure("Nama cadangan tidak sesuai")
    sidecar = work / "manifest.age"
    store_object(sidecar, ident + ".manifest.age", False)
    decrypt(sidecar, work / "manifest.json")
    manifest = json.loads((work / "manifest.json").read_bytes())
    blob = work / "database.tar.age"
    store_object(blob, ident + ".tar.age", False)
    if (manifest["id"] != ident or blob.stat().st_size != manifest["size"]
            or checksum(blob) != manifest["sha256"]):
        raise Failure("Checksum/ukuran cadangan berbeda")
    decrypt(blob, work / "database.tar")
    with tarfile.open(work / "database.tar") as tar:
        if sorted(tar.getnames()) != sorted(MEMBERS):
            raise Failure("Isi arsip tidak sesuai")
        for name in MEMBERS:
            if not tar.getmember(name).isreg():
                raise Failure("Jenis berkas arsip tidak sesuai")
            with (work / name).open("xb") as dest:
                shutil.copyfileobj(tar.extractfile(name), dest)
    return manifest


def verify(manifest, env):
    actual = counts(env)
    if actual != manifest["rows"]:
        raise Failure("Jumlah baris atau daftar tabel berbeda")
    lookup = {(schema, table): n for schema, table, n in actual}
    return (f'{manifest["id"]}: {len(actual)} tabel cocok, auth.users '
            f'{lookup["auth", "users"]}, auth.identities {lookup["auth", "identities"]}.')


def restore(work):
    manifest = unpack(work)
    env = drill_env()
    roles = (work / "roles.sql").read_text()
    # Service dibuat dengan superuser awal yang sama seperti Supabase.
    roles = roles.replace("\nCREATE ROLE supabase_admin;\n", "\n", 1)
    sql(roles, env)
    # Service kosong sudah memiliki public. RESTRICT menolak skema berisi objek.
    sql("DROP SCHEMA public RESTRICT;", env)
    sql((work / "extensions.sql").read_text(), env)
    run(["pg_restore", "-w", "--single-transaction", "-d", "p6a_drill",
         str(work / "database.dump")], "Pemulihan skema/data gagal", env=env)
    return verify(manifest, env)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["backup", "restore", "unpack", "verify"])
    parser.add_argument("--directory", type=Path)
    parser.add_argument("--id")
    args = parser.parse_args()
    if args.action in ("unpack", "verify") and args.directory is None:
        parser.error("--directory diperlukan untuk membuka atau memeriksa arsip")
    os.umask(0o077)
    if args.action == "unpack":
        args.directory.mkdir(mode=0o700, exist_ok=False)
        manifest = unpack(args.directory, args.id)
        return f'Arsip {manifest["id"]} siap.'
    if args.action == "verify":
        return verify(json.loads((args.directory / "manifest.json").read_bytes()), os.environ)
    if "LOCAL_STORE" not in os.environ:
        check_cloud_secrets(args.action)
    with tempfile.TemporaryDirectory() as tmp:
        return (backup if args.action == "backup" else restore)(Path(tmp))


if __name__ == "__main__":
    try:
        print(main())
    except Failure as error:
        raise SystemExit(str(error)) from None
    except (OSError, ValueError, KeyError, tarfile.TarError) as error:
        raise SystemExit(f"Pengolahan cadangan gagal ({type(error).__name__})") from None
