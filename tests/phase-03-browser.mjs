import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const server = await preview({base:'/100-orbits/',preview:{host:'127.0.0.1',port:4198,strictPort:true}});
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const button = (page,name) => page.getByRole('button',{name,exact:true});
const online = 'http://127.0.0.1:4198/100-orbits/';
const file = pathToFileURL(resolve('dist-offline/100-Orbits.html')).href;
const version = JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const row = (p,title) => p.locator('.orbit-node').filter({has:p.getByText(title,{exact:true})});
const done = p => p.locator('.radar b').innerText();
async function openOverview(p) {
  const toggle=button(p,'學分總覽');
  if(await toggle.count()) await toggle.click();
}
async function closeCompactOverview(p) {
  const drawer=p.getByRole('dialog',{name:'學分資訊'});
  if(await drawer.count()) await button(p,'關閉總覽').click();
}
async function tool(p,name) {
  const menu=p.getByText('更多工具',{exact:true});
  if(await menu.count() && !await button(p,name).isVisible()) await menu.click();
  await button(p,name).click();
}
async function save(p,name) {
  const pending=p.waitForEvent('download');
  await tool(p,name);
  return readFile(await (await pending).path());
}
async function importJson(p,data,overwrite=true,legacy=false) {
  await tool(p,'匯入課表');
  await button(p,legacy?'AI JSON 匯入':'進階：JSON 匯入').click();
  await p.locator('.modal textarea').fill(JSON.stringify(data));
  if(overwrite&&!legacy) p.once('dialog',d=>d.accept());
  await button(p,'驗證並生成星圖').click();
  assert.equal(await p.locator('.modal').count(),0);
}
async function checkMechanicalTemplate() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, reducedMotion: 'reduce' });
  try {
    const p = await context.newPage();
    await p.goto(online);
    const title = '機械工程系（智能與控制組）｜100 學分';
    const chooseTemplate = async () => {
      await button(p,'探索示範星圖').click();
      await button(p,title).click();
    };
    await chooseTemplate();
    await button(p,'跳過').click();
    const selection = p.getByLabel('目前課綱');
    assert.equal(await selection.inputValue(),'mech');
    assert.equal(await selection.locator('option:checked').innerText(),title);
    await p.getByRole('heading',{name:title,exact:true}).waitFor();
    assert.deepEqual(await p.locator('.year-label small').allTextContents(),
      ['0/14 CR','0/15 CR','0/16 CR','0/15 CR','0/13 CR','0/10 CR','0/11 CR','0/6 CR']);
    await p.getByText('規劃目標與學分缺口',{exact:true}).click();
    assert.equal(await p.getByText('課綱包含',{exact:true}).locator('..').locator('dd').innerText(),'100');
    await p.getByText('八學期修課分析',{exact:true}).click();
    assert.match(await p.getByRole('button',{name:'定位大三下',exact:true}).locator('..').innerText(),/含 10/);
    const demo = JSON.parse((await save(p,'JSON')).toString());
    assert.equal(demo.courses.length,41);
    assert.equal(demo.courses.reduce((total,course)=>total+course.credits,0),100);
    assert.equal(demo.goal,100);
    await p.getByRole('button',{name:/生成專屬星圖海報/}).click();
    assert.equal(await p.locator('.poster-view canvas').getAttribute('width'),'1600');
    await p.getByRole('button',{name:/返回編輯星軌/}).click();

    // Re-create an alpha.3 save with progress on the removed elective.
    const oldCourse = { id:'機器動力學', title:'機器動力學', credits:2, category:'elective', semester:6, year:3, prerequisites:[], status:'completed' };
    const oldCourses = demo.courses.map(({learningTrack,requirement,...course})=>course);
    oldCourses.splice(oldCourses.findIndex(course=>course.semester===7),0,oldCourse);
    const old = { ...demo, title:'我的機械系課綱', courses:oldCourses, goal:112 };
    await p.evaluate(data=>{
      localStorage.setItem('100-orbits-v05',JSON.stringify(data.courses));
      localStorage.setItem('100-orbits-title',data.title);
      localStorage.setItem('100-orbits-planning-goal',String(data.goal));
    },old);
    const storage = () => p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    const before = await storage();
    await p.reload();
    await button(p,'繼續我的星空旅程').click();
    assert.deepEqual(await storage(),before);
    assert.equal(await done(p),'2');
    await button(p,'返回啟動頁').click();
    p.once('dialog',d=>d.dismiss());
    await chooseTemplate();
    assert.deepEqual(await storage(),before);
    p.once('dialog',d=>d.accept());
    await button(p,title).click();
    assert.equal(await p.locator('.course').count(),41);
    await tool(p,'復原上一步');
    assert.deepEqual(JSON.parse((await save(p,'JSON')).toString()),old);
    await importJson(p,old);
    assert.deepEqual(JSON.parse((await save(p,'JSON')).toString()),old);
    await p.reload();
    await button(p,'繼續我的星空旅程').click();
    assert.deepEqual(JSON.parse((await save(p,'JSON')).toString()),old);
    console.log('PASS mechanical 100-credit demo, alpha.3 storage, overwrite confirmation, undo and 102-credit JSON');
  } finally { await context.close(); }
}
let exported;
try {
  await checkMechanicalTemplate();
  for (const [width,height,isOffline] of [[1440,900,false],[1280,720,false],[768,1024,false],[390,844,false],[390,844,true]]) {
    const ctx=await browser.newContext({viewport:{width,height},offline:isOffline,reducedMotion:'reduce',acceptDownloads:true});
    const p=await ctx.newPage();
    p.setDefaultTimeout(40000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(isOffline&&/^https?:/.test(r.url()))errors.push(r.url())});
    await p.goto(isOffline?file:online);
    assert.equal(await p.getByText('v'+version,{exact:true}).count(),1);
    await button(p,'探索示範星圖').click();
    await p.locator('.template-picks button').first().click();
    await button(p,'跳過').click();
    const calc=row(p,'微積分（一）').locator('.course'), next=row(p,'微積分（二）').locator('.course');
    assert.match(await next.getAttribute('class'),/locked/);
    await button(p,'查看更多：微積分（二）').click();
    const detail=p.getByRole('region',{name:'課程詳情'});
    assert.match(await detail.innerText(),/規劃仍缺少先修/);
    await button(p,'探索關聯').click();
    await p.locator('.orbit-dependencies > path[marker-end]').first().waitFor({state:'attached'});
    assert.match(await row(p,'微積分（一）').getAttribute('class'),/before/);
    assert.match(await row(p,'微積分（二）').getAttribute('class'),/current/);
    assert.match(await row(p,'微積分（一）').locator('.course').getAttribute('class'),/available/);
    await p.getByText(/完整直接與間接關聯/).click();
    await detail.getByRole('button',{name:'微積分（一）',exact:true}).click();
    await button(p,'加入未來路徑').click();
    await detail.getByRole('button',{name:'微積分（二）',exact:true}).click();
    assert.match(await detail.innerText(),/規劃中可望滿足先修/);
    await p.keyboard.press('Escape');
    assert.equal(await detail.count(),0);
    await openOverview(p);
    assert.equal(await done(p),'0');
    await p.getByText('規劃目標與學分缺口',{exact:true}).click();
    await p.getByLabel('專業修課規劃目標',{exact:true}).fill('0');
    await button(p,'儲存目標').click();
    assert.match(await p.getByRole('alert').innerText(),/大於 0/);
    await p.getByLabel('專業修課規劃目標',{exact:true}).fill('90.5');
    await button(p,'儲存目標').click();
    await closeCompactOverview(p);
    await calc.click();
    await next.click();
    await openOverview(p);
    assert.equal(await done(p),'6');
    await closeCompactOverview(p);
    p.once('dialog',d=>{assert.match(d.message(),/下游課程回鎖/);return d.dismiss()});
    await calc.click();
    await openOverview(p);
    assert.equal(await done(p),'6');
    await closeCompactOverview(p);
    p.once('dialog',d=>d.accept());
    await calc.click();
    await openOverview(p);
    assert.equal(await done(p),'0');
    assert.match(await next.getAttribute('class'),/locked/);
    await closeCompactOverview(p);
    await tool(p,'復原上一步');
    await openOverview(p);
    assert.equal(await done(p),'6');
    await closeCompactOverview(p);
    await next.click();
    await openOverview(p);
    assert.match(await p.locator('.orbit-metrics:not(.orbit-secondary-metrics)').innerText(),/預選規劃\s*3/);
    await p.getByText('八學期修課分析',{exact:true}).click();
    await button(p,'定位大四下').click();
    assert.equal(await p.locator('[data-semester="8"].term-dim').count(),0);
    const data=JSON.parse((await save(p,'JSON')).toString());
    assert.equal(data.goal,90.5);
    assert.equal(data.schemaVersion,1);
    assert.equal(data.courses.find(c=>c.title==='微積分（二）').status,'planned');
    exported=data;
    await p.reload();
    await button(p,'繼續我的星空旅程').click();
    await openOverview(p);
    await p.getByText('規劃目標與學分缺口',{exact:true}).click();
    assert.equal(await p.getByLabel('專業修課規劃目標',{exact:true}).inputValue(),'90.5');
    assert.equal(await done(p),'3');
    await closeCompactOverview(p);
    await button(p,'查看更多：微積分（一）').click();
    await button(p,'編輯 微積分（一）').click();
    p.once('dialog',d=>d.dismiss());
    await button(p,'刪除課程').click();
    assert.match(await calc.getAttribute('class'),/completed/);
    p.once('dialog',d=>d.accept());
    await button(p,'刪除課程').click();
    assert.equal(await row(p,'微積分（一）').count(),0);
    await closeCompactOverview(p);
    await tool(p,'復原上一步');
    await openOverview(p);
    assert.equal(await done(p),'3');
    await closeCompactOverview(p);
    await p.locator('.add-node').first().click();
    assert.equal(await button(p,'查看更多：新課程').count(),1);
    const pngPromise=p.waitForEvent('download');
    await p.getByRole('button',{name:/生成專屬星圖海報/}).click();
    await p.getByRole('button',{name:/下載高畫質星圖/}).click();
    const png=await readFile(await (await pngPromise).path());
    assert.equal(png.readUInt32BE(16),1600);
    assert.equal(png.readUInt32BE(20),1000);
    await p.getByRole('button',{name:/返回編輯星軌/}).click();
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,isOffline?'file:// offline':'release preview');
    await ctx.close();
  }
  if(process.env.ORBITS_COMPAT==='1') {
    const ctx=await browser.newContext({acceptDownloads:true});
    const p=await ctx.newPage();
    await p.goto('https://chenyi-yuan.github.io/100-orbits/');
    await p.getByRole('button',{name:/開始創造/}).click();
    await importJson(p,exported,false,true);
    const legacy=JSON.parse((await save(p,'JSON')).toString());
    assert.deepEqual(legacy.courses,exported.courses.map(({learningTrack,requirement,...course})=>course));
    assert.equal(legacy.goal,undefined);
    const next=await ctx.newPage();
    await next.goto(online);
    await button(next,await button(next,'建立新星圖').count()?'建立新星圖':'開始我的星空旅程').click();
    await button(next,'帶入我的課表').click();
    await button(next,'進階：JSON 匯入').click();
    await next.getByLabel('貼上課綱 JSON').fill(JSON.stringify(legacy));
    await button(next,'驗證並生成星圖').click();
    await openOverview(next);
    await next.getByText('規劃目標與學分缺口',{exact:true}).click();
    assert.equal(await next.getByLabel('專業修課規劃目標',{exact:true}).inputValue(),'100');
    assert.equal(await done(next),'3');
    console.log('PASS v1.1.0 round trip: courses preserved, newer classification and goal fields dropped by v1.1.0');
    await ctx.close();
  }
} finally { await browser.close(); await server.close(); }
