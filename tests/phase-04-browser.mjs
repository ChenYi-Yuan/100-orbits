import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const folder = process.env.ORBITS_VISUAL_OUT ?? 'artifacts/phase-05/after/atlas-regression';
await mkdir(folder, { recursive:true });
const server = await preview({ base:'/100-orbits/', preview:{ host:'127.0.0.1', port:0 } });
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const click = (p, name) => p.getByRole('button',{ name, exact:typeof name === 'string' }).click();
const openPoster = p => click(p, /生成專屬星圖海報/);
const closePoster = p => click(p,'返回編輯星軌');
const button = (p, name) => p.getByRole('button',{name,exact:true});
const creditTotal = courses => courses.reduce((sum,c)=>sum+c.credits,0);
const errors = [];
const watch = (page, offline = false) => {
  page.on('pageerror', error => errors.push(error.message));
  if (offline) page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
};
async function save(page, name, filename) {
  const pending = page.waitForEvent('download');
  await click(page,name);
  const bytes = await readFile(await (await pending).path());
  if (filename) {
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    assert.equal(bytes.readUInt32BE(16),1600);
    assert.equal(bytes.readUInt32BE(20),1000);
    await writeFile(`${folder}/${filename}.png`,bytes);
  }
  return bytes;
}
async function replace(page, data) {
  await page.getByText('更多工具',{exact:true}).click();
  await click(page,'匯入課表');
  await click(page,'進階：JSON 匯入');
  await page.getByLabel('貼上課綱 JSON').fill(JSON.stringify(data));
  await click(page,'驗證並生成星圖');
}
async function density(page, mode) {
  if (!await page.getByLabel('資訊密度').isVisible()) await click(page,'海報設定');
  await page.getByLabel('資訊密度').selectOption(mode);
}
async function capture(page, data, name, mode='minimal', withIndex = false) {
  await replace(page,data);
  await openPoster(page);
  assert.equal(await page.locator('.atlas-view').getAttribute('data-animating'),'false');
  await density(page,mode);
  await save(page,/下載高畫質星圖/,name);
  const select = page.getByLabel('下載頁面');
  if (withIndex) {
    const options = await select.locator('option').count();
    assert.ok(options > 1);
    for (let pageNumber = 1; pageNumber < options; pageNumber++) {
      await select.selectOption(String(pageNumber));
      await save(page,/下載高畫質星圖/,`${name}-index-${pageNumber}`);
    }
  }
  await closePoster(page);
}

