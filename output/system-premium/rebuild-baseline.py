from pathlib import Path
import subprocess
files=['src/app/globals.css','src/components/trends/chart-with-table.tsx','src/components/snapshot-form.tsx']
saved={name:Path(name).read_bytes() for name in files}
try:
 for name in files:Path(name).write_bytes(subprocess.check_output(['git','show','ef43a73:'+name]))
 for name,cmd in [('baseline-build',['npm','run','build:worker']),('baseline-bundle',['npx','wrangler','deploy','--dry-run','--outdir','.wrangler/bundle'])]:
  with Path('output/system-premium/C/'+name+'.log').open('w') as out:subprocess.run(cmd,stdout=out,stderr=subprocess.STDOUT,check=True)
 subprocess.run(['python3','output/system-premium/checkpoint.py','C','before'],check=True)
finally:
 for name,value in saved.items():Path(name).write_bytes(value)
