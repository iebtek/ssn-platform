"""Pasang pengaturan Auth yang dideklarasikan untuk ssn-staging."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

WORKDIR = Path(__file__).resolve().parent
STAGING = json.loads((WORKDIR / "supabase/config.json").read_text())["remotes"]["staging"]


def check_ref(ref):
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


def check_plan(plan, allowed):
    target = plan["target"]
    check_ref(target["project_ref"])
    if target["local_scope"] != "remotes.staging" or "auth" not in plan["scope"]["present"]:
        raise ValueError("CLI belum membandingkan blok Auth Staging.")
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


def auth_api(ref, changes=None):
    check_ref(ref)
    url = f"https://api.supabase.com/v1/projects/{ref}/config/auth"
    headers = {"Authorization": "Bearer " + os.environ["SUPABASE_ACCESS_TOKEN"],
               "Content-Type": "application/json"}
    body = None if changes is None else json.dumps(changes).encode()
    request = Request(url, headers=headers, data=body, method="GET" if changes is None else "PATCH")
    with build_opener(NoRedirect()).open(request, timeout=45) as response:
        if changes is None:
            return json.load(response)


def main():
    ref = configured_ref()
    if ref is None:
        return
    if not os.environ.get("SUPABASE_ACCESS_TOKEN"):
        print("::warning::Auth Staging dilewati. Isi repository secret SUPABASE_ACCESS_TOKEN.")
        return
    desired = fields(STAGING["auth"])
    allowed = set(desired)
    google = STAGING["auth"]["external"]["google"]
    if google["enabled"]:
        allowed.update(("auth.external.google.client_id", "auth.external.google.secret"))
        for key in ("client_id", "secret"):
            if not os.environ.get(f"SUPABASE_AUTH_EXTERNAL_GOOGLE_{key.upper()}"):
                raise ValueError("Lengkapi kedua secret Google sebelum mengaktifkannya.")
    diff = subprocess.run(["pnpm", "exec", "supabase", "config", "diff", "--remote=" + ref,
                           "--workdir", str(WORKDIR), "--output-format", "json"],
                          capture_output=True, check=True)
    check_plan(json.loads(diff.stdout), allowed)
    changes = differences(auth_api(ref), desired)
    for key, value in changes.items():
        print(f"{key} → {value}", flush=True)
    if google["enabled"]:
        for key in ("client_id", "secret"):
            changes["external_google_" + key] = os.environ[f"SUPABASE_AUTH_EXTERNAL_GOOGLE_{key.upper()}"]
        print("Kredensial Google akan disinkronkan.", flush=True)
    if changes:
        auth_api(ref, changes)
    attempts = 5 if changes else 1
    for attempt in range(attempts):
        if attempt:
            time.sleep(3)
        try:
            remaining = differences(auth_api(ref), desired)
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
    print("Baca ulang Auth Staging cocok.")


if __name__ == "__main__":
    try:
        main()
    except HTTPError as error:
        sys.exit(f"Management API mengembalikan HTTP {error.code}.")
    except (subprocess.CalledProcessError, URLError, TimeoutError):
        sys.exit("Gagal menghubungi Supabase atau membaca diff CLI. Periksa token dan izin.")
    except (KeyError, ValueError) as error:
        sys.exit(str(error))
