"""Reproducible, offline-only C-R.3 archive. No deployment or network."""
from pathlib import Path
import hashlib
import re
import sys
import zipfile

root = Path(__file__).resolve().parent
public = root / 'public'
policy = ("default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; "
          "style-src 'self' 'unsafe-inline'; connect-src 'none'; worker-src 'none'; "
          "form-action 'none'; object-src 'none'; frame-src 'none'")
def build(output):
    with zipfile.ZipFile(output,'x') as archive:
        for path in sorted(public.rglob('*')):
            if not path.is_file():continue
            assert not path.is_symlink()
            data=path.read_bytes()
            if path.name=='index.html':
                html=data.decode()
                html,n=re.subn(r'(<script[^>]*id="bikeServiceFirebaseConfig"[^>]*>).*?(</script>)',
                               r'\1{}\2',html,flags=re.S)
                assert n==1
                html=re.sub(r'<link[^>]*https://fonts[.][^>]*>', '', html)
                html=html.replace('<head>',f'<head><meta http-equiv="Content-Security-Policy" content="{policy}">')
                data=html.encode()
            if path.name=='push-config.js':
                data=b"window.bsPushConfig=Object.freeze({url:'',publicKey:''});"
            info=zipfile.ZipInfo(path.relative_to(public).as_posix())
            info.create_system=3
            info.external_attr=0o100644<<16
            archive.writestr(info,data)
    print(hashlib.sha256(output.read_bytes()).hexdigest(),output)

if __name__=='__main__':
    build(Path(sys.argv[1]))
