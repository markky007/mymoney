import { chromium } from 'playwright';
import ts from 'typescript';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const fixture = ts.transpileModule(await readFile('tests/fixtures/ui-preview.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {month,categories,entries,summary,history} = await import(`data:text/javascript;base64,${Buffer.from(fixture).toString('base64')}`);
const stage=process.argv[2] || 'before', root=`output/playwright/foundation/${stage}`;
await mkdir(root,{recursive:true});
const browser=await chromium.launch();
const page=await browser.newPage();
let empty=false;
await page.route('**/api/**', async route=>{
 const path=new URL(route.request().url()).pathname;
 const data=path==='/api/categories'?categories:path==='/api/settings'?{defaultSalarySatang:5000000,currency:'THB',timezone:'Asia/Bangkok'}:path==='/api/setup'?{available:false}:path==='/api/transactions'?{entries:empty?[]:entries,totals:{incomeSatang:5500000,expenseSatang:2750000,savingSatang:1500000},hasMonthlyEntries:!empty}:path==='/api/trends'?history:summary;
 await route.fulfill({json:{ok:true,data}});
});
const checks=[];
for(const theme of ['light','dark']){
 await page.emulateMedia({colorScheme:theme});
 for(const width of [390,768,1280]){
  await page.setViewportSize({width,height:960});
  for(const route of ['month','transactions']){
   await page.goto(`http://127.0.0.1:3100/${route}?month=${month}`);
   await page.locator(route==='month'?'.month-hero':'.entry-list').waitFor();
   await page.evaluate(()=>document.fonts.ready);
   checks.push({theme,width,route,...await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,scheme:getComputedStyle(document.documentElement).colorScheme}))});
   await page.screenshot({path:`${root}/${route}-${theme}-${width}.png`,fullPage:true});
  }
 }
 await page.setViewportSize({width:390,height:960});
 await page.locator('.filters').screenshot({path:`${root}/toolbar-${theme}.png`});
 await page.getByRole('button',{name:'เพิ่มรายการ',exact:true}).click();
 await page.getByRole('dialog').waitFor();
 await page.getByRole('dialog').screenshot({path:`${root}/modal-${theme}.png`});
 await page.getByRole('button',{name:'ปิด',exact:true}).click();
 empty=true;
 await page.reload();
 await page.locator('.empty').waitFor();
 await page.locator('.empty').screenshot({path:`${root}/empty-${theme}.png`});
 empty=false;
}
await writeFile(`${root}/checks.json`,JSON.stringify(checks,null,2));
console.log(JSON.stringify(checks));
await browser.close();
