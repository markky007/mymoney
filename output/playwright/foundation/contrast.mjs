import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch(); const page=await browser.newPage();
const output=[];
function luminance(hex){const rgb=hex.trim().replace('#',''); const full=rgb.length===3?rgb.split('').map(x=>x+x).join(''):rgb; return [0,2,4].map(i=>parseInt(full.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
for(const theme of ['light','dark']){
 await page.emulateMedia({colorScheme:theme}); await page.goto('http://127.0.0.1:3100/month?month=2026-11');
 const vars=await page.evaluate(()=>Object.fromEntries(['canvas','surface','surface-muted','text','muted','border','control','primary','primary-hover','primary-soft','positive','positive-soft','negative','negative-soft','warning','warning-soft','on-primary','on-primary-muted','danger-fill','danger-hover','on-danger','selection'].map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue('--'+k).trim()])));
 const check=(name,fg,bg,min)=>{const value=ratio(vars[fg],vars[bg]);output.push({theme,name,fg,bg,ratio:+value.toFixed(2),min,pass:value>=min});};
 for(const bg of ['canvas','surface','surface-muted'])for(const fg of ['text','muted','primary','positive','negative','warning'])check('text/status',fg,bg,4.5);
 for(const tone of ['primary','positive','negative','warning']){check('semantic soft text',tone,tone+'-soft',4.5);check('body on soft','text',tone+'-soft',4.5);check('secondary on soft','muted',tone+'-soft',4.5);}
 for(const bg of ['surface','canvas','surface-muted']){check('functional boundary','control',bg,3);check('focus','primary',bg,3);}
 for(const bg of ['primary','primary-hover'])for(const fg of ['on-primary','on-primary-muted'])check('filled primary text',fg,bg,4.5);
 for(const bg of ['danger-fill','danger-hover'])check('filled danger text','on-danger',bg,4.5);
 check('selection','text','selection',4.5);
 for(const bg of ['canvas','surface'])check('decorative separator (exempt)','border',bg,1);
}
await writeFile('output/playwright/foundation/contrast.json',JSON.stringify(output,null,2));
console.log(JSON.stringify({checks:output.length,failures:output.filter(x=>!x.pass),minText:Math.min(...output.filter(x=>x.min===4.5).map(x=>x.ratio)),minFunctional:Math.min(...output.filter(x=>x.min===3).map(x=>x.ratio))})); await browser.close();
