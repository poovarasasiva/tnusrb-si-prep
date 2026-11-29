#!/usr/bin/env python3
"""Encrypt the past-paper PDFs so only people with the access phrase can read them.

Plain PDFs live in  _private/pdf/<year>/<name>.pdf   (git-ignored, never published)
Encrypted files go to D4-Question-Papers/enc/<year>/<name>.pdf.enc   (safe to publish)
The key is derived from the phrase in _private/passphrase.txt (created on first run).

Usage:
  python _build/encrypt_pdfs.py            encrypt anything that is not encrypted yet
  python _build/encrypt_pdfs.py --force    re-encrypt everything (new random IVs)
  python _build/encrypt_pdfs.py --rotate   make a NEW phrase and re-encrypt everything
Needs:  pip install cryptography

Format of each .enc file: 12-byte random IV, then AES-256-GCM ciphertext+tag.
The paper id is bound in as authenticated data. The browser (assets/vault.js) does the reverse.
"""
import base64, json, os, pathlib, secrets, sys

try:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
except ImportError:
    sys.exit("Please run:  pip install cryptography")

ROOT = pathlib.Path(__file__).resolve().parent.parent
PRIV = ROOT / "_private"
PASS_FILE, PLAIN = PRIV / "passphrase.txt", PRIV / "pdf"
D4 = ROOT / "D4-Question-Papers"
ENC, VAULT = D4 / "enc", D4 / "vault.json"
PAPERS = ROOT / "_src" / "pyq" / "papers.json"
ITER = 600_000
CHECK_TEXT = b"tnusrb-vault-ok"
ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"  # no look-alike characters


def b64(b):
    return base64.b64encode(b).decode()


def new_phrase():
    return "-".join("".join(secrets.choice(ALPHABET) for _ in range(4)) for _ in range(5))  # ~99 bits


def derive(phrase, salt):
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(phrase.encode())


def main():
    force, rotate = "--force" in sys.argv, "--rotate" in sys.argv
    PRIV.mkdir(exist_ok=True)
    if rotate or not PASS_FILE.exists():
        PASS_FILE.write_text(new_phrase() + "\n", encoding="utf-8")
        print("Created a new access phrase in", PASS_FILE.relative_to(ROOT))
        force = True
    phrase = PASS_FILE.read_text(encoding="utf-8").strip()

    salt = base64.b64decode(json.loads(VAULT.read_text())["salt"]) if VAULT.exists() and not rotate else os.urandom(16)
    key = derive(phrase, salt)
    if VAULT.exists() and not rotate and not force:
        old = base64.b64decode(json.loads(VAULT.read_text())["check"])
        try:
            AESGCM(key).decrypt(old[:12], old[12:], b"vault")
        except Exception:
            sys.exit("The phrase in _private/passphrase.txt does not match the existing vault. Use --rotate to start over.")
    iv = os.urandom(12)
    D4.mkdir(exist_ok=True)
    VAULT.write_text(json.dumps({"v": 1, "iter": ITER, "salt": b64(salt), "check": b64(iv + AESGCM(key).encrypt(iv, CHECK_TEXT, b"vault"))}, indent=1), encoding="utf-8")

    papers = json.loads(PAPERS.read_text(encoding="utf-8"))
    done = skipped = 0
    for p in papers:
        name = p.get("name") or os.path.basename(p["file"]).removesuffix(".enc")
        src = PLAIN / str(p["year"]) / name
        if not src.exists():
            if (ROOT / p["file"]).exists() and not force:
                skipped += 1; continue
            sys.exit(f"Missing plain PDF: {src}")
        dst = ENC / str(p["year"]) / (name + ".enc")
        dst.parent.mkdir(parents=True, exist_ok=True)
        if force or not dst.exists():
            data = src.read_bytes(); iv = os.urandom(12)
            dst.write_bytes(iv + AESGCM(key).encrypt(iv, data, p["id"].encode()))
            done += 1
        p["name"] = name
        p["file"] = f"D4-Question-Papers/enc/{p['year']}/{name}.enc"
        p["mb"] = round(src.stat().st_size / 1048576, 1)
    PAPERS.write_text(json.dumps(papers, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Encrypted {done} file(s), left {skipped} unchanged. {len(papers)} papers in the list.")


if __name__ == "__main__":
    main()
