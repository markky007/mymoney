import { chromium } from 'playwright';
import ts from 'typescript';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const js=ts.transpileModule(await readFile('tests/fixtures/ui-preview.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {summary,categories,entries}=await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const stage=process.argv[2]||'before', root=`output/playwright/dashboard-pilot/${stage}`;
await mkdir(root,{recursive:true});
const browser=await chromium.launch();const page=await browser.newPage();let shown=structuredClone(summary);
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname;await route.fulfill({json:{ok:true,data:path==='/api/categories'?categories:path==='/api/settings'?{defaultSalarySatang:5000000,currency:'THB',timezone:'Asia/Bangkok'}:path==='/api/setup'?{available:false}:path==='/api/transactions'?{entries,totals:shown,hasMonthlyEntries:true}:shown}});});
const results=[];
for(const theme of ['light','dark']){
 await page.emulateMedia({colorScheme:theme});
 for(const width of [390,768,1280]){
  await page.setViewportSize({width,height:960});
  for(const route of ['month','']){
   await page.goto(`http://127.0.0.1:3100/${route}?month=${summary.month}`);await page.locator('.month-hero').waitFor();await page.evaluate(()=>document.fonts.ready);
   const metrics=await page.locator('.month-hero').evaluate(el=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,money:Array.from(el.querySelectorAll('strong,dd,small,.notice')).filter(n=>n.textContent.includes('฿')).map(n=>({text:n.textContent,tabular:getComputedStyle(n).fontVariantNumeric,clipped:n.scrollWidth>n.clientWidth}))}));
   results.push({theme,width,route:route||'/',...metrics});
   await page.screenshot({path:`${root}/${route||'root'}-${theme}-${width}.png`,fullPage:true});
   if(route==='month')await page.locator('.month-hero').screenshot({path:`${root}/hero-${theme}-${width}.png`});
  }
 }
 if(stage==='after'){
  await page.setViewportSize({width:390,height:960});
  for(const [name,data] of Object.entries({empty:{...summary,rows:[],incomeSatang:0,salarySatang:0,extraSatang:0,expenseSatang:0,savingSatang:0,expenseRemainingSatang:0},recurring:{...summary,futureRecurringCount:3,futureRecurringSatang:120000},deficit:{...summary,expenseSatang:9999999999,expenseRemainingSatang:-9999999999,recent:entries},long:{...summary,rows:summary.rows.map(r=>({...r,name:'ชื่อหมวดภาษาไทยยาวสำหรับตรวจการจัดวางโดยไม่ตัดจำนวนเงิน',actualSatang:9999999999})),incomeSatang:9999999999,salarySatang:9999999999,expenseSatang:9999999999,expenseRemainingSatang:-9999999999}})){
   shown=data;await page.goto(`http://127.0.0.1:3100/month?month=${summary.month}`);await page.locator('.month-hero').waitFor();
   results.push({theme,state:name,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),badNumbers:await page.locator('.month-hero').evaluate(el=>/NaN|Infinity/.test(el.textContent))});
   await page.locator('.month-hero').screenshot({path:`${root}/${name}-${theme}.png`});
  }
  shown=structuredClone(summary);await page.reload();await page.locator('.month-hero').waitFor();
  await page.keyboard.press('Tab');const salary=page.locator('.month-hero').getByRole('button',{name:'แก้เงินเดือน',exact:true});await salary.focus();
  results.push({theme,focus:await salary.evaluate(el=>{const s=getComputedStyle(el);return{style:s.outlineStyle,width:s.outlineWidth,offset:s.outlineOffset}})});
  await page.screenshot({path:`${root}/focus-${theme}.png`});
 }
}
await writeFile(`${root}/checks.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({captures:results.length,overflow:results.filter(x=>x.overflow||x.scrollWidth>x.viewport),moneyFailures:results.flatMap(x=>(x.money||[]).filter(n=>!n.tabular.includes('tabular-nums')||n.clipped))}));await browser.close();
