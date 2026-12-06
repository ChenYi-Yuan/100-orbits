import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const before = process.argv.includes('--before');
const folder = process.env.ORBITS_VISUAL_OUT ?? `artifacts/phase-05/${before ? 'before' : 'after'}`;
const version = JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const file = pathToFileURL(resolve('dist-offline/100-Orbits.html')).href;
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const row = (p,title) => p.locator('.orbit-node').filter({has:p.getByText(title,{exact:true})});
try {
  for (const [width,height] of [[1920,1080],[1440,900],[1280,720],[768,1024],[390,844]]) {
    const p = await browser.newPage({ viewport: {width,height}, offline:true, reducedMotion:'reduce', acceptDownloads:true });
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    p.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
    await p.goto(file);
    await p.getByText(before ? 'v2.0.0-beta.1' : `v${version}`,{exact:true}).waitFor();
    const shot = name => p.screenshot({path:`${folder}/${width}-${name}.png`});
    if (!before) {
      const hero = p.locator('.universe-home');
      assert.equal(await hero.evaluate(el=>el.scrollWidth-el.clientWidth),0);
      await button(p,'開始我的星空旅程').click();
      await button(p,/帶入我的課表/).waitFor();
      await button(p,'開始我的星空旅程').click();
    }
    await shot('home');
    await button(p,before ? /先探索百軌/ : '探索示範星圖').click();
    await p.locator('.template-picks button').first().click();
    await button(p,'跳過').click();
    await p.locator('.course.available').first().click();
    await shot('workspace');
    if (!before) {
      assert.equal(await p.locator('main > header').evaluate(el=>el.scrollWidth-el.clientWidth),0);
      const heights=await p.locator('.orbit-node').evaluateAll(nodes=>[...new Set(nodes.map(node=>Math.round(node.getBoundingClientRect().height)))]);
      assert.deepEqual(heights,[112]);
      assert.equal(await p.locator('.course-head em').first().evaluate(el=>getComputedStyle(el).whiteSpace),'nowrap');
      const filters=p.locator('.filter-pills');
      assert.equal(await button(filters,'待分類').count(),0);
      await button(filters,'專業深化').click();
      await p.getByLabel('修課性質',{exact:true}).selectOption('required');
      assert.doesNotMatch(await row(p,'資料結構').getAttribute('class'),/orbit-filtered/);
      assert.match(await row(p,'計算機概論').getAttribute('class'),/orbit-filtered/);
      await shot('filters');
      await button(filters,'全部顯示').click();
      await p.getByLabel('修課性質',{exact:true}).selectOption('all');
      if (await button(p,'學分總覽').isVisible()) await button(p,'學分總覽').click();
      await p.getByText('學習軌道分布',{exact:true}).waitFor();
      const overview=p.locator('.track-overview');
      assert.match(await overview.innerText(),/核心基礎\s+3 \/ 26 學分/);
      await shot('dashboard');
      if (width<=900) await button(p,'關閉總覽').click();
      await button(p,'模擬選課模式').click();
      await button(p,'查看更多：計算機概論').click();
      await button(p,'編輯 計算機概論').click();
      const editor=p.locator('.course-editor');
      const credits=await editor.getByLabel('學分',{exact:true}).boundingBox();
      const track=await editor.getByLabel('學習軌道',{exact:true}).boundingBox();
      assert.ok(credits && track && (credits.y+credits.height<=track.y || credits.x+credits.width<=track.x));
      await shot('editor');
      await editor.getByLabel('學習軌道').selectOption('exploration');
      assert.equal(await editor.getByLabel('修課性質').inputValue(),'required');
      await button(p,'儲存課程').click();
      assert.match(await row(p,'計算機概論').innerText(),/跨域探索\s*必修/);
      await button(p,'關閉詳情').click();
      await button(p,/生成專屬星圖海報/).click();
      const exportEvent=p.waitForEvent('download');
      await button(p,/下載高畫質星圖/).click();
      const image=await readFile(await (await exportEvent).path());
      assert.equal(image.readUInt32BE(16),1600);
      assert.equal(image.readUInt32BE(20),1000);
      await shot('atlas');
      await button(p,'返回編輯星軌').click();
    }
    await button(p,'返回啟動頁').click();
    await shot('saved');
    if (!before) {
      await button(p,'繼續我的星空旅程').click();
      await p.reload();
      await button(p,'繼續我的星空旅程').click();
      assert.match(await row(p,'計算機概論').innerText(),/跨域探索\s*必修/);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,before?'baseline':'Golden Universe');
    await p.close();
  }
  if (!before) {
    const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'no-preference'});
    await p.goto(file);
    const motion=p.locator('.universe-stars');
    assert.equal(await motion.evaluate(node=>getComputedStyle(node).animationPlayState),'running');
    await button(p,'暫停星空動態').click();
    assert.equal(await motion.evaluate(node=>getComputedStyle(node).animationPlayState),'paused');
    await button(p,'播放星空動態').click();
    await button(p,'開始我的星空旅程').click();
    await button(p,'帶入我的課表').click();
    await p.getByLabel('貼上課程文字').fill('大一上\n舊課程,2,跨域與實務\n新課程,3,必修,跨域探索');
    await p.getByLabel('第 3 列學習軌道').selectOption('specialization');
    await button(p,'確認匯入課綱').click();
    if (await button(p,'跳過').isVisible()) await button(p,'跳過').click();
    await button(p.locator('.filter-pills'),'待分類').click();
    await p.getByLabel('修課性質',{exact:true}).selectOption('unspecified');
    assert.doesNotMatch(await row(p,'舊課程').getAttribute('class'),/orbit-filtered/);
    assert.match(await row(p,'新課程').getAttribute('class'),/orbit-filtered/);
    assert.match(await p.locator('.track-overview').innerText(),/待分類課程已計入課綱學分/);
    await p.screenshot({path:`${folder}/1440-unclassified.png`});
    await p.close();
    const server=await preview({base:'/100-orbits/',preview:{host:'127.0.0.1',port:0}});
    try {
      const online=await browser.newPage({acceptDownloads:true,reducedMotion:'reduce'});
      await online.goto(server.resolvedUrls.local[0]);
      const download=online.waitForEvent('download');
      await online.getByRole('link',{name:'下載離線版'}).click();
      assert.deepEqual(await readFile(await (await download).path()),await readFile(resolve('dist-offline/100-Orbits.html')));
      await online.close();
    } finally { await server.close(); }
  }
} finally { await browser.close(); }
