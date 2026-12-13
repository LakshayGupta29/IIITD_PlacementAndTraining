"""Generate a local Compose configuration without logging passwords."""
import os, secrets, getpass
from pathlib import Path
email=input("Initial administrator email: ").strip().lower()
if not email or '@' not in email or any(c in email for c in "\r\n'\\"): raise SystemExit("Use a valid email address.")
pw=getpass.getpass("Choose administrator password (16+ characters): ")
if len(pw)<16 or len(pw.encode())>72 or any(c in pw for c in "\r\n'\\"):
    raise SystemExit("Use 16 characters to 72 bytes without apostrophes or backslashes.")
p=Path(__file__).resolve().parent/'.env'
with os.fdopen(os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as f:
    for key,value in dict(PGPASSWORD=secrets.token_hex(32),JWT_SECRET=secrets.token_hex(48),INITIAL_ADMIN_EMAIL=email,INITIAL_ADMIN_PASSWORD=pw).items():
        print(f"{key}='{value}'",file=f)
