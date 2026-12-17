"""Dry-run the operator's aggregate-only comparison on disposable SQLite files."""
import sqlite3,tempfile,os
from pathlib import Path
src=Path('dev04er2/input-schema.sql').read_text()
ddl=Path('dev04er2/migration.sql').read_text()
sql=Path('pre3b/compare.sql').read_text()
with tempfile.TemporaryDirectory() as d:
    os.chdir(d)
    for name in ['rehearsal','after']:
        db=sqlite3.connect(name+'.sqlite')
        db.executescript(src+"INSERT INTO device VALUES('demo','synthetic','https://demo.invalid/',1,1,1);")
        if name=='after':db.executescript(ddl)
        db.close()
    def compare():
        db=sqlite3.connect('file:rehearsal.sqlite?mode=ro',uri=True)
        result=[r[0] for stmt in sql.split(';') for r in db.execute(stmt)]
        db.close()
        return result
    assert compare()==['ok','ok',0,0,0,0]
    db=sqlite3.connect('after.sqlite')
    db.executescript('UPDATE device SET due=NULL,epoch=1;')
    db.close()
    assert compare()==['ok','ok',1,1,1,0]
    print('Private SQLite comparison template: exact preservation and negative due/epoch control PASS')
