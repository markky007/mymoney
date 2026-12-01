import { chromium } from 'playwright';
import ts from 'typescript';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const js=ts.transpileModule(await readFile('tests/fixtures/ui-preview.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {summary,categories,entries}=await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const stage=process.argv[2]||'before', root=`output/playwright/dashboard-batch/${stage}`;
await mkdir(root,{recursive:true});
const browser=await chromium.launch();const page=await browser.newPage();let shown=structuredClone(summary), mode='normal', release;let gate=Promise.resolve();
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname;if(mode==='loading')await gate;if(mode==='error'){await route.fulfill({status:500,json:{ok:false,error:{code:'INTERNAL',message:'โหลดข้อมูลเดือนนี้ไม่สำเร็จ'}}});return;}await route.fulfill({json:{ok:true,data:path==='/api/categories'?categories:path==='/api/settings'?{defaultSalarySatang:5000000,currency:'THB',timezone:'Asia/Bangkok'}:path==='/api/setup'?{available:false}:path==='/api/transactions'?{entries,totals:shown,hasMonthlyEntries:true}:shown}});});
const results=[];
for(const theme of ['light','dark']){
 await page.emulateMedia({colorScheme:theme});
 for(const width of [390,768,1280]){
  await page.setViewportSize({width,height:960});
  for(const route of ['month','']){
   await page.goto(`http://127.0.0.1:3100/${route}?month=${summary.month}`);await page.locator('.month-hero').waitFor();await page.evaluate(()=>document.fonts.ready);
   const metrics=await page.locator('.month-overview').evaluate(el=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,money:Array.from(el.querySelectorAll('strong,dd,small,.notice')).filter(n=>n.textContent.includes('฿')).map(n=>({text:n.textContent,tabular:getComputedStyle(n).fontVariantNumeric,clipped:n.scrollWidth>n.clientWidth}))}));
   results.push({theme,width,route:route||'/',...metrics});
   await page.screenshot({path:`${root}/${route||'root'}-${theme}-${width}.png`,fullPage:true});
   if(route==='month')for(const [block,selector] of [['budget','.budget-grid'],['recent','.recent-card'],['icons','.budget-expense .category-link']])await page.locator(selector).first().screenshot({path:`${root}/${block}-${theme}-${width}.png`});
  }
 }
 await page.setViewportSize({width:390,height:960});
 for(const [name,data] of Object.entries({empty:{...summary,rows:[],recent:[],incomeSatang:0,salarySatang:0,extraSatang:0,expenseSatang:0,savingSatang:0,expenseRemainingSatang:0},mixed:{...summary,recent:[entries[0],entries[4],{...entries[0],id:'synthetic-income',type:'income',incomeKind:'extra',categoryId:null,categoryName:null,kind:null,note:'รายได้เสริมสมมติ'}]},long:{...summary,rows:summary.rows.map(r=>({...r,name:'ชื่อหมวดภาษาไทยยาวสำหรับตรวจการจัดวางโดยไม่ตัดจำนวนเงิน',actualSatang:9999999999,remainingSatang:-9999999999})),recent:[{...entries[0],categoryName:'หมวดรายจ่ายชื่อยาวสำหรับตรวจการจัดวาง',amountSatang:9999999999,note:'รายละเอียดสมมติภาษาไทยยาว '.repeat(10)}]}})){
  shown=data;await page.goto(`http://127.0.0.1:3100/month?month=${summary.month}`);await page.locator('.month-hero').waitFor();
  results.push({theme,state:name,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),badNumbers:await page.locator('.month-overview').evaluate(el=>/NaN|Infinity/.test(el.textContent))});
  for(const [block,selector] of [['budget','.budget-overview'],['recent','.recent-card']])await page.locator(selector).screenshot({path:`${root}/${name}-${block}-${theme}.png`});
 }
 shown=structuredClone(summary);mode='loading';gate=new Promise(resolve=>{release=resolve;});
 await page.goto(`http://127.0.0.1:3100/month?month=${summary.month}`);await page.locator('.loading').waitFor();await page.locator('.loading').screenshot({path:`${root}/loading-${theme}.png`});
 results.push({theme,state:'loading',overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});mode='normal';release();await page.locator('.month-hero').waitFor();
 mode='error';await page.reload();await page.locator('main .notice.error').waitFor();await page.locator('main .notice.error').screenshot({path:`${root}/error-${theme}.png`});mode='normal';
 await page.reload();await page.locator('.month-hero').waitFor();await page.keyboard.press('Tab');
 for(const selector of ['.budget-expense .category-link','.recent-card .entry-actions button']){
  const target=page.locator(selector).first();await target.focus();results.push({theme,focus:selector,...await target.evaluate(el=>{const s=getComputedStyle(el);return{style:s.outlineStyle,width:s.outlineWidth,offset:s.outlineOffset}})});
 }
 await page.locator('.recent-card').screenshot({path:`${root}/focus-${theme}.png`});

}
await writeFile(`${root}/checks.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({captures:results.length,overflow:results.filter(x=>x.overflow||x.scrollWidth>x.viewport),moneyFailures:results.flatMap(x=>(x.money||[]).filter(n=>!n.tabular.includes('tabular-nums')||n.clipped))}));await browser.close();
