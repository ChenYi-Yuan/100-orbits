import { fadeTime, scenes, makeTimbre, scheduleCue, schedulePhrase, type Cue, type Scene, type Track } from './ambient-score.ts';

export const audioKey = '100-orbits-audio';
export const audioDefaults = { music:.25, effects:.30, effectsOn:true, muted:false, automatic:true, track:'beginning' as Track, wanted:false };
export type AudioPreferences = typeof audioDefaults;
const unit = (value:unknown, fallback:number) => typeof value==='number' && Number.isFinite(value) ? Math.min(1,Math.max(0,value)) : fallback;
export function readAudioPreferences(value:unknown, hasCustom=false): AudioPreferences {
  const v=(value && typeof value==='object' ? value : {}) as Partial<AudioPreferences>;
  return {
    music:unit(v.music,audioDefaults.music), effects:unit(v.effects,audioDefaults.effects),
    effectsOn:v.effectsOn!==false, muted:v.muted===true, automatic:v.automatic!==false, wanted:v.wanted===true,
    track:scenes.includes(v.track as Scene)||hasCustom&&v.track==='custom'?v.track!:audioDefaults.track,
  };
}
export const activeTrack = (p:AudioPreferences, scene:Scene): Track => p.automatic?scene:p.track;
export const crossedGoal = (previous:number, current:number, goal:number) => previous<goal&&current>=goal;

type VoiceSession = { track:Track; gain:GainNode; stopScheduling:()=>void; release:()=>void; fadeTimer?:ReturnType<typeof setTimeout> };
type Effect = { gain:GainNode; stop:()=>void; timer:ReturnType<typeof setTimeout> };

function ramp(param:AudioParam, value:number, ctx:BaseAudioContext, seconds:number) {
  const now=ctx.currentTime;
  if (typeof param.cancelAndHoldAtTime==='function') param.cancelAndHoldAtTime(now);
  else { const current=param.value;param.cancelScheduledValues(now);param.setValueAtTime(current,now); }
  if (seconds) param.linearRampToValueAtTime(value,now+seconds);
  else param.setValueAtTime(value,now);
}

export class OrbitAudio {
  private ctx?: AudioContext;
  private master?: GainNode;
  private music?: GainNode;
  private effects?: GainNode;
  private active?: VoiceSession;
  private fading?: VoiceSession;
  private cues = new Set<Effect>();
  private preferences=audioDefaults;
  private track:Track='beginning';
  private isPlaying=false;
  private visible=true;
  private lastCue=-Infinity;
  private media?: {element:HTMLAudioElement;source:MediaElementAudioSourceNode};
  private customUrl:string;
  constructor(customUrl='') { this.customUrl=customUrl; }

