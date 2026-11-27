"""Pasang pengaturan Auth yang dideklarasikan per lingkungan."""
import json
import os
import re
import tempfile
from pathlib import Path
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

WORKDIR = Path(__file__).resolve().parent
STAGING = json.loads((WORKDIR / "supabase/config.json").read_text())["remotes"]["staging"]


def prod_ref():
    ref = os.environ.get("PROD_PROJECT_REF", "")
    if not re.fullmatch("[a-z0-9]{20}", ref) or ref in (
            STAGING["project_id"], os.environ.get("STAGING_PROJECT_REF")):
        raise ValueError("Ref Prod kosong, tidak valid, atau sama dengan Staging.")
    return ref


def prod_config():
    site = "https://app.sngroup.workers.dev"
    auth = dict(STAGING["auth"], site_url=site, additional_redirect_urls=[site + "/masuk/"])
    return {"project_id": "ssn-auth-prod", "remotes": {"prod": {"project_id": prod_ref(), "auth": auth}}}


def check_ref(ref, environment="staging"):
    if environment == "prod":
        if ref != prod_ref():
            raise ValueError("Ref tujuan berbeda dari variable Prod.")
        return
    if not ref or ref != STAGING["project_id"]:
        raise ValueError("Ref tujuan kosong atau berbeda dari ref ssn-staging di repo.")


def configured_ref():
    ref = os.environ.get("STAGING_PROJECT_REF")
    if not ref:
        print("::warning::Pemasangan Staging dilewati. Isi repository variable SUPABASE_STAGING_PROJECT_REF.")
        return None
    check_ref(ref)
    return ref


def fields(auth):
    # Path CLI -> kolom Management API dan nilai yang akan diverifikasi.
    result = {
        "auth.site_url": ("site_url", auth["site_url"]),
        "auth.additional_redirect_urls": ("uri_allow_list", ",".join(auth["additional_redirect_urls"])),
        "auth.external.google.enabled": ("external_google_enabled", auth["external"]["google"]["enabled"]),
    }
    for hook in ("before_user_created", "custom_access_token"):
        for key in ("enabled", "uri"):
            result[f"auth.hook.{hook}.{key}"] = (f"hook_{hook}_{key}", auth["hook"][hook][key])
    return result


def check_plan(plan, allowed, environment="staging"):
    target = plan["target"]
    check_ref(target["project_ref"], environment)
    if target["local_scope"] != "remotes." + environment or "auth" not in plan["scope"]["present"]:
        raise ValueError("CLI belum membandingkan blok Auth tujuan.")
    blocked = []
    for change in plan["changes"]:
        path = ".".join(change["path"])
        if path not in allowed:
            print(f"::notice::Selisih CLI di luar pengaturan P1c dilewati: {path}")
            continue
        if change["class"] not in ("update", "local_only", "remote_only"):
            blocked.append(path)
    if blocked:
        raise ValueError("Tunda pemasangan. PM perlu meninjau selisih CLI: " + ", ".join(sorted(blocked)))


def differences(actual, desired):
    changed = {}
    for key, value in desired.values():
        if key not in actual:
            raise ValueError("Supabase tidak mengembalikan kolom " + key)
        current = actual[key]
        if key == "uri_allow_list" and isinstance(current, str):
            if sorted(s.strip() for s in current.split(",")) == sorted(value.split(",")):
                continue
        if type(current) is not type(value) or current != value:
            changed[key] = value
    return changed


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def auth_api(ref, changes=None, *, environment="staging"):
    check_ref(ref, environment)
    url = f"https://api.supabase.com/v1/projects/{ref}/config/auth"
    headers = {"Authorization": "Bearer " + os.environ["SUPABASE_ACCESS_TOKEN"],
               "Content-Type": "application/json"}
    body = None if changes is None else json.dumps(changes).encode()
    request = Request(url, headers=headers, data=body, method="GET" if changes is None else "PATCH")
    with build_opener(NoRedirect()).open(request, timeout=45) as response:
        if changes is None:
            return json.load(response)


def main(environment="staging"):
    if environment == "prod":
        config = prod_config()
        with tempfile.TemporaryDirectory() as directory:
            workdir = Path(directory)
            (workdir / "supabase").mkdir()
            (workdir / "supabase/config.json").write_text(json.dumps(config))
            remote = config["remotes"]["prod"]
            synchronize(environment, workdir, remote["project_id"], remote["auth"])
    elif environment == "staging":
        synchronize(environment, WORKDIR, configured_ref(), STAGING["auth"])
    else:
        raise ValueError("Lingkungan Auth tidak dikenal.")


def synchronize(environment, workdir, ref, auth):
    if ref is None:
        return
    if not os.environ.get("SUPABASE_ACCESS_TOKEN"):
        if environment == "prod":
            raise ValueError("Token Auth Prod belum diisi.")
        print("::warning::Auth Staging dilewati. Isi repository secret SUPABASE_ACCESS_TOKEN.")
        return
    desired = fields(auth)
    allowed = set(desired)
    google = auth["external"]["google"]
    if google["enabled"]:
        allowed.update(("auth.external.google.client_id", "auth.external.google.secret"))
        for key in ("client_id", "secret"):
            if not os.environ.get(f"SUPABASE_AUTH_EXTERNAL_GOOGLE_{key.upper()}"):
                raise ValueError("Lengkapi kedua secret Google sebelum mengaktifkannya.")
    diff = subprocess.run(["pnpm", "exec", "supabase", "config", "diff", "--remote=" + ref,
                           "--workdir", str(workdir), "--output-format", "json"],
                          capture_output=True, check=True)
    check_plan(json.loads(diff.stdout), allowed, environment)
    api_options = {"environment": environment}
    changes = differences(auth_api(ref, **api_options), desired)
    for key, value in changes.items():
        print(f"{key} → {value}", flush=True)
    if google["enabled"]:
        for key in ("client_id", "secret"):
            changes["external_google_" + key] = os.environ[f"SUPABASE_AUTH_EXTERNAL_GOOGLE_{key.upper()}"]
        print("Kredensial Google akan disinkronkan.", flush=True)
    if changes:
        auth_api(ref, changes, **api_options)
    attempts = 5 if changes else 1
    for attempt in range(attempts):
        if attempt:
            time.sleep(3)
        try:
            remaining = differences(auth_api(ref, **api_options), desired)
        except HTTPError as error:
            if (error.code not in (408, 429) and error.code < 500) or attempt + 1 == attempts:
                raise
            continue
        except (URLError, TimeoutError):
            if attempt + 1 == attempts:
                raise
            continue
        if not remaining:
            break
        if attempt + 1 == attempts:
            raise ValueError("Baca ulang gagal untuk " + ", ".join(remaining))
    print(f"Baca ulang Auth {environment.title()} cocok.")


if __name__ == "__main__":
    try:
        main(*sys.argv[1:])
    except HTTPError as error:
        sys.exit(f"Management API mengembalikan HTTP {error.code}.")
    except (subprocess.CalledProcessError, URLError, TimeoutError):
        sys.exit("Gagal menghubungi Supabase atau membaca diff CLI. Periksa token dan izin.")
    except (KeyError, ValueError) as error:
        sys.exit(str(error))
