import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeTrack, audioDefaults, crossedGoal, OrbitAudio, readAudioPreferences } from '../src/audio-engine.ts';
import { scores } from '../src/ambient-score.ts';

test('聲音預設靜候手勢，音量校正且播放偏好可保存',()=>{
  assert.deepEqual(readAudioPreferences(null),audioDefaults);
  const saved=readAudioPreferences({music:2,effects:-2,wanted:true,muted:true,track:'custom'});
  assert.equal(saved.music,1);assert.equal(saved.effects,0);assert.equal(saved.track,'beginning');
  assert.equal(readAudioPreferences(JSON.parse(JSON.stringify(saved))).wanted,true);
  assert.equal(readAudioPreferences({music:NaN}).music,.25);
});

test('場景曲目與手動選曲獨立，只有從門檻下跨越才成立',()=>{
  assert.equal(activeTrack(audioDefaults,'orbit'),'orbit');
  assert.equal(activeTrack({...audioDefaults,automatic:false,track:'universe'},'orbit'),'universe');
  assert.equal(crossedGoal(99,100,100),true);
  assert.equal(crossedGoal(100,103,100),false);
  assert.ok(Object.values(scores).every(score=>score.tempo>=60&&score.tempo<=75&&score.chords.length>=4));
});

test('單一 AudioContext 處理播放、交叉淡化、節流、靜音與釋放',async t=>{
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const instances=[];
  const nodes=[];
  const param=()=>({value:0,setValueAtTime(value){this.value=value;},linearRampToValueAtTime(value){this.value=value;},
    exponentialRampToValueAtTime(value){this.value=value;},cancelScheduledValues(){}});
  class Node {
    gain=param();threshold=param();knee=param();ratio=param();attack=param();release=param();
    frequency=param();detune=param();Q=param();delayTime=param();
    released=false;
    constructor(kind){this.kind=kind;nodes.push(this);}
    connect(dest){return dest;}
    disconnect(){this.released=true;}
    start(){}
    stop(){this.onended?.({});}
  }
  class Context {
    state='suspended';currentTime=0;destination=new Node('destination');
    constructor(){instances.push(this);}
    createGain(){return new Node('gain');} createDynamicsCompressor(){return new Node('compressor');}
    createOscillator(){return new Node('oscillator');} createDelay(){return new Node('delay');}
    createBiquadFilter(){return new Node('filter');}
    async resume(){this.state='running';} async suspend(){this.state='suspended';} async close(){this.state='closed';}
  }
  const original=globalThis.AudioContext;
  globalThis.AudioContext=Context;
  try {
    const engine=new OrbitAudio();
    engine.configure(audioDefaults,'beginning',false);
    assert.equal(instances.length,0);
    assert.equal(await engine.activate(),true);
    engine.configure(audioDefaults,'beginning',true);
    assert.equal(nodes.filter(n=>n.kind==='filter'&&!n.released).length,1);
    engine.configure(audioDefaults,'orbit',true);
    engine.configure(audioDefaults,'universe',true);
    assert.equal(instances.length,1);
    assert.equal(nodes.filter(n=>n.kind==='filter'&&!n.released).length,2);
    t.mock.timers.tick(1600);
    assert.equal(nodes.filter(n=>n.kind==='filter'&&!n.released).length,1);
    assert.ok(engine.cue('plan'));
    assert.equal(engine.cue('blocked'),undefined);
    instances[0].currentTime+=.2;
    assert.ok(engine.cue('blocked'));
    engine.configure({...audioDefaults,muted:true},'universe',true);
    assert.equal(nodes.filter(n=>n.kind==='filter'&&!n.released).length,0);
    assert.equal(engine.cue('plan'),undefined);
    engine.configure(audioDefaults,'orbit',false);
    assert.equal(nodes.filter(n=>n.kind==='filter'&&!n.released).length,0);
    engine.setVisible(false);
    assert.equal(instances[0].state,'suspended');
    engine.dispose();
    assert.equal(instances[0].state,'closed');
    const count=nodes.length;t.mock.timers.tick(10000);assert.equal(nodes.length,count);
    delete globalThis.AudioContext;
    assert.equal(await new OrbitAudio().activate(),false);
  } finally {
    if (original===undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext=original;
  }
});