  get unlocked() { return this.ctx?.state==='running'; }
  async activate() {
    if (!this.ctx || this.ctx.state==='closed') {
      const Context=globalThis.AudioContext ?? (globalThis as typeof globalThis & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if (!Context) return false;
      try {
        const ctx=new Context();
        this.ctx=ctx;
        const master=this.master=ctx.createGain();
        this.music=ctx.createGain(); this.effects=ctx.createGain();
        const limit=ctx.createDynamicsCompressor();
        limit.threshold.value=-17; limit.knee.value=18; limit.ratio.value=6; limit.attack.value=.013; limit.release.value=.25;
        this.music.connect(master); this.effects.connect(master); master.connect(limit).connect(ctx.destination);
        this.lastCue=-Infinity;
      } catch { this.dispose(); return false; }
    }
    try { await this.ctx.resume(); this.sync(); return this.ctx?.state==='running'; }
    catch { return false; }
  }

  configure(preferences:AudioPreferences, track:Track, playing:boolean) {
    this.preferences=preferences;this.track=track;this.isPlaying=playing;
    this.sync();
  }

  setVisible(visible:boolean) {
    this.visible=visible;
    if (!this.ctx) return;
    if (!visible) {
      this.stopMusic(true);
      this.stopEffects();
      void this.ctx.suspend().catch(()=>{});
    } else if (!this.preferences.muted&&(this.isPlaying||this.preferences.effectsOn)) void this.activate();
  }

  private sync() {
    const ctx=this.ctx;
    if (!ctx || !this.master || !this.music || !this.effects) return;
    ramp(this.master.gain,this.preferences.muted?0:.78,ctx,this.preferences.muted?0:.12);
    ramp(this.music.gain,this.preferences.music*.88,ctx,.15);
    ramp(this.effects.gain,this.preferences.effectsOn?this.preferences.effects*.78:0,ctx,this.preferences.effectsOn?.12:0);
    if (this.preferences.muted||!this.preferences.effectsOn) this.stopEffects();
    if (!this.visible||this.preferences.muted||!this.isPlaying||ctx.state!=='running') {
      this.stopMusic(this.preferences.muted||!this.visible);
      return;
    }
    if (this.active?.track===this.track) return;
    this.retireActive(fadeTime);
    this.startTrack(ctx,this.music,this.track);
  }

  private startTrack(ctx:AudioContext, out:AudioNode, track:Track) {
    const gain=ctx.createGain();
    gain.gain.value=0;
    gain.connect(out);
    if (track==='custom') {
      if (!this.customUrl) { gain.disconnect();return; }
      try {
        if (!this.media) {
          const element=new Audio(this.customUrl);
          element.loop=true;
          this.media={element,source:ctx.createMediaElementSource(element)};
        }
        const {element,source}=this.media;
        const session:VoiceSession={track,gain,stopScheduling:()=>{},release:()=>{
          try { source.disconnect(gain); } catch { /* Already released. */ }
          if (this.active?.track!=='custom') element.pause();
          gain.disconnect();
        }};
        source.connect(gain);
        this.active=session;
        void element.play().catch(()=>{if(this.active===session){this.active=undefined;session.release();}});
      } catch { gain.disconnect();return; }
    } else {
      const timbre=makeTimbre(ctx,gain,track);
      const scheduled:{expires:number;stop:()=>void}[]=[];
      let phrase=0, next=ctx.currentTime+.04;
      const schedule=()=>{
        const now=ctx.currentTime;
        while (scheduled.length && scheduled[0].expires<now) scheduled.shift();
        if (next<now-.2) next=now+.04;
        while (next<now+.28) {
          const block=schedulePhrase(ctx,timbre.input,track,phrase++,Math.max(now+.015,next));
          scheduled.push({expires:next+block.duration+1.15,stop:block.stop});
          next+=block.duration;
        }
      };
      schedule();
      const timer=setInterval(schedule,105);
      this.active={track,gain,stopScheduling:()=>clearInterval(timer),release:()=>{
        clearInterval(timer);scheduled.forEach(block=>block.stop());scheduled.length=0;timbre.dispose();gain.disconnect();
      }};
    }
    ramp(gain.gain,.85,ctx,fadeTime);
  }

  private retireActive(seconds:number) {
    if (this.fading) {
      clearTimeout(this.fading.fadeTimer);
      this.fading.release();this.fading=undefined;
    }
    const session=this.active;
    if (!session||!this.ctx) return;
    this.active=undefined;
    session.stopScheduling();
    if (!seconds) { session.release();return; }
    ramp(session.gain.gain,0,this.ctx,seconds);
    this.fading=session;
    session.fadeTimer=setTimeout(()=>{this.fading=undefined;session.release();},seconds*1000+25);
  }

  private stopMusic(immediate:boolean) {
    if (this.active||immediate) this.retireActive(immediate?0:.23);
  }
  private stopEffects() { for (const effect of this.cues) this.releaseEffect(effect); }
  private releaseEffect(effect:Effect) {
    clearTimeout(effect.timer);effect.stop();effect.gain.disconnect();this.cues.delete(effect);
  }

  cue(kind:Cue) {
    const ctx=this.ctx;
    if (!ctx||ctx.state!=='running'||!this.effects||!this.visible||this.preferences.muted||!this.preferences.effectsOn||!this.preferences.effects) return;
    const now=ctx.currentTime;
    if (kind!=='goal'&&kind!=='atlas'&&now-this.lastCue<.125) return;
    this.lastCue=now;
    if (this.cues.size>=4) this.releaseEffect(this.cues.values().next().value!);
    const gain=ctx.createGain();gain.connect(this.effects);
    const stop=scheduleCue(ctx,gain,kind,now+.015);
    const effect:Effect={gain,stop,timer:setTimeout(()=>this.releaseEffect(effect),kind==='atlas'?1830:1280)};
    this.cues.add(effect);
    return () => {
      if (!this.cues.has(effect)) return;
      ramp(gain.gain,0,ctx,.12);clearTimeout(effect.timer);
      effect.timer=setTimeout(()=>this.releaseEffect(effect),145);
    };
  }

  dispose() {
    this.stopMusic(true);this.stopEffects();
    this.media?.element.pause();this.media?.source.disconnect();this.media=undefined;
    if (this.ctx && this.ctx.state!=='closed') void this.ctx.close().catch(()=>{});
    this.ctx=undefined;this.music=undefined;this.effects=undefined;this.master=undefined;
  }
}