try {
  const online = server.resolvedUrls.local[0];
  const p = await browser.newPage({ viewport:{width:1440,height:900}, reducedMotion:'reduce', acceptDownloads:true });
  watch(p);
  p.on('dialog',dialog=>dialog.accept());
  await p.goto(online);
  await click(p,'探索示範星圖');
  await p.locator('.template-picks button').first().click();
  await click(p,'跳過');
  const samples = {};
  for (const [key, count] of [['cs',36],['design',39],['scm',34],['mech',41]]) {
    if (key !== 'cs') await p.getByLabel('目前課綱').selectOption(key);
    const title = (await p.getByLabel('目前課綱').locator('option:checked').innerText()).split('｜')[0];
    await p.getByText('更多工具',{exact:true}).click();
    const { courses } = JSON.parse(await save(p,'JSON'));
    assert.equal(courses.length,count);
    assert.equal(creditTotal(courses),100);
    samples[key] = { title,goal:100,courses:courses.map(course=>({...course,status:'completed'})) };
  }
  const cs = samples.cs;
  const subset = count => ({ ...cs, courses:cs.courses.map((course,i)=>({...course,status:i < count?'completed':'available'})) });
  await capture(p,{ ...cs, courses:[] },'golden-00');
  for (const count of [2,10,20]) await capture(p,subset(count),`golden-${String(count).padStart(2,'0')}`);
  for (const [key, data] of Object.entries(samples)) await capture(p,data,`golden-${key}-all`,'standard');
  await capture(p,cs,'golden-cs-full','full',true);
  const dense = { title:'跨域專業發展課綱', goal:140, courses:Array.from({length:64},(_,i)=>({
    id:`orbit-${i}`, title:`${['程式設計','互動設計','資料分析','工程實務'][i%4]}研究 ${String(i+1).padStart(2,'0')}`,
    year:Math.floor(i/16)+1, semester:Math.floor(i/8)+1, category:'elective', credits:2,
    status:i<56?'completed':'planned', prerequisites:i>=16?[`orbit-${i-16}`]:[],
  })) };
  await capture(p,dense,'golden-dense-64','full',true);
  const long = { ...dense, courses:dense.courses.slice(0,2).map((course, i)=>({ ...course, status:i?'planned':'completed',
    title:i?'Advanced Interdisciplinary Computational Interaction and Information Visualization Engineering Capstone'
      :'跨領域互動設計與大型資料視覺化系統之使用者體驗及工程實務專題研究' })) };
  await capture(p,long,'golden-long-names','standard',true);

  await openPoster(p);
  await click(p,'海報設定');
  await p.getByLabel('海報標題').fill('把選擇畫成星空');
  await p.getByLabel('署名（選填）').fill('離線測試');
  await p.getByLabel('學習宣言（選填）').fill('每一次選擇，都在定義我的軌跡。');
  await p.getByLabel('顯示生成日期').check();
  await p.getByLabel('配色').selectOption('3');
  await closePoster(p);
  await p.reload();
  await click(p,'繼續我的星空旅程');
  await openPoster(p);
  await click(p,'海報設定');
  assert.equal(await p.getByLabel('海報標題').inputValue(),'把選擇畫成星空');
  assert.equal(await p.getByLabel('署名（選填）').inputValue(),'離線測試');
  assert.equal(await p.getByLabel('配色').inputValue(),'3');
  assert.ok(await p.getByLabel('顯示生成日期').isChecked());
  await save(p,/下載高畫質星圖/,'aurora-personalized');
  await click(p,'還原預設');
  assert.equal(await p.getByLabel('海報標題').inputValue(),'');
  assert.equal(await p.getByLabel('資訊密度').inputValue(),'minimal');
  await p.close();

  const mobile = await browser.newPage({viewport:{width:390,height:844},offline:true,acceptDownloads:true,reducedMotion:'no-preference'});
  watch(mobile,true);
  await mobile.goto(pathToFileURL(resolve('dist-offline/100-Orbits.html')).href);
  await click(mobile,'探索示範星圖');
  await mobile.locator('.template-picks button').first().click();
  if (await button(mobile,'跳過').isVisible()) await click(mobile,'跳過');
  const first = mobile.locator('.course.available').first();
  await first.click();
  await mobile.locator('.course.available').first().click();
  // Hold the animation frame so slow PNG downloads cannot race the skip control.
  await mobile.evaluate(() => {
    const requestFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => document.querySelector('.atlas-view[data-animating="true"]')
      ? 0 : requestFrame(callback);
  });
  await openPoster(mobile);
  assert.equal(await mobile.locator('.atlas-view').getAttribute('data-animating'),'true');
  const immediate = await save(mobile,/下載高畫質星圖/,'golden-offline-two');
  await click(mobile,'跳過動畫');
  await mobile.locator('.atlas-view[data-animating="false"]').waitFor();
  assert.deepEqual(await save(mobile,/下載高畫質星圖/),immediate);
  assert.equal(await mobile.locator('.atlas-view').evaluate(el=>el.scrollWidth-el.clientWidth),0);
  await mobile.screenshot({path:`${folder}/mobile-preview.png`});
  await click(mobile,'海報設定');
  await mobile.getByLabel('資訊密度').selectOption('standard');
  await mobile.screenshot({path:`${folder}/mobile-settings.png`});
  await mobile.keyboard.press('Escape');
  assert.equal(await mobile.getByLabel('資訊密度').count(),0);
  await closePoster(mobile);
  assert.deepEqual(errors,[]);
  console.log('PASS Golden Atlas browser exports, 11 density scenarios, personalization, animation and real offline PNG');
} finally { await browser.close(); await server.close(); }
