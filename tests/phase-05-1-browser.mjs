import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';
import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';

const folder='artifacts/phase-05-1';
await mkdir(folder,{recursive:true});
const server=await preview({base:'/100-orbits/',preview:{host:'127.0.0.1',port:0}});
const local=pathToFileURL(resolve('dist-offline/100-Orbits.html')).href;
const button=(page,name)=>page.getByRole('button',{name,exact:typeof name==='string'});
const meter=p=>p.evaluate(()=>audioProbe.map(probe=>({state:probe.ctx.state,filters:probe.filters.map(f=>f.frequency.value),osc:probe.osc,master:probe.gains[0]?.gain.value})));
const track=(page,value)=>page.locator(`.audio-popover[data-track="${value}"]`).waitFor();
const panel=page=>page.getByRole('region',{name:'星際音樂播放器'});
const pauseBetweenCues=page=>page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,155)));
const profiles=[['Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'],['Edge','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']];

try {
  for (const [browserName, executablePath] of profiles) {
    const browser=await chromium.launch({executablePath});
    try {
      for (const [width,height,offline] of [[1440,900,false],[390,844,true]]) {
        const p=await browser.newPage({viewport:{width,height},offline,reducedMotion:offline?'reduce':'no-preference',acceptDownloads:true});
        const errors=[];
        p.on('pageerror',error=>errors.push(error.message));
        p.on('request',request=>{if(offline&&/^https?:/.test(request.url())) errors.push(request.url());});
        await p.addInitScript(()=>{
          window.audioProbe=[];
          const Native=window.AudioContext;
          window.AudioContext=class extends Native {
            constructor(){super();this.entry={ctx:this,gains:[],filters:[],osc:0};audioProbe.push(this.entry);}
            createGain(){const node=super.createGain();this.entry.gains.push(node);return node;}
            createBiquadFilter(){const node=super.createBiquadFilter();this.entry.filters.push(node);return node;}
            createOscillator(){this.entry.osc++;return super.createOscillator();}
          };
        });
        await p.goto(offline?local:server.resolvedUrls.local[0]);
        await p.getByText('v2.0.0-beta.3',{exact:true}).waitFor();
        const toggle=()=>button(p,'聲音控制').click();
        await toggle();
        await track(p,'beginning');
        assert.deepEqual(await meter(p),[]);
        assert.equal(await panel(p).getByLabel('背景音樂音量',{exact:true}).inputValue(),'25');
        await button(p,'播放音樂').click();
        await button(p,'暫停音樂').waitFor();
        await p.waitForFunction(()=>audioProbe[0]?.ctx.state==='running'&&audioProbe[0].osc>0);
        await panel(p).getByLabel('互動音效音量',{exact:true}).press('ArrowRight');
        assert.equal(await panel(p).getByLabel('互動音效音量',{exact:true}).inputValue(),'31');
        await p.screenshot({path:`${folder}/${browserName.toLowerCase()}-${width}-home-player.png`});
        const picker=panel(p).getByLabel('曲目',{exact:true});
        await picker.selectOption('universe');await track(p,'universe');
        await button(p,'下一首').click();await track(p,'beginning');
        await button(p,'上一首').click();await track(p,'universe');
        assert.equal(await panel(p).getByLabel('自動場景配樂').isChecked(),false);
        await panel(p).getByLabel('自動場景配樂').check();await track(p,'beginning');
        await toggle();
        await button(p,'探索示範星圖').click();await p.locator('.template-picks button').first().click();
        await button(p,'跳過').click();
        const header=p.locator('.orbit-toolbar');
        assert.equal(await header.evaluate(node=>node.scrollWidth-node.clientWidth),0);
        await toggle();await track(p,'orbit');
        await p.waitForFunction(()=>audioProbe[0].filters.some(filter=>filter.frequency.value===1550));
        await p.screenshot({path:`${folder}/${browserName.toLowerCase()}-${width}-workspace-player.png`});
        await p.keyboard.press('Escape');
        const course=title=>p.locator('.orbit-node').filter({has:p.getByText(title,{exact:true})}).locator('.course');
        const filtersBefore=(await meter(p))[0].filters.length;
        await course('資料結構').click();
        await pauseBetweenCues(p);
        await course('計算機概論').click();
        await pauseBetweenCues(p);
        await course('計算機概論').click();
        assert.match(await course('計算機概論').getAttribute('class'),/planned/);
        await pauseBetweenCues(p);
        await course('計算機程式設計').click();
        assert.match(await course('資料結構').getAttribute('class'),/available/);
        assert.equal((await meter(p))[0].filters.length,filtersBefore);
        await button(p,/生成專屬星圖海報/).click();
        const pending=p.waitForEvent('download');
        await button(p,/下載高畫質星圖/).click();
        const png=await readFile(await (await pending).path());
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1600,1000]);
        await toggle();await track(p,'universe');
        await p.waitForFunction(()=>audioProbe[0].filters.some(filter=>filter.frequency.value===2650));
        await button(p,'全域靜音').click();
        await p.waitForFunction(()=>audioProbe[0].gains[0].gain.value===0);
        await button(p,'全域靜音').click();
        await button(p,'返回編輯星軌').click();
        await toggle();await track(p,'orbit');
        await button(p,'暫停音樂').click();
        const filters=(await meter(p))[0].filters.length;
        await panel(p).getByLabel('曲目',{exact:true}).selectOption('universe');
        await button(p,'返回啟動頁').click();
        await toggle();await track(p,'universe');
        await button(p,'播放音樂').waitFor();
        assert.equal((await meter(p))[0].filters.length,filters);
        await button(p,'播放音樂').click();await button(p,'暫停音樂').waitFor();
        await p.evaluate(()=>{
          Object.defineProperty(document,'hidden',{value:true,configurable:true});
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await p.waitForFunction(()=>audioProbe[0].ctx.state==='suspended');
        await p.evaluate(()=>{
          Object.defineProperty(document,'hidden',{value:false,configurable:true});
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await p.waitForFunction(()=>audioProbe[0].ctx.state==='running');
        assert.equal((await meter(p)).length,1);
        await p.reload();await toggle();await track(p,'universe');
        await button(p,'恢復播放').waitFor();
        assert.deepEqual(await meter(p),[]);
        assert.equal(await panel(p).getByLabel('互動音效音量',{exact:true}).inputValue(),'31');
        await button(p,'恢復播放').click();await button(p,'暫停音樂').waitFor();
        await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})));
        await p.waitForFunction(()=>audioProbe[0].ctx.state==='closed');
        assert.deepEqual(errors,[]);
        await p.close();
        console.log(`PASS ${browserName} ${width}×${height} ${offline?'file:// offline':'Pages preview'}`);
      }
      if (browserName==='Chrome') {
        const p=await browser.newPage({offline:true});
        await p.addInitScript(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;});
        await p.goto(local);
        await button(p,'聲音控制').click();await button(p,'播放音樂').click();
        await p.getByText('瀏覽器暫時無法播放聲音。',{exact:true}).waitFor();
        await button(p,'聲音控制').click();
        await button(p,'探索示範星圖').click();await p.locator('.template-picks button').first().click();
        await button(p,'跳過').click();await p.locator('.course.available').first().click();
        assert.equal(await p.locator('.course.completed').count(),1);
        await p.close();
        console.log('PASS unavailable AudioContext leaves course interaction available');
      }
    } finally { await browser.close(); }
  }
} finally { await server.close(); }
