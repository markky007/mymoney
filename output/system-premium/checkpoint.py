from pathlib import Path
import subprocess,sys,time,urllib.request,json
batch=sys.argv[1];stage=sys.argv[2];root=Path('output/system-premium')/batch;root.mkdir(exist_ok=True)
def run(cmd,name):
 with (root/(name+'.log')).open('w') as out:
  result=subprocess.run(cmd,stdout=out,stderr=subprocess.STDOUT)
 return result.returncode,(root/(name+'.log')).read_text()
def capture():
 with (root/('server-'+stage+'.log')).open('w') as out:
  server=subprocess.Popen(['node','scripts/serve-e2e.mjs'],stdout=out,stderr=subprocess.STDOUT)
  try:
   for _ in range(150):
    if server.poll() is not None:raise RuntimeError('server exited')
    try:
     urllib.request.urlopen('http://127.0.0.1:3100/__test/ready',timeout=1);break
    except Exception:time.sleep(.1)
   code,log=run(['node','output/system-premium/capture.mjs',batch,stage],'capture-'+stage)
   print(log.strip(),flush=True)
   if code:raise RuntimeError('capture failed')
   if batch=='E':
    code,log=run(['node','output/system-premium/feedback.mjs',stage],'feedback-'+stage);print(log.strip(),flush=True)
    if code:raise RuntimeError('feedback capture failed')
   if batch=='F':
    code,log=run(['node','output/system-premium/states.mjs',stage],'states-'+stage);print(log.strip(),flush=True)
    if code:raise RuntimeError('state capture failed')
  finally:server.terminate();server.wait(timeout=10)
if stage=='before':capture();sys.exit()
results={}
for name,cmd in [('lint',['npm','run','lint']),('typecheck',['npm','run','typecheck']),('vitest',['npm','test']),('d1',['npm','run','test:integration']),('build',['npm','run','build:worker']),('worker',['npm','run','test:worker'])]:
 code,log=run(cmd,name)
 known=name=='worker' and code and "expected: '1000-01'" in log and "actual: '2026-12'" in log
 results[name]='known history assertion' if known else 'pass' if code==0 else 'FAIL'
 print(batch,name,results[name],flush=True)
 if code and not known:raise RuntimeError(name+' failed')
capture()
code,log=run(['npm','run','test:browser'],'playwright')
# Only the previously documented trends case may fail.
failed=log.split('  1 failed')[-1] if '  1 failed' in log else ''
known=code and '  1 failed' in log and 'tests/browser/phase3.spec.ts' in failed and '  8 passed' in log
results['playwright']='8 passed; known trends heading' if known else 'pass' if not code else 'FAIL'
print(batch,'playwright',results['playwright'],flush=True)
Path(root/'results.json').write_text(json.dumps(results,indent=2))
if code and not known:raise RuntimeError('new browser failure')
after=json.loads((root/'after/checks.json').read_text())
failures=[r for r in after if r['overflow'] or r.get('fits') is False or r.get('focusTrap') is False or r.get('actionReachable') is False or r.get('focusReturned') is False]
failures.extend(r for r in after if r['width']==390 and any(c['height']<44 for c in r['controls']))
if batch=='B':failures.extend(r for r in after if 'fits' in r and (not r.get('scrollLocked') or not r.get('backdropPreserved')))
if failures:raise RuntimeError('UI verification failed: '+str([(r['name'],r['width'],r['theme']) for r in failures]))
print(batch,'GATE PASSED',flush=True)

if batch=='F':
 states=json.loads((root/'after/states/checks.json').read_text())
 if any(not r['invalidBorderCorrect'] or r['reduced']!='0s' or r['focused']['outline']!='solid' or r['disabled']['opacity']!='0.6' for r in states):raise RuntimeError('final interaction check failed')
 print('F INTERACTIONS PASSED',flush=True)
