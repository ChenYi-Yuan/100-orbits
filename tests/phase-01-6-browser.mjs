import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const packageVersion = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version;

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const offline = resolve('dist-offline/100-Orbits.html');
const file = pathToFileURL(offline).href;
const moved = join(await mkdtemp(join(tmpdir(), 'orbits-moved-')), '100-Orbits.html');
await copyFile(offline, moved);
const profile = await mkdtemp(join(tmpdir(), 'orbits-profile-'));
const config = {executablePath:chrome, headless:true, acceptDownloads:true};
const publicUrl = process.env.ORBITS_TEST_URL;
const server = publicUrl ? undefined : await preview({base:'/100-orbits/',preview:{host:'127.0.0.1',port:4196,strictPort:true}});
const browser = await chromium.launch(config);

function monitor(page, offlineMode = false) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type()==='error') errors.push(message.text()); });
  page.on('request', request => { if (offlineMode && /^https?:/.test(request.url())) errors.push(request.url()); });
  page.setDefaultTimeout(40000);
  return () => assert.deepEqual(errors, []);
}
const button = (p, name) => p.getByRole('button', {name});
const course = (p, title) => p.locator('.course').filter({has:p.getByText(title,{exact:true})});
const start = p => button(p,/查看範本/).click();
async function download(page, click) {
  const event = page.waitForEvent('download');
  await click();
  const result = await event;
  return {name:result.suggestedFilename(), bytes:await readFile(await result.path())};
}
async function exportJson(page) {
  return JSON.parse((await download(page,()=>button(page,'JSON').click())).bytes.toString());
}
async function importJson(page, data) {
  await button(page,'匯入課表').click();
  await button(page,'AI JSON 匯入').click();
  await page.locator('.modal textarea').fill(JSON.stringify(data));
  await button(page,'驗證並生成星圖').click();
  assert.equal(await page.locator('.modal').count(),0);
}
async function poster(page) {
  await page.locator('.poster-side').click();
  assert.equal(await page.locator('canvas').count(),1);
  for(let i=0;i<3;i++) await button(page,/切換星圖配色/).click();
  const {bytes} = await download(page,()=>button(page,/下載高畫質星圖/).click());
  assert.equal(bytes.readUInt32BE(16),1600);
  assert.equal(bytes.readUInt32BE(20),1000);
  await button(page,/返回編輯星軌/).click();
}
try {
  const online = await browser.newPage();
  const onlineCheck = monitor(online);
  assert.equal((await online.goto(publicUrl ?? 'http://127.0.0.1:4196/100-orbits/')).status(),200);
  assert.equal(await online.getByText('v'+packageVersion,{exact:true}).count(),1);
  const html = await download(online,()=>online.getByRole('link',{name:'下載離線版'}).click());
  assert.equal(html.name,'100-Orbits.html');
  assert.deepEqual(html.bytes,await readFile(offline));
  await start(online);
  const one=course(online,'微積分（一）'), two=course(online,'微積分（二）');
  assert.match(await two.getAttribute('class'),/locked/);
  await one.click(); await two.click(); await two.click();
  assert.equal(await online.locator('.radar b').innerText(),'3');
  await button(online,'模擬選課模式').click();
  await online.locator('.title-editor input').fill('雙向移轉星圖');
  const data=await exportJson(online);
  assert.equal(data.title,'雙向移轉星圖');
  assert.equal(data.courses.find(c=>c.title==='微積分（一）').status,'completed');
  assert.equal(data.courses.find(c=>c.title==='微積分（二）').status,'planned');
  assert.ok(data.courses.find(c=>c.title==='微積分（二）').prerequisites.length);
  await poster(online);

  let local=await chromium.launchPersistentContext(profile,{...config,offline:true});
  let page=local.pages()[0] ?? await local.newPage();
  let check=monitor(page,true);
  await page.goto(file);
  assert.equal(await page.getByText('v'+packageVersion,{exact:true}).count(),1);
  assert.equal(await page.getByRole('link',{name:'下載離線版'}).count(),0);
  await start(page);
  assert.equal(await button(page,'分享').count(),0);
  for(const [key,count] of [['design',39],['scm',34],['mech',42],['cs',36]]) {
    await page.locator('header select').selectOption(key);
    assert.equal(await page.locator('.course').count(),count);
  }
  await importJson(page,data);
  assert.deepEqual(await exportJson(page),data);
  await page.reload();
  await button(page,'繼續目前星圖').click();
  assert.deepEqual(await exportJson(page),data);
  await poster(page);
  check();
  await local.close();
  local=await chromium.launchPersistentContext(profile,{...config,offline:true});
  page=local.pages()[0] ?? await local.newPage();
  check=monitor(page,true);
  await page.goto(file);
  await button(page,'繼續目前星圖').click();
  assert.deepEqual(await exportJson(page),data);
  await page.locator('.title-editor input').fill('離線編輯後回傳');
  await page.locator('.add-node').first().click();
  const after=await exportJson(page);
  assert.equal(after.courses.length,data.courses.length+1);
  await importJson(online,after);
  assert.deepEqual(await exportJson(online),after);
  check();
  await local.close();
  onlineCheck();

  for(const [name,exe] of [['Chrome',chrome],['Edge',edge]]) {
    const testBrowser = await chromium.launch({...config,executablePath:exe});
    try {
      const tab=await testBrowser.newPage({offline:true});
      const verify=monitor(tab,true);
      await tab.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}}));
      await tab.goto(pathToFileURL(moved).href);
      assert.match(await tab.locator('link[rel=icon]').getAttribute('href'),/^data:image\/svg/);
      await button(tab,/開始創造/).click();
      await tab.locator('.add-node').first().click();
      await tab.locator('.add-node').nth(1).click();
      const first=tab.locator('.course').nth(0), second=tab.locator('.course').nth(1);
      tab.once('dialog',dialog=>dialog.accept('先修測試'));
      await first.dblclick();
      await tab.keyboard.press('Escape');
      assert.equal(await first.locator('strong').innerText(),'先修測試');
      await first.click(); await second.click();
      assert.match(await second.getAttribute('class'),/locked/);
      await second.click(); await first.click();
      assert.match(await first.getAttribute('class'),/available/);
      await first.click(); await second.click();
      assert.match(await second.getAttribute('class'),/available/);
      tab.once('dialog',dialog=>dialog.accept('DELETE'));
      await second.dblclick();
      const backup=await exportJson(tab);
      assert.equal(backup.courses.length,1);
      assert.equal(backup.courses[0].title,'先修測試');
      verify();
      console.log(name + ' moved file:// + offline + blocked storage: PASS');
    } finally { await testBrowser.close(); }
  }
  console.log('PASS: release subpath, identical HTML download, offline profiles, 4 templates, editing, reload/reopen, PNG, bidirectional JSON, zero browser/network errors');
} finally {
  await browser.close();
  await server?.close();
}
