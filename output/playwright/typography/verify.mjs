import {webkit,chromium,devices,expect} from '@playwright/test';
import {categories,entries,summary,history} from '../../../tests/fixtures/ui-preview.ts';
for(const engine of [webkit,chromium]) {
 const browser=await engine.launch(); const page=await browser.newPage({...devices['iPhone 17']});
 await page.route('**/api/**',r=>{const p=new URL(r.request().url()).pathname;const data=p==='/api/categories'?categories:p==='/api/settings'?{defaultSalarySatang:5000000}:p==='/api/setup'?{available:false}:p==='/api/recurring'?[]:p==='/api/trends'?history:p.endsWith('/snapshot')?null:p==='/api/transactions'?{entries,totals:{incomeSatang:5500000,expenseSatang:2750000,savingSatang:1500000},hasMonthlyEntries:true}:summary;return r.fulfill({json:{ok:true,data}})});
 for(const width of [320,375,402,440,874,1440]) {
  await page.setViewportSize({width,height:width===874?402:874});
  for(const path of ['/month','/transactions','/trends','/settings']) {
   await page.goto('http://127.0.0.1:3000'+path+'?month=2026-11');
   await expect(page.getByRole('heading',{level:1})).toBeVisible();
   await expect(page.getByRole('status',{name:'กำลังโหลดข้อมูล',exact:true})).toHaveCount(0);
   await page.evaluate(()=>document.fonts.ready);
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
   if(width===402||width===874||width===1440) await page.screenshot({path:`output/playwright/typography/after-${engine.name()}-${path.slice(1)}-${width}.png`,fullPage:false,scale:'css'});
  }
 }
 await page.setViewportSize(devices['iPhone 17'].viewport);
 await page.goto('http://127.0.0.1:3000/month?month=2026-11');
 await page.getByRole('button',{name:'เดือนปัจจุบัน',exact:true}).tap();await expect(page).toHaveURL(/month=2026-12/);
 await page.getByRole('button',{name:'เพิ่มรายการ',exact:true}).tap();await expect(page.getByRole('dialog')).toBeVisible();
 console.log(engine.name()+': PASS 24 page/viewport checks, header alignment, 48px controls, current-month navigation and add-entry tap');
 await browser.close();
}
