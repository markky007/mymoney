import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import ts from 'typescript';
const js=ts.transpileModule(await readFile('tests/fixtures/ui-preview.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {summary,categories,entries}=await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:960}});let hold=false;let release;let gate=Promise.resolve();
await page.route('**/api/**',async route=>{if(hold)await gate;const path=new URL(route.request().url()).pathname;await route.fulfill({json:{ok:true,data:path==='/api/categories'?categories:path==='/api/settings'?{defaultSalarySatang:5000000}:path==='/api/setup'?{available:false}:path==='/api/transactions'?{entries,totals:summary,hasMonthlyEntries:true}:summary}});});
const results=[];
for(const theme of ['light','dark']){
 await page.emulateMedia({colorScheme:theme});
 for(const route of ['month','transactions']){
  hold=true;gate=new Promise(resolve=>{release=resolve;});
  await page.goto(`http://127.0.0.1:3100/${route}?month=2026-11`);
  const loading=page.getByRole('status',{name:'กำลังโหลดข้อมูล'});await loading.waitFor();
  results.push({theme,route,loadingLayout:await loading.getAttribute('data-layout'),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});
  await page.screenshot({path:`output/playwright/foundation/after/loading-${route}-${theme}.png`,fullPage:true});
  hold=false;release();await page.locator(route==='month'?'.month-hero':'.entry-list').waitFor();
 }
 await page.getByRole('button',{name:'เพิ่มรายการ',exact:true}).click();await page.getByRole('dialog').waitFor();
 const close=page.getByRole('dialog').getByRole('button',{name:'ปิด',exact:true});await page.keyboard.press("Tab");await close.focus();
 results.push({theme,focus:await close.evaluate(el=>{const s=getComputedStyle(el);return{width:s.outlineWidth,style:s.outlineStyle,offset:s.outlineOffset}})});
 const input=page.getByRole('textbox',{name:/จำนวนเงิน/});await page.getByRole('dialog').getByRole('combobox').selectOption('demo-0');await input.fill('0.001');await page.getByRole('button',{name:'บันทึกรายการ',exact:true}).click();await page.locator('.field-message').waitFor();
 await page.getByRole('dialog').screenshot({path:`output/playwright/foundation/after/validation-${theme}.png`});
 results.push({theme,invalid:await input.getAttribute('aria-invalid'),tabular:await input.evaluate(el=>getComputedStyle(el).fontVariantNumeric)});
 await page.emulateMedia({reducedMotion:'reduce'});results.push({theme,reducedMotion:await close.evaluate(el=>getComputedStyle(el).transitionDuration)});
 page.once('dialog',dialog=>dialog.accept());await close.click();
 await page.emulateMedia({reducedMotion:'no-preference'});
}
await writeFile('output/playwright/foundation/states.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));await browser.close();
