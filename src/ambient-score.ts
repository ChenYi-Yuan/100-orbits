export const scores = {
  beginning: { title:'The Beginning', zh:'初始星光', tempo:64,
    chords:[[45,52,55,60,64],[41,48,52,57,60],[48,55,59,62,64],[43,50,55,57,62]],
    motifs:[[64,67,71],[60,64,67],[62,64,71],[62,67,69]], accent:.72 },
  orbit: { title:'Along the Orbit', zh:'沿著軌道', tempo:68,
    chords:[[45,52,55,59,64],[48,55,59,62,67],[40,47,55,57,62],[41,48,52,55,60]],
    motifs:[[64,67,69],[62,67,71],[59,62,67],[60,64,67]], accent:.38 },
  universe: { title:'My Own Universe', zh:'屬於我的宇宙', tempo:72,
    chords:[[48,55,59,64,67],[43,50,57,59,64],[45,52,55,60,67],[41,48,55,57,64]],
    motifs:[[64,67,72],[62,67,71],[64,69,72],[64,67,72]], accent:.89 },
} as const;

export type Scene = keyof typeof scores;
export type Track = Scene | 'custom';
export const scenes = Object.keys(scores) as Scene[];
export const fadeTime = 1.5;
export const midi = (note:number) => 440 * 2 ** ((note - 69) / 12);

export const cueLabels = {
  complete:'點亮課程', plan:'設定預選', unlock:'先修解鎖', blocked:'擋修提示',
  undo:'復原', atlas:'星圖誕生', goal:'達成目標', download:'下載海報',
} as const;
export type Cue = keyof typeof cueLabels;

// Each tuple is delay, MIDI note, release length, and relative dynamic.
export const cues: Record<Cue, readonly (readonly [number,number,number,number])[]> = {
  complete:[[0,69,.22,.67],[.08,76,.27,.54]], plan:[[0,64,.16,.47],[.08,67,.2,.42]],
  unlock:[[0,60,.22,.55],[.11,67,.26,.52],[.22,72,.34,.56]], blocked:[[0,48,.21,.46],[.09,45,.24,.4]],
  undo:[[0,67,.13,.42],[.075,62,.24,.42]], atlas:[[0,64,.48,.5],[.25,69,.64,.49],[.62,67,.64,.33],[.72,72,.72,.48],[1.21,76,.47,.34]],
  goal:[[0,60,.64,.55],[.15,67,.59,.5],[.3,72,.67,.57],[.39,76,.75,.44]], download:[[0,72,.15,.42],[.07,79,.19,.35]],
};

type Voice = { type: OscillatorType; level: number; detune?: number; partial?: number };
const pad: Voice[] = [{type:'triangle',level:.68,detune:-5},{type:'sine',level:.32,detune:6}];
const keys: Voice[] = [{type:'triangle',level:.76},{type:'sine',level:.17,partial:2.003},{type:'sine',level:.07,partial:3.02}];

function note(ctx:BaseAudioContext, out:AudioNode, pitch:number, at:number, length:number, level:number, sustained:boolean) {
  const envelope=ctx.createGain();
  const end=at+length;
  const attack=sustained?Math.min(1.8,length*.2):.024;
  const decay=sustained?Math.min(1.2,length*.17):Math.min(.15,length*.36);
  const peak=Math.max(.0002,level);
  envelope.gain.value=.0001;
  envelope.gain.setValueAtTime(.0001,at);
  envelope.gain.exponentialRampToValueAtTime(peak,at+attack);
  envelope.gain.exponentialRampToValueAtTime(peak*(sustained?.64:.23),at+attack+decay);
  if (sustained) envelope.gain.setValueAtTime(peak*.64,Math.max(at+attack+decay,end-1.7));
  envelope.gain.exponentialRampToValueAtTime(.0001,end);
  envelope.connect(out);
  const nodes=(sustained?pad:keys).map(voice=>{
    const oscillator=ctx.createOscillator();
    const mix=ctx.createGain();
    oscillator.type=voice.type;
    oscillator.frequency.value=midi(pitch)*(voice.partial??1);
    oscillator.detune.value=voice.detune??0;
    mix.gain.value=voice.level;
    oscillator.connect(mix).connect(envelope);
    oscillator.start(at);oscillator.stop(end+.015);
    oscillator.onended=()=>{oscillator.disconnect();mix.disconnect();};
    return oscillator;
  });
  const last=nodes[nodes.length-1];
  const cleanup=last.onended;
  last.onended=event=>{cleanup?.call(last,event);envelope.disconnect();};
  return () => { for (const node of nodes) { try { node.stop(); } catch { /* Already released. */ } } };
}

export function makeTimbre(ctx:BaseAudioContext, out:AudioNode, scene:Scene) {
  const filter=ctx.createBiquadFilter();
  filter.type='lowpass'; filter.frequency.value=scene==='orbit'?1550:scene==='universe'?2650:2150;
  filter.Q.value=.32;
  filter.connect(out);
  const delay=ctx.createDelay(.5);
  const echo=ctx.createGain();
  delay.delayTime.value=.35;
  echo.gain.value=scene==='universe'?.19:.11;
  filter.connect(delay).connect(echo).connect(out);
  return { input:filter, dispose:()=>{filter.disconnect();delay.disconnect();echo.disconnect();} };
}

export function schedulePhrase(ctx:BaseAudioContext, out:AudioNode, scene:Scene, phrase:number, start:number) {
  const score=scores[scene], beat=60/score.tempo, bars=beat*8;
  const index=phrase%score.chords.length, cycle=Math.floor(phrase/score.chords.length);
  const chord=score.chords[index], melody=score.motifs[index];
  const release=chord.map((pitch,i)=>note(ctx,out,pitch,start+i*.13,bars+.8,.040+(i===0?.013:0),true));
  const pulseLayouts=[[.7,3.15,6.3],[1.6,4.9],[.4,2.8,5.7],[2.05,5.4,7.2]];
  pulseLayouts[(phrase+cycle)%pulseLayouts.length].forEach((offset,i)=>{
    const pitch=melody[(i+cycle)%melody.length];
    release.push(note(ctx,out,pitch,start+beat*offset,Math.min(1.65,.9+beat*.4),.101*score.accent*(i===0?1:.75),false));
  });
  return {duration:bars,stop:()=>release.forEach(cancel=>cancel())};
}

export function scheduleCue(ctx:BaseAudioContext, out:AudioNode, cue:Cue, start:number) {
  const release=cues[cue].map(([delay,pitch,length,level])=>note(ctx,out,pitch,start+delay,length,level*.17,false));
  return ()=>release.forEach(cancel=>cancel());
}
