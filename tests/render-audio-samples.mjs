import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import ts from 'typescript';
import { chromium } from '../node_modules/.phase016/node_modules/playwright-core/index.mjs';

const out='artifacts/phase-05-1';
await mkdir(out,{recursive:true});
const source=await readFile(new URL('../src/ambient-score.ts',import.meta.url),'utf8');
const {outputText:scoreModule}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ES2020}});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try {
  const page=await browser.newPage({acceptDownloads:true,offline:true});
  for (const [scene, filename] of [['beginning','01-The-Beginning.wav'],['orbit','02-Along-the-Orbit.wav'],['universe','03-My-Own-Universe.wav']]) {
    const pending=page.waitForEvent('download');
    const metrics=await page.evaluate(async ({scene,filename,scoreModule})=>{
      const moduleUrl=URL.createObjectURL(new Blob([scoreModule],{type:'text/javascript'}));
      const {schedulePhrase,makeTimbre}=await import(moduleUrl);
      URL.revokeObjectURL(moduleUrl);
      const seconds=34,sampleRate=32000;
      const ctx=new OfflineAudioContext(1,seconds*sampleRate,sampleRate);
      const volume=ctx.createGain(), limit=ctx.createDynamicsCompressor();
      limit.threshold.value=-17;limit.knee.value=18;limit.ratio.value=6;
      volume.connect(limit).connect(ctx.destination);
      // Audition files use a higher monitor gain than the app's default 25% setting.
      volume.gain.setValueAtTime(0,0);volume.gain.linearRampToValueAtTime(.36,1.5);
      volume.gain.setValueAtTime(.36,seconds-3);volume.gain.linearRampToValueAtTime(0,seconds-.15);
      const timbre=makeTimbre(ctx,volume,scene);
      let start=.04,phrase=0;
      while(start<seconds-2) start+=schedulePhrase(ctx,timbre.input,scene,phrase++,start).duration;
      const signal=(await ctx.startRendering()).getChannelData(0);
      const wav=new DataView(new ArrayBuffer(44+signal.length*2));
      const fourCC=(offset,text)=>{for(let i=0;i<4;i++)wav.setUint8(offset+i,text.charCodeAt(i));};
      fourCC(0,'RIFF');wav.setUint32(4,wav.byteLength-8,true);fourCC(8,'WAVE');fourCC(12,'fmt ');
      wav.setUint32(16,16,true);wav.setUint16(20,1,true);wav.setUint16(22,1,true);wav.setUint32(24,sampleRate,true);
      wav.setUint32(28,sampleRate*2,true);wav.setUint16(32,2,true);wav.setUint16(34,16,true);fourCC(36,'data');wav.setUint32(40,signal.length*2,true);
      let peak=0,energy=0;
      for(let i=0;i<signal.length;i++){
        const value=signal[i];peak=Math.max(peak,Math.abs(value));energy+=value**2;
        wav.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,value))*32767),true);
      }
      const url=URL.createObjectURL(new Blob([wav.buffer],{type:'audio/wav'}));
      const link=document.createElement('a');link.href=url;link.download=filename;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      return {peak,rms:Math.sqrt(energy/signal.length),seconds};
    },{scene,filename,scoreModule});
    assert.ok(metrics.peak>.01&&metrics.peak<.5);
    assert.ok(metrics.rms>.003);
    await (await pending).saveAs(`${out}/${filename}`);
    console.log(filename,metrics);
  }
} finally { await browser.close(); }
