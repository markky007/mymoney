import {webkit,chromium,devices,expect} from '@playwright/test';
import {categories,entries,summary,history} from '../../../tests/fixtures/ui-preview.ts';
const baseURL=process.env.MOBILE_TEST_URL||'http://127.0.0.1:3000';
let checks=0;
for(const engine of [webkit,chromium]) {
 const browser=await engine.launch();
 for(const locale of ['th-TH-u-ca-buddhist','en-US-u-ca-buddhist']) for(const colorScheme of ['dark','light']) {
  const page=await browser.newPage({...devices['iPhone 17'],locale,colorScheme});
  await page.route('**/api/**',r=>{const p=new URL(r.request().url()).pathname;const data=p==='/api/categories'?categories:p==='/api/settings'?{defaultSalarySatang:5000000}:p==='/api/setup'?{available:false}:p==='/api/recurring'?[]:p==='/api/trends'?history:p.endsWith('/snapshot')?null:p==='/api/transactions'?{entries,totals:{incomeSatang:5500000,expenseSatang:2750000,savingSatang:1500000},hasMonthlyEntries:true}:summary;return r.fulfill({json:{ok:true,data}})});
  for(const width of [320,402,874,1440]) {
   await page.setViewportSize({width,height:width===874?402:874});
   for(const path of ['/month','/transactions','/trends']) {
    await page.goto(baseURL+path+'?month=2026-12');
    await expect(page.getByRole('status',{name:'กำลังโหลดข้อมูล',exact:true})).toHaveCount(0);
    await page.evaluate(()=>document.fonts.ready);
    const picker=page.getByLabel('เลือกเดือน (ค.ศ.)'), field=page.locator('.month-field'), current=page.getByRole('button',{name:'เดือนปัจจุบัน',exact:true});
    await expect(picker).toHaveValue('2026-12');await expect(page.locator('.month-value')).toHaveText('ธันวาคม 2026');
    const f=await field.boundingBox(), c=await current.boundingBox();expect(f.x+f.width).toBeLessThanOrEqual(c.x-8);
    if(width<1024){expect(f.height).toBe(48);expect(c.height).toBe(48);expect(f.y).toBe(c.y);}
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await picker.focus();expect(await field.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
    // Stress native intrinsic sizing beyond its wrapper, as seen on the supplied iOS screenshot.
    await picker.evaluate(el=>{el.style.minWidth='360px';el.style.height='70px';});
    const nativeHit=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.textContent,{x:c.x+c.width/2,y:c.y+c.height/2});
    expect(nativeHit).toBe('เดือนปัจจุบัน');
    await picker.evaluate(el=>el.blur());
    await picker.evaluate(el=>{el.style.minWidth='';el.style.height='';});
    if(width===402&&path==='/month'&&engine===webkit&&locale.startsWith('th-')) await page.locator('.page-head').screenshot({path:`output/playwright/month-picker/header-${colorScheme}.png`,scale:'css'});
    checks++;
   }
  }
  await page.setViewportSize(devices['iPhone 17'].viewport);
  await page.goto(baseURL+'/month?month=2026-12');await expect(page.getByRole('button',{name:'เพิ่มรายการ',exact:true})).toBeVisible();
  await page.getByLabel('เลือกเดือน (ค.ศ.)').fill('2026-11');await expect(page).toHaveURL(/month=2026-11/);await expect(page.locator('.month-value')).toHaveText('พฤศจิกายน 2026');
  await page.getByRole('button',{name:'เดือนปัจจุบัน',exact:true}).tap();await expect(page).toHaveURL(/month=2026-12/);
  await page.getByRole('button',{name:'เพิ่มรายการ',exact:true}).tap();await expect(page.getByRole('dialog')).toBeVisible();
  await page.close();
 }
 await browser.close();console.log(engine.name()+': PASS layouts, Buddhist calendar locales, dark/light themes, native overflow containment, keyboard focus, month navigation and add-entry tap');
}
console.log(`PASS ${checks} page/viewport/locale/theme combinations at ${baseURL}`);
