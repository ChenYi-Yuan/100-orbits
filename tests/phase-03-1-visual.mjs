import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';
import { preview } from 'vite';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const after=process.argv[2]==='after';
const folder='artifacts/phase-03-1/'+(after?'after':'before');
await mkdir(folder,{recursive:true});
const server=await preview({base:'/100-orbits/',preview:{host:'127.0.0.1',port:4199,strictPort:true}});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
  for(const [width,height] of [[1920,1080],[1440,900],[1280,720],[768,1024],[390,844]]) {
    const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    const page=await ctx.newPage();
    page.setDefaultTimeout(30000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4199/100-orbits/');
    await page.getByText(after?'v2.0.0-alpha.3':'v2.0.0-alpha.2',{exact:true}).waitFor();
    await page.getByRole('button',{name:/先探索百軌/}).click();
    await page.locator('.template-picks button').nth(1).click();
    await page.getByRole('button',{name:'跳過',exact:true}).click();
    await page.locator('.course.available').first().click();
    const snapshot = await page.evaluate(()=>{
      const header=document.querySelector('main > header');
      const nodes=[...document.querySelectorAll('.orbit-node')];
      const cards=[...document.querySelectorAll('.course')];
      const credits=cards.map(c=>c.querySelector('em'));
      return { bodyOverflow:document.documentElement.scrollWidth-innerWidth,
        headerOverflow:header.scrollWidth-header.clientWidth,
        heights:[...new Set(nodes.map(c=>Math.round(c.getBoundingClientRect().height)))],
        creditsWrapping:credits.some(el=>getComputedStyle(el).whiteSpace!=='nowrap'),
        nestedButtons:document.querySelectorAll('button button').length,
        integrated:document.querySelectorAll('.orbit-node .course-more').length,
        cards:cards.length };
    });
    if(after) {
      assert.equal(snapshot.bodyOverflow,0);
      assert.equal(snapshot.headerOverflow,0);
      assert.equal(snapshot.heights.length,1);
      assert.equal(snapshot.creditsWrapping,false);
      assert.equal(snapshot.nestedButtons,0);
      assert.equal(snapshot.integrated,snapshot.cards);
      const tools=page.getByText('更多工具',{exact:true});
      await tools.click();
      assert.equal(await page.getByRole('button',{name:'匯入課表',exact:true}).isVisible(),true);
      await page.keyboard.press('Escape');
      assert.equal(await page.getByRole('button',{name:'匯入課表',exact:true}).isVisible(),false);
    }
    await page.screenshot({path:folder+'/'+width+'x'+height+'-canvas.png'});
    const info=after?page.locator('.course-more').first():page.locator('.orbit-node-actions button').first();
    const original=await page.locator('.course').first().getAttribute('class');
    await info.click();
    const inspector=page.getByRole('region',{name:'課程詳情'});
    await inspector.waitFor();
    if(after) {
      assert.equal(await page.locator('.course').first().getAttribute('class'),original);
      const close=page.getByRole('button',{name:'關閉詳情',exact:true});
      const rect=await close.boundingBox();
      assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height);
      await inspector.getByText(/完整直接與間接關聯/).click();
    }
    await page.screenshot({path:folder+'/'+width+'x'+height+'-detail.png'});
    if(after) {
      await page.getByRole('button',{name:'關閉詳情',exact:true}).click();
      assert.equal(await inspector.count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log(after?'after':'before',width,height,JSON.stringify(snapshot));
    await ctx.close();
  }
} finally { await browser.close(); await server.close(); }
