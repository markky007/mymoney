import {webkit,chromium,devices,expect} from '@playwright/test';
import {categories,entries,summary,history} from '../../../tests/fixtures/ui-preview.ts';
entries.forEach((e,i)=>{e.occurredOn='2026-11-'+String(20-Math.floor(i/2)).padStart(2,'0')});
entries[0].recurringTemplateId='recurring-demo';entries[1].archivedAt='2026-11-21';
if(process.env.STRESS){entries[2].categoryName='หมวดสมมติชื่อยาวสำหรับตรวจการแสดงผลบนมือถือ';entries[2].amountSatang=9999999999;entries[2].note='โน้ตยาวสำหรับตรวจการแสดงผล '.repeat(8);}
for(const engine of [webkit,chromium]) {
 const browser=await engine.launch(); const page=await browser.newPage({...devices['iPhone 17']});
 await page.route('**/api/**',r=>{const p=new URL(r.request().url()).pathname;const data=p==='/api/categories'?categories:p==='/api/settings'?{defaultSalarySatang:5000000}:p==='/api/setup'?{available:false}:p==='/api/recurring'?[]:p==='/api/trends'?history:p.endsWith('/snapshot')?null:p==='/api/transactions'?{entries,totals:{incomeSatang:5500000,expenseSatang:2750000,savingSatang:1500000},hasMonthlyEntries:true}:summary;return r.fulfill({json:{ok:true,data}})});
 for(const width of [320,402,874,1440]) {
  await page.setViewportSize({width,height:width===874?402:874});
  for(const path of ['/transactions','/month','/settings']) {
   await page.goto('http://127.0.0.1:3000'+path+'?month=2026-11');
   await expect(page.getByRole('heading',{level:1})).toBeVisible();
   await expect(page.getByRole('status',{name:'กำลังโหลดข้อมูล',exact:true})).toHaveCount(0);
   await page.evaluate(()=>document.fonts.ready);
   if(path==='/transactions') {await expect(page.locator('.transaction-date')).toHaveCount(3);await expect(page.getByRole('listitem')).toHaveCount(6);for(const b of await page.locator('.transaction-row .entry-actions button').all()){const box=await b.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);}}
   const fonts=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);const families=[s.getPropertyValue('--font-numerals').trim(),s.getPropertyValue('--font-thai').split(',')[0].trim()];const span=document.createElement('span');span.style.cssText='position:absolute;visibility:hidden;font:32px '+s.fontFamily+';font-variant-numeric:tabular-nums';document.body.append(span);const widths=[...'0123456789'].map(n=>{span.textContent=n;return span.getBoundingClientRect().width});span.remove();return {loaded:families.map(f=>document.fonts.check('500 16px '+f)),numericSpread:Math.max(...widths)-Math.min(...widths)};});
   expect(fonts.loaded).toEqual([true,true]);expect(fonts.numericSpread).toBeLessThan(0.1);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   if(path!=='/settings'&&width<1024) {
    const input=await page.locator('.month-bar input').boundingBox(), current=await page.getByRole('button',{name:'เดือนปัจจุบัน',exact:true}).boundingBox();
    expect(current.y).toBe(input.y);expect(current.height).toBe(48);expect(input.height).toBe(48);
    const add=page.getByRole('button',{name:'เพิ่มรายการ',exact:true});
    if(await add.count()) expect((await add.boundingBox()).y).toBe((await page.locator('.page-title').boundingBox()).y);
    const note=await page.locator('.month-bar p').count()?await page.locator('.month-bar p').boundingBox():null;if(note) expect(note.y).toBeGreaterThanOrEqual(current.y+current.height);
   }
   if(path==='/transactions' && (width===402||width===1440)) await page.locator('.transactions-panel').screenshot({path:`output/playwright/transaction-list/list-${engine.name()}-${width}${process.env.STRESS?'-stress':''}.png`,scale:'css'});
   if(width===402||width===874||width===1440) await page.screenshot({path:`output/playwright/transaction-list/after-${engine.name()}-${path.slice(1)}-${width}.png`,fullPage:false,scale:'css'});
  }
 }
 await page.setViewportSize(devices['iPhone 17'].viewport);
 await page.goto('http://127.0.0.1:3000/month?month=2026-11');
 await page.getByRole('button',{name:'เดือนปัจจุบัน',exact:true}).tap();await expect(page).toHaveURL(/month=2026-12/);
 await page.getByRole('button',{name:'เพิ่มรายการ',exact:true}).tap();await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'ปิด',exact:true}).click();await page.goto('http://127.0.0.1:3000/transactions');await page.getByRole('button',{name:/แก้ไข อาหาร/}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'ปิด',exact:true}).click();await page.getByRole('button',{name:/ลบ อาหาร/}).click();await expect(page.getByRole('dialog')).toContainText('ลบรายการนี้?');console.log(engine.name()+': PASS date groups, entry counts, touch targets, responsive layout, edit and delete confirmation');
 await browser.close();
}
