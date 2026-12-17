"""Read-only input gate. Never print or rewrite the supplied Worker source."""
import argparse
import hashlib
from pathlib import Path
import re

def verify(src, expected):
    valid=bool(re.fullmatch('[a-fA-F0-9]{64}',expected))
    if not valid:
        print(f'BLOCKED expected SHA-256 has {len(expected)} characters, require 64 hexadecimal digits')
    if not src or not src.is_file():
        print('BLOCKED missing Cloudflare-Worker-active.txt')
        return False
    data=src.read_bytes()
    digest=hashlib.sha256(data).hexdigest()
    print('bytes',len(data),'SHA-256',digest)
    if valid and len(data)==6399 and digest==expected.lower():
        print('byte identity confirmed')
        return True
    print('BLOCKED no byte-level confirmation')
    encoding='utf-16' if data.startswith((b'\xff\xfe',b'\xfe\xff')) else 'utf-8-sig'
    try:
        text=data.decode(encoding)
    except UnicodeError:
        print('could not decode as',encoding)
        return False
    print('decoded',encoding,'CRLF',text.count('\r\n'),'LF only',text.count('\n')-text.count('\r\n'))
    lf=text.replace('\r\n','\n').replace('\r','\n')
    for ending,v in [('LF',lf),('CRLF',lf.replace('\n','\r\n'))]:
        raw=v.encode()
        print('diagnostic only UTF-8',ending,len(raw),hashlib.sha256(raw).hexdigest())
    return False

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--file',type=Path)
    args.add_argument('--sha256',required=True)
    opt=args.parse_args()
    raise SystemExit(0 if verify(opt.file,opt.sha256) else 2)
