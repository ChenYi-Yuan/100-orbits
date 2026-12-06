import { useEffect, useId, useRef, useState } from 'react';
import { AudioLines, ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { cueLabels, scenes, scores, type Cue, type Scene, type Track } from './ambient-score';
import { activeTrack, audioDefaults, audioKey, OrbitAudio, readAudioPreferences, type AudioPreferences } from './audio-engine';
import './audio-controls.css';

export function useOrbitAudio(scene:Scene, customUrl:string) {
  const [engine]=useState(()=>new OrbitAudio(customUrl));
  const [preferences,setPreferences]=useState(()=>{
    try { return readAudioPreferences(JSON.parse(localStorage.getItem(audioKey)??'null'),!!customUrl); }
    catch { return audioDefaults; }
  });
  const [playing,setPlaying]=useState(false);
  const [error,setError]=useState(false);
  const intent=useRef(0);
  const track=activeTrack(preferences,scene);

  function update(change:Partial<AudioPreferences>) {
    const next=readAudioPreferences({...preferences,...change},!!customUrl);
    setPreferences(next);
    engine.configure(next,activeTrack(next,scene),playing);
    try { localStorage.setItem(audioKey,JSON.stringify(next)); } catch { /* Use current settings for this session. */ }
    return next;
  }

  useEffect(()=>{engine.configure(preferences,track,playing);},[engine,preferences,track,playing]);
  useEffect(()=>{
    const visibility=()=>engine.setVisible(!document.hidden);
    const hidden=(event:PageTransitionEvent)=>{ if(event.persisted) engine.setVisible(false); else engine.dispose(); };
    const visible=()=>visibility();
    visibility();
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',hidden);
    window.addEventListener('pageshow',visible);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',hidden);window.removeEventListener('pageshow',visible);
      engine.dispose();
    };
  },[engine]);

  async function togglePlay() {
    const attempt=++intent.current;
    if (playing) { setPlaying(false);update({wanted:false});engine.configure({...preferences,wanted:false},track,false);return; }
    update({wanted:true});
    const enabled=await engine.activate();
    if (intent.current!==attempt) return;
    setError(!enabled);setPlaying(enabled);
  }

  async function toggleEffects() {
    update({effectsOn:!preferences.effectsOn});
    if (!preferences.effectsOn) setError(!await engine.activate());
  }

  async function preview(cue:Cue) {
    if (preferences.muted||!preferences.effectsOn) return;
    const enabled=await engine.activate();
    setError(!enabled);
    if (enabled) engine.cue(cue);
  }

  function toggleMute() {
    update({muted:!preferences.muted});
    if (preferences.muted&&(playing||engine.unlocked)) void engine.activate();
  }

  return {
    engine,preferences,track,playing,error,update,togglePlay,toggleEffects,toggleMute,preview,
    tracks:customUrl?[...scenes,'custom' as const]:scenes,
  };
}

type Sound = ReturnType<typeof useOrbitAudio>;
const display=(track:Track)=>track==='custom'?{title:'Custom audio',zh:'自訂音樂'}:scores[track];

export function AudioControl({sound}:{sound:Sound}) {
  const {preferences,track,playing,error,tracks,update}=sound;
  const [open,setOpen]=useState(false),[sample,setSample]=useState<Cue>('complete');
  const id=useId();
  const wrapper=useRef<HTMLDivElement>(null);
  const icon=useRef<HTMLButtonElement>(null);
  const name=display(track);
  useEffect(()=>{
    if (!open) return;
    const click=(event:PointerEvent)=>{if(event.target instanceof Node&&!wrapper.current?.contains(event.target))setOpen(false);};
    document.addEventListener('pointerdown',click);
    return ()=>document.removeEventListener('pointerdown',click);
  },[open]);
  const select=(next:Track)=>update({automatic:false,track:next});
  const move=(offset:number)=>select(tracks[(tracks.indexOf(track)+offset+tracks.length)%tracks.length]);
  return <div className="audio-control" ref={wrapper} onKeyDown={event=>{
    if(open&&event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);icon.current?.focus();}
  }}>
    <button type="button" ref={icon} className="audio-trigger" aria-label="聲音控制" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>
      {preferences.muted?<VolumeX size={17}/>:<AudioLines size={17}/>}<span>聲音</span>{playing&&!preferences.muted&&<i aria-hidden="true"/>}
    </button>
    {open&&<section id={id} className="audio-popover" aria-label="星際音樂播放器" data-track={track}>
      <div className="audio-now"><span>星際音樂</span><strong>{name.zh}</strong><small>{name.title}</small></div>
      <div className="audio-transport">
        <button type="button" aria-label="上一首" onClick={()=>move(-1)}><ChevronLeft size={17}/></button>
        <button type="button" className="audio-play" onClick={()=>void sound.togglePlay()}>{playing?<Pause size={15}/>:<Play size={15}/>} {playing?'暫停音樂':preferences.wanted?'恢復播放':'播放音樂'}</button>
        <button type="button" aria-label="下一首" onClick={()=>move(1)}><ChevronRight size={17}/></button>
      </div>
      <label className="audio-track">曲目<select aria-label="曲目" value={track} onChange={event=>select(event.target.value as Track)}>
        {tracks.map(key=><option key={key} value={key}>{display(key).zh} · {display(key).title}</option>)}
      </select></label>
      <label className="audio-level"><span>背景音樂音量</span><output>{Math.round(preferences.music*100)}%</output><input type="range" aria-label="背景音樂音量" min="0" max="100" value={Math.round(preferences.music*100)} onChange={event=>update({music:Number(event.target.value)/100})}/></label>
      <label className="audio-level"><span>互動音效音量</span><output>{Math.round(preferences.effects*100)}%</output><input type="range" aria-label="互動音效音量" min="0" max="100" value={Math.round(preferences.effects*100)} onChange={event=>update({effects:Number(event.target.value)/100})}/></label>
      <div className="audio-flags">
        <label><input type="checkbox" checked={preferences.automatic} onChange={event=>update({automatic:event.target.checked,track})}/>自動場景配樂</label>
        <label><input type="checkbox" checked={preferences.effectsOn} onChange={()=>void sound.toggleEffects()}/>互動音效</label>
        <button type="button" aria-pressed={preferences.muted} onClick={sound.toggleMute}>{preferences.muted?<VolumeX size={15}/>:<Volume2 size={15}/>} 全域靜音</button>
      </div>
      <details className="audio-demo"><summary>試聽互動音效</summary><div>
        <select aria-label="互動音效試聽項目" value={sample} onChange={event=>setSample(event.target.value as Cue)}>{Object.entries(cueLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
        <button type="button" disabled={preferences.muted||!preferences.effectsOn} onClick={()=>void sound.preview(sample)}>試聽</button>
      </div></details>
      {!playing&&!sound.engine.unlocked&&<small>播放音樂或試聽後，即可啟用操作音效。</small>}
      {error&&<p role="status">瀏覽器暫時無法播放聲音。</p>}
    </section>}
  </div>;
}
