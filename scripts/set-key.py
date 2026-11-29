"""Read a server secret without echo and replace the local, ignored file atomically."""
import getpass
import os
import subprocess
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
if "--dialog" in sys.argv and sys.platform == "darwin":
    prompt = 'text returned of (display dialog "Syötä Vaikutusvahdin OpenRouter-avain. Avain tallentuu vain tämän koneen suojattuun asetustiedostoon." default answer "" with hidden answer with title "Vaikutusvahti – palvelinavain" buttons {"Peruuta", "Tallenna"} default button "Tallenna" cancel button "Peruuta")'
    reply = subprocess.run(["osascript", "-e", prompt], capture_output=True, text=True)
    if reply.returncode:
        sys.exit("Syöttö peruttiin.")
    secret = reply.stdout.strip()
else:
    if not sys.stdin.isatty():
        sys.exit("Avaa komento omassa päätteessä tai käytä macOS-valintaikkunaa.")
    secret = getpass.getpass("OpenRouter-avain (piilotettu): ").strip()
if len(secret) < 15 or any(c.isspace() for c in secret):
    sys.exit("Avain jäi tallentamatta. Tarkista syöte.")
with tempfile.NamedTemporaryFile(mode="w", dir=root, prefix=".env.key-", delete=False) as tmp:
    tmp.write(secret)
os.replace(tmp.name, root / ".env.openrouter")
print("Palvelinavain tallennettu.")
