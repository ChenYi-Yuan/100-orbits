import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Compass, Pause, Play, Plus, ScanLine } from 'lucide-react';
import './universe.css';

const stars = [[138,352],[199,205],[263,412],[302,194],[340,296],[383,372],[421,240],[470,368],[526,214],[567,337],[595,184],[652,294],[681,369]];

export function UniverseHome({ saved, blocked, version, offline, download, templates, onExplore, onImport, onCreate, onResume, audio }: {
  saved: boolean; blocked: boolean; version: string; offline: boolean; download?: string;
  templates: { id:string; title:string }[]; onExplore: (id:string)=>void;
  onImport: ()=>void; onCreate: ()=>void; onResume: ()=>void;
  audio: ReactNode;
}) {
  const [entry,setEntry] = useState<'create'|'explore'|null>(null);
  const [paused,setPaused] = useState(false);
  const toggle = (next:'create'|'explore') => setEntry(entry === next ? null : next);
  return <div className="intro-overlay universe-home" inert={blocked} data-paused={paused}>
    <div className="universe-frame">
      <header className="universe-brand"><div className="universe-brand-lockup"><span className="universe-mark" aria-hidden="true"/><strong>百軌 <span>100 Orbits</span></strong></div>{audio}</header>
      <section className="universe-hero" aria-labelledby="universe-title">
        <div className="universe-copy">
          <p className="universe-english">Find Your Own Universe.</p>
          <h1 id="universe-title">你的大學，<br/><em>你的運行軌跡。</em></h1>
          <p className="universe-message">每一門課，都是宇宙中的一顆星。<br/>每一次選擇，都在定義你自己的方向。</p>
          <div className="universe-actions">
            <button type="button" className="universe-primary" aria-expanded={saved ? undefined : entry==='create'} onClick={saved ? onResume : ()=>toggle('create')}>
              {saved?'繼續我的星空旅程':'開始我的星空旅程'} <ArrowRight size={17}/>
            </button>
            <button type="button" aria-expanded={entry==='explore'} onClick={()=>toggle('explore')}>探索示範星圖 <Compass size={16}/></button>
            {saved && <button type="button" aria-expanded={entry==='create'} onClick={()=>toggle('create')}>建立新星圖 <Plus size={16}/></button>}
          </div>
          {entry==='create' && <div className="universe-choices" aria-label="建立星圖方式">
            <button type="button" onClick={onImport}><ScanLine size={17}/>帶入我的課表 <ArrowRight size={15}/></button>
            <button type="button" onClick={onCreate}><Plus size={17}/>從空白開始 <ArrowRight size={15}/></button>
          </div>}
          {entry==='explore' && <div className="universe-choices template-picks" aria-label="四套示範課綱">{templates.map(template=>
            <button type="button" key={template.id} onClick={()=>onExplore(template.id)}>{template.title} <ArrowRight size={14}/></button>)}</div>}
        </div>
        <figure className="universe-sky">
          <svg viewBox="0 0 790 590" aria-hidden="true">
            <defs>
              <radialGradient id="universe-nebula"><stop stopColor="#233754" stopOpacity=".8"/><stop offset="1" stopColor="#090f1b" stopOpacity="0"/></radialGradient>
              <radialGradient id="universe-halo"><stop stopColor="#eed6a6" stopOpacity=".46"/><stop offset="1" stopColor="#d9bf86" stopOpacity="0"/></radialGradient>
            </defs>
            <ellipse cx="398" cy="294" rx="386" ry="280" fill="url(#universe-nebula)"/>
            {Array.from({length:38},(_,i)=><circle key={i} cx={62+i*113%682} cy={44+i*137%503} r={i%8===0?1.3:.65} fill="#c0cddd" opacity={.12+i%5*.09}/>)}
            <g className="universe-rings" fill="none" stroke="#a99878" strokeWidth="1">
              <ellipse cx="402" cy="294" rx="94" ry="62" transform="rotate(-24 402 294)" opacity=".33"/>
              <ellipse cx="402" cy="294" rx="165" ry="108" transform="rotate(-24 402 294)" opacity=".42"/>
              <ellipse cx="402" cy="294" rx="235" ry="150" transform="rotate(-24 402 294)" opacity=".52"/>
              <ellipse cx="402" cy="294" rx="317" ry="204" transform="rotate(-24 402 294)" opacity=".51"/>
            </g>
            <g fill="none" stroke="#d9bf86" strokeOpacity=".35"><path d="M138 352L199 205L302 194L340 296L421 240L526 214L595 184M263 412L383 372L470 368L567 337L652 294L681 369"/></g>
            <g className="universe-stars">{stars.map(([x,y],i)=><g key={x}>
              <circle cx={x} cy={y} r={i%3===0?22:13} fill="url(#universe-halo)"/>
              <circle cx={x} cy={y} r={i%3===0?3.5:2.3} fill={i%3===0?'#f1e5ce':'#d9bf86'}/>
              {i%3===0&&<path d={`M${x-8} ${y}h16 M${x} ${y-8}v16`} stroke="#d9bf86" strokeOpacity=".6"/>}
            </g>)}</g>
          </svg>
          <figcaption><span>示意星空</span><button type="button" onClick={()=>setPaused(!paused)} aria-pressed={paused} className="universe-motion">
            {paused?<Play size={14}/>:<Pause size={14}/>} {paused?'播放星空動態':'暫停星空動態'}
          </button></figcaption>
        </figure>
      </section>
      <footer className="universe-footer">
        <p>讓每一個焦慮的大學生，都找到自己的星空。</p>
        <div><details><summary>使用與保存</summary><p>免登入、免費使用。課表存在目前瀏覽器，請定期匯出 JSON 備份。線上與離線存檔各自保存。示範課綱僅供規劃，畢業資格以校方公告為準。{offline&&'搬移離線 HTML 前請先備份。'}</p></details>
          {download&&<a href={download} download="100-Orbits.html"><ArrowDown size={14}/>下載離線版</a>}<small>v{version}</small>
          <span className="public-beta" title="目前為公開測試版本，歡迎提供使用心得與改善建議。">Public Beta｜公開測試版</span>
        </div>
        <p className="public-beta-note">目前為公開測試版本，歡迎提供使用心得與改善建議。</p>
      </footer>
    </div>
  </div>;
}
