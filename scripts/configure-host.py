"""Prepare the web service's ignored .env file without echoing secrets."""
import argparse
import getpass
import hashlib
import os
import re
import secrets
import sys
import tempfile
from pathlib import Path

def password_verifier(password):
    if not password or len(password) > 256:
        raise ValueError("Anna 1–256 merkin salasana.")
    salt = secrets.token_bytes(16)
    key = hashlib.scrypt(password.encode(), salt=salt, n=16384, r=8, p=1, dklen=32)
    return salt.hex() + ":" + key.hex()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--https-host", required=True, help="Demon julkinen verkkotunnus")
    parser.add_argument("--own-proxy", action="store_true", help="Käynnistä myös Caddy")
    parser.add_argument("--verifier-stdin", action="store_true", help="Lue valmis scrypt-tiiviste")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z0-9]+(?:[.-][a-z0-9]+)*", args.https_host):
        parser.error("Tarkista verkkotunnus.")
    target = Path(".env")
    lines = target.read_text().splitlines() if target.exists() else []
    existing = dict(line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))
    verifier = sys.stdin.readline().strip() if args.verifier_stdin else password_verifier(getpass.getpass("Demon salasana: "))
    if not re.fullmatch(r"[0-9a-f]{32}:[0-9a-f]{64}", verifier):
        parser.error("Salasanan tiiviste on virheellinen.")
    settings = {"VV_PASSWORD_HASH": verifier, "VV_PUBLIC_HOST": args.https_host,
                "VV_HTTPS_ORIGIN": "https://" + args.https_host,
                "AUTH_SECRET": existing.get("AUTH_SECRET") or secrets.token_hex(32)}
    if args.own_proxy:
        settings["COMPOSE_PROFILES"] = "https"
    if not existing.get("OPENROUTER_API_KEY"):
        key = getpass.getpass("OpenRouter-avain: ").strip()
        if not re.fullmatch(r"[A-Za-z0-9_-]{15,}", key):
            parser.error("Tarkista palvelinavain.")
        settings["OPENROUTER_API_KEY"] = key
    discard = {"VV_DEMO_ACCESS", "COMPOSE_PROFILES"} | settings.keys()
    keep = [line for line in lines if line.split("=", 1)[0] not in discard]
    with tempfile.NamedTemporaryFile(mode="w", dir=target.parent, prefix=".env.new-", delete=False) as tmp:
        tmp.write("\n".join(keep + [f"{k}={v}" for k, v in settings.items()]) + "\n")
    os.replace(tmp.name, target)
    print("Palveluasetukset tallennettu.")

if __name__ == "__main__":
    main()
