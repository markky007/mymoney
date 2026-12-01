import {chromium,webkit} from 'playwright';
import ts from 'typescript';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const js=ts.transpileModule(await readFile('tests/fixtures/ui-preview.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {summary,categories,entries}=await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const stage=process.argv[2]||'before',root=`output/playwright/transactions-pilot/${stage}`;await mkdir(root,{recursive:true});const results=[];
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch();const page=await browser.newPage();let mode='normal',release,gate=Promise.resolve();
 const mixed=[entries[0],{...entries[1],occurredOn:entries[0].occurredOn},entries[4],{...entries[0],id:'synthetic-income',type:'income',incomeKind:'extra',categoryName:null,categoryId:null,kind:null,note:'รายได้เสริมสมมติ'}];
 await page.route('**/api/**',async route=>{if(mode==='loading')await gate;if(mode==='error'){await route.fulfill({status:500,json:{ok:false,error:{code:'INTERNAL',message:'โหลดรายการไม่สำเร็จ'}}});return;}
 const path=new URL(route.request().url()).pathname;
 const list=mode==='long'?[{...mixed[0],categoryName:'หมวดภาษาไทยชื่อยาวสำหรับตรวจการจัดวางโดยไม่ตัดข้อมูล',note:'ข้อมูลสมมติข้อความยาว '.repeat(24),amountSatang:9999999999}]:mode.includes('empty')?[]:mixed;
 const data=path==='/api/categories'?categories:path==='/api/settings'?{defaultSalarySatang:5000000,currency:'THB',timezone:'Asia/Bangkok'}:path==='/api/setup'?{available:false}:path==='/api/transactions'?{entries:list,totals:{incomeSatang:500000,expenseSatang:1325050,savingSatang:500000},hasMonthlyEntries:mode!=='empty'}:summary;
 await route.fulfill({json:{ok:true,data}});});
 for(const theme of ['light','dark']){
  await page.emulateMedia({colorScheme:theme});
  for(const width of engine==='chromium'?[390,768,1280]:[390]){
   await page.setViewportSize({width,height:960});await page.goto('http://127.0.0.1:3100/transactions?month=2026-11');await page.locator('.entry-list').waitFor();await page.evaluate(()=>document.fonts.ready);
   results.push({engine,theme,width,...await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('main button,main select,main input')].map(el=>({name:el.getAttribute('aria-label')||el.labels?.[0]?.textContent.trim()||el.textContent.trim(),tag:el.tagName,height:el.getBoundingClientRect().height})),money:[...document.querySelectorAll('.amount,.list-totals strong')].map(el=>({text:el.textContent,tabular:getComputedStyle(el).fontVariantNumeric,clipped:el.scrollWidth>el.clientWidth}))}))});
   await page.screenshot({path:`${root}/${engine}-${theme}-${width}.png`,fullPage:true});
   if(engine==='chromium'){await page.locator('.filters').screenshot({path:`${root}/toolbar-${theme}-${width}.png`});await page.locator('.transactions-panel').screenshot({path:`${root}/list-${theme}-${width}.png`});}
  }
  if(engine==='chromium'){
   await page.setViewportSize({width:390,height:960});
   for(const state of ['empty','filtered-empty','long']){mode=state;await page.goto(`http://127.0.0.1:3100/transactions?month=2026-11${state==='filtered-empty'?'&kind=expense&categoryId=demo-0':''}`);await page.locator(state==='long'?'.entry-list':'.transactions-panel .empty').waitFor();results.push({engine,theme,state,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});await page.locator('.transactions-panel').screenshot({path:`${root}/${state}-${theme}.png`});}
   mode='loading';gate=new Promise(resolve=>{release=resolve;});await page.goto('http://127.0.0.1:3100/transactions?month=2026-11');await page.locator('.loading').waitFor();await page.locator('.loading').screenshot({path:`${root}/loading-${theme}.png`});mode='normal';release();await page.locator('.entry-list').waitFor();
   mode='error';await page.reload();await page.locator('main .notice.error').waitFor();await page.locator('main .notice.error').screenshot({path:`${root}/error-${theme}.png`});mode='normal';await page.reload();await page.locator('.entry-list').waitFor();await page.keyboard.press('Tab');
   for(const selector of ['.filters select','.entry-actions button']){const target=page.locator(selector).first();await target.focus();results.push({engine,theme,focus:selector,...await target.evaluate(el=>{const s=getComputedStyle(el);return{style:s.outlineStyle,width:s.outlineWidth,offset:s.outlineOffset}})});}
   await page.locator('.transactions-panel').screenshot({path:`${root}/focus-${theme}.png`});
  }
 }
 await browser.close();
}
await writeFile(`${root}/checks.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({captures:results.length,overflow:results.filter(r=>r.overflow||r.scrollWidth>r.viewport),smallControls:results.flatMap(r=>(r.controls||[]).filter(c=>c.height<44).map(c=>({engine:r.engine,theme:r.theme,...c}))),moneyFailures:results.flatMap(r=>(r.money||[]).filter(m=>!m.tabular.includes('tabular-nums')||m.clipped))}));
