import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const server = await preview({base:'/100-orbits/',preview:{host:'127.0.0.1',port:4197,strictPort:true}});
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
const button = (page, name) => page.getByRole('button',{name,exact:true});
const online = 'http://127.0.0.1:4197/100-orbits/';
const offline = pathToFileURL(resolve('dist-offline/100-Orbits.html')).href;
async function assertCredits(page,expected) {
  const summary=button(page,'學分總覽');
  if(await summary.count()) await summary.click();
  const actual=await page.locator('.radar b').innerText();
  if(expected===undefined) assert.notEqual(actual,'0'); else assert.equal(actual,expected);
  if(await page.getByRole('dialog',{name:'學分資訊'}).count()) await button(page,'關閉總覽').click();
}
async function useTool(page,name) {
  const summary=page.getByText('更多工具',{exact:true});
  if(await summary.count()) await summary.click();
  await button(page,name).click();
}
const version = JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
try {
  for (const [width,height,isOffline] of [[1440,900,false],[1280,720,false],[768,1024,false],[390,844,true]]) {
    const context = await browser.newContext({viewport:{width,height},offline:isOffline,acceptDownloads:true,reducedMotion:'reduce'});
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(isOffline&&r.url().startsWith('http')) errors.push(r.url())});
    await page.goto(isOffline?offline:online);
    assert.equal(await page.getByText('v'+version,{exact:true}).count(),1);
    if (isOffline) assert.equal(await page.getByRole('link',{name:'下載離線版'}).count(),0);
    await button(page,'探索示範星圖').click();
    assert.equal(await page.locator('.template-picks button').count(),4);
    await page.locator('.template-picks button').first().click();
    assert.equal(await page.locator('.journey-guide').isVisible(),true);
    await button(page,'下一步').click();
    await button(page,'跳過').click();
    await page.locator('.course.available').first().click();
    await assertCredits(page);
    await page.locator('header .poster-button').click();
    const png = page.waitForEvent('download');
    await page.getByRole('button',{name:/下載高畫質星圖/}).click();
    const image=await readFile(await (await png).path());
    assert.equal(image.readUInt32BE(16),1600);
    assert.equal(image.readUInt32BE(20),1000);
    await page.getByRole('button',{name:/返回編輯星軌/}).click();
    await page.reload();
    await button(page,'繼續我的星空旅程').click();
    assert.equal(await page.locator('.journey-guide').count(),0);
    await assertCredits(page);

    await button(page,'返回啟動頁').click();
    await button(page,'建立新星圖').click();
    await button(page,'帶入我的課表').click();
    await page.getByLabel('課綱名稱（選填）').fill('測試課綱');
    const field=page.getByLabel('貼上課程文字');
    await field.fill('大一上\n程式設計，3，必修\n大一下\n資料結構,-1,專業選修');
    assert.match(await page.locator('.batch-scroll').innerText(),/學分必須/);
    assert.equal(await button(page,'確認匯入課綱').isDisabled(),true);
    await field.fill('大一上\n程式設計，3，必修\n大一下\n資料結構,3,專業選修');
    assert.equal(await page.locator('.batch-scroll tbody tr').count(),2);
    page.once('dialog',dial=>dial.dismiss());
    await button(page,'確認匯入課綱').click();
    assert.equal(await page.getByRole('dialog').isVisible(),true);
    page.once('dialog',dial=>dial.accept());
    await button(page,'確認匯入課綱').click();
    assert.equal(await page.locator('.course').count(),2);
    await button(page,'編輯課綱模式').click();
    await page.locator('.course').first().click();
    await assertCredits(page,'3');
    const json = page.waitForEvent('download');
    await useTool(page,'JSON');
    const data=await readFile(await (await json).path(),'utf8');
    assert.equal(JSON.parse(data).title,'測試課綱');
    await useTool(page,'匯入課表');
    await button(page,'進階：JSON 匯入').click();
    await page.getByLabel('貼上課綱 JSON').fill(data);
    page.once('dialog',dial=>dial.accept());
    await button(page,'驗證並生成星圖').click();
    await assertCredits(page,'3');

    await button(page,'返回啟動頁').click();
    await button(page,'建立新星圖').click();
    page.once('dialog',dial=>dial.accept());
    await button(page,'從空白開始').click();
    await page.locator('.add-node').nth(0).click();
    await page.locator('.add-node').nth(1).click();
    await page.locator('.course').nth(0).click();
    await page.locator('.course').nth(1).click();
    assert.match(await page.locator('.course').nth(1).getAttribute('class'),/locked/);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,isOffline?'file:// offline':'release preview');
    await context.close();
  }
} finally { await browser.close(); await server.close(); }
