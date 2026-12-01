import {chromium} from 'playwright';
import ts from 'typescript';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const fixture=ts.transpileModule(await readFile('tests/fixtures/ui-preview.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const f=await import(`data:text/javascript;base64,${Buffer.from(fixture).toString('base64')}`);
const batch=process.argv[2],stage=process.argv[3],root=`output/system-premium/${batch}/${stage}`;await mkdir(root,{recursive:true});
const browser=await chromium.launch();const page=await browser.newPage();page.on('dialog',d=>d.accept());let mode='normal';const results=[];
const cats=[...f.categories,{...f.categories[0],id:'unused',name:'หมวดสมมติที่ยังไม่มีประวัติ',referenced:0}];
const templates=[{id:'recurring-1',category_id:cats[0].id,amount_satang:45000,day_of_month:15,note:'ข้อมูลสมมติสำหรับตรวจ UI',active:1,effective_month:'2027-01'},{id:'recurring-2',category_id:cats[4].id,amount_satang:300000,day_of_month:28,note:'',active:0,effective_month:'2027-01'}];
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname;const data=path==='/api/categories'?(mode==='onboarding'?[]:cats):path==='/api/settings'?{defaultSalarySatang:5000000,currency:'THB',timezone:'Asia/Bangkok'}:path==='/api/setup'?{available:mode==='onboarding'}:path==='/api/recurring'?templates:path==='/api/trends'?{...f.history,months:f.history.months.map((m,i)=>({...m,month:`2027-${String(i+1).padStart(2,'0')}`}))}:path.endsWith('/snapshot')?null:path==='/api/transactions'?{entries:f.entries,totals:{incomeSatang:5500000,expenseSatang:2750000,savingSatang:1500000},hasMonthlyEntries:true}:{...f.summary,month:'2027-12'};await route.fulfill({json:{ok:true,data}});});
const surfaces={A:[['categories','/settings?section=categories'],['recurring','/settings']],B:[['entry-add','/month'],['entry-edit','/month'],['budget','/month'],['salary','/month'],['category-add','/settings?section=categories'],['category-edit','/settings?section=categories'],['archive','/settings?section=categories'],['delete','/settings?section=categories']],C:[['expense','/trends?year=2027'],['portfolio','/trends?year=2027&tab=portfolio']],D:[['general','/settings'],['recurring-editor','/settings']],E:[['onboarding','/month']],F:[['month','/month'],['transactions','/transactions'],['settings','/settings'],['categories','/settings?section=categories'],['expense','/trends?year=2027'],['portfolio','/trends?year=2027&tab=portfolio']]};
for(const theme of ['light','dark'])for(const width of [390,768,1280])for(const [name,path] of surfaces[batch]){
 mode=name==='onboarding'?'onboarding':'normal';await page.setViewportSize({width,height:960});await page.emulateMedia({colorScheme:theme});await page.goto(`http://127.0.0.1:3100${path}${path.includes('?')?'&':'?'}month=2027-12`);await page.getByRole('heading',{level:1}).waitFor();await page.waitForFunction(()=>document.querySelectorAll('[role="status"][aria-label="กำลังโหลดข้อมูล"]').length===0);await page.evaluate(()=>document.fonts.ready);
 if(['categories','category-add','category-edit','archive','delete'].includes(name))await page.getByRole('heading',{name:'หมวดงบของคุณ',exact:true}).waitFor();
 if(name==='recurring'||name==='recurring-editor')await page.getByRole('button',{name:'แก้ไขรายการประจำ',exact:true}).first().waitFor();
 if(batch==='C'||['expense','portfolio'].includes(name))await page.locator('.chart-section').first().waitFor();
 let trigger;
 if(batch==='B'){
  trigger=name==='entry-add'?page.getByRole('button',{name:'เพิ่มรายการ',exact:true}):name==='entry-edit'?page.locator('.recent-card .entry-actions button').first():name==='budget'?page.getByRole('button',{name:'ตั้งงบเดือนนี้',exact:true}):name==='salary'?page.getByRole('button',{name:'แก้เงินเดือน',exact:true}):name==='category-add'?page.getByRole('button',{name:'เพิ่มหมวด',exact:true}):name==='category-edit'?page.locator('.category-actions').first().getByRole('button',{name:'แก้ไข',exact:true}):name==='archive'?page.getByRole('button',{name:'เก็บถาวร',exact:true}).first():page.getByRole('button',{name:'ลบ',exact:true}).last();
  await trigger.click();
 }
 if(name==='recurring-editor')await page.getByRole('button',{name:'แก้ไขรายการประจำ',exact:true}).first().click();
 let target=page.locator('main');let checks={};
 if(batch==='B'){
  const dialog=page.getByRole('dialog');if(name==='budget'&&width>=1024){target=page.locator('.budget-editor');}else{
   await dialog.waitFor();target=dialog;const bounds=await dialog.boundingBox();checks.fits=!!bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=961;
   for(let i=0;i<6;i++)await page.keyboard.press('Tab');checks.focusTrap=await dialog.evaluate(el=>el.contains(document.activeElement));
   const action=dialog.locator('.actions button.primary,.actions button.danger').last();await action.scrollIntoViewIfNeeded();const a=await action.boundingBox();checks.actionReachable=!!a&&a.y>=0&&a.y+a.height<=961;
   checks.scrollLocked=await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY==='hidden'||getComputedStyle(document.body).overflowY==='hidden');await page.mouse.click(0,0);checks.backdropPreserved=await dialog.isVisible();
  }
 }
 await page.keyboard.press('Tab');
 const focusable=target.locator('button,input,select,textarea,summary,[tabindex="0"]').first();if(await focusable.count())await focusable.focus();
 const focus=await focusable.count()?await focusable.evaluate(el=>{const s=getComputedStyle(el);return{style:s.outlineStyle,width:s.outlineWidth}}):null;
 const controls=await target.locator('button,input,select,textarea').evaluateAll(nodes=>nodes.filter(el=>el.getBoundingClientRect().height>0&&!el.disabled).map(el=>({tag:el.tagName,type:el.type,name:el.getAttribute('aria-label')||el.textContent?.trim().slice(0,35),height:(el.type==='checkbox'?el.closest('label'):el).getBoundingClientRect().height})));
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);await target.screenshot({path:`${root}/${name}-${theme}-${width}.png`});
 if(batch==='C'){const toggle=page.locator('.chart-data-toggle').first();await toggle.click();checks.tableAlternative=await page.locator('.chart-section').first().getByRole('table').isVisible();await page.locator('.chart-section').first().screenshot({path:`${root}/${name}-table-${theme}-${width}.png`});}
 if(batch==='B'&&!(name==='budget'&&width>=1024)){await page.keyboard.press('Escape');await page.getByRole('dialog').waitFor({state:'detached'});checks.escClosed=true;checks.focusReturned=await trigger.evaluate(el=>document.activeElement===el);}
 results.push({name,theme,width,overflow,focus,controls,...checks});
}
await writeFile(`${root}/checks.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({batch,stage,captures:results.length,overflow:results.filter(r=>r.overflow).map(r=>[r.name,r.theme,r.width]),small:results.filter(r=>r.width===390).flatMap(r=>r.controls.filter(c=>c.height<44).map(c=>({name:r.name,...c}))),dialogFailures:batch==='B'?results.filter(r=>r.fits===false||r.focusTrap===false||r.actionReachable===false||r.focusReturned===false):[]}));await browser.close();
