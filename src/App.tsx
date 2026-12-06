import { version } from '../package.json';
import { AtlasPoster } from './AtlasPoster';
import { AudioControl, useOrbitAudio } from './audio-controls';
import { crossedGoal } from './audio-engine';
import { UniverseHome } from './UniverseHome';
import { suggestDemoTracks } from './demo-tracks';
import { CreditNavigator, CreditRing, TrackOverview, CourseEditor, CourseInspector, DependencyLines, statusLabels } from './navigator';
import { summarize, courseGraph, removeCourse, newlyLocked } from './navigation';
import { BatchPreview, JourneyGuide, journeySeen, trapFocus } from './journey';
import { createBatch, parseBatch, example, type ClassificationEdits } from './batch-import';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Lock,Check,Sparkles,RotateCcw,Zap,X,Plus,Gamepad2,Wrench,Link2,Download,Copy,Trash2,Save,Home,Search} from 'lucide-react';
import { normalize as norm, readCurriculum, readShare, shareHash, type Course, type Status, type Category, DEFAULT_GOAL, validGoal, classification, matchesClassification, summarizeTracks, tracks, trackColors, trackLabels, requirements, requirementLabels, type LearningTrack, type Requirement } from './curriculum';
const STORE='100-orbits-v05';const sems=['大一上','大一下','大二上','大二下','大三上','大三下','大四上','大四下'];
const CUSTOM_BGM_URL = ''; // TODO: 後續可在此填入自訂 MP3 路徑，例如 '/bgm.mp3'
const slug=(s:string)=>s.replace(/[（）()一二三四ⅠⅡ]/g,'').replace(/[^\w\u4e00-\u9fff]/g,'').slice(0,18);const cat=(x:string):Category=>x==='R'?'required':x==='E'?'elective':'cross';
// sem|title|credits|R(required),E(elective),X(cross)|prerequisite titles separated by comma
const map=(raw:string):Course[]=>{const rows=raw.trim().split('\n').map(x=>x.split('|'));const used = new Set<string>(); const ids = new Map(rows.map(r => { const base = slug(r[1]); let id = base; for (let i = 2; used.has(id); i++) id = base + '-' + i; used.add(id); return [r[1], id]; }));return rows.map(r=>({id:ids.get(r[1])!,title:r[1],credits:+r[2],category:cat(r[3]),semester:+r[0],year:Math.ceil(+r[0]/2),prerequisites:(r[4]||'').split(',').filter(Boolean).map(p=>ids.get(p)||slug(p)),status:(r[4]?'locked':'available') as Status}))};
const cs=map(`1|計算機概論|3|R
1|微積分（一）|3|R
1|計算機程式設計|3|R
1|數位邏輯設計|3|R
1|計算機程式設計實習|2|E
2|微積分（二）|3|R|微積分（一）
2|網際網路暨應用|3|R
2|計算機結構|3|R|數位邏輯設計
2|多媒體程式設計|3|E
2|互動式網頁程式設計|3|X
3|線性代數|3|R
3|資料結構|3|R|計算機程式設計
3|物件導向程式設計|3|R|計算機程式設計
3|離散數學|3|R
3|物件導向程式設計實習|2|E
4|機率與統計|3|R
4|計算機網路|3|R|網際網路暨應用
4|微處理機|3|R|計算機結構
4|資料結構實務|3|E|資料結構
4|視窗程式設計|3|E
5|演算法|3|R|資料結構,離散數學
5|作業系統|3|R|資料結構
5|實務專題（一）|1|R
5|人工智慧|3|E|線性代數,機率與統計
5|Linux系統|3|E
5|軟體工程|3|E
6|資料庫|3|R|資料結構
6|實務專題（二）|1|R|實務專題（一）
6|電腦圖學概論|3|X
6|APP程式設計（一）|3|X
6|網路資料庫程式設計|3|E|資料庫
7|深度學習理論與實作|3|E|人工智慧
7|生成式人工智慧|3|X|人工智慧
7|資訊安全|3|E|計算機網路
8|高速網路|3|E|計算機網路
8|專案實習（一）|1|X`);
const design=map(`1|人文與藝術|2|R
1|互動設計概論|2|R
1|基礎素描繪畫|3|E
1|程式設計與人工智慧導論|2|X
1|數位繪圖技法|2|E
1|跨域互動設計思考|2|X
2|使用者設計基礎|3|R|互動設計概論
2|互動媒體腳本企劃|3|R
2|媒體音像整合|3|E
2|電子介面設計|3|X
2|符號學與圖像設計|2|E
3|數位影像攝影與錄像|3|R
3|互動程式設計I|3|R|程式設計與人工智慧導論
3|數位音樂應用|3|E
3|虛擬場域設計|2|E
3|工程藝術表現實務|3|X
3|品牌設計微學分|1|X
4|人本溝通探索與設計|3|R|使用者設計基礎
4|機電介面整合實務|3|R|電子介面設計
4|互動程式設計II|3|E|互動程式設計I
4|AI生成設計與IP應用實務|3|X
4|產品創新設計與創業|3|X
5|人本設計創作（專題）I|3|R|人本溝通探索與設計
5|數位展演創作（專題）I|3|R|機電介面整合實務
5|互動設計創作（專題）I|3|R|互動程式設計I
5|VR/AR沉浸式體驗設計|2|E
5|AI人工智慧科技應用|2|X
5|互動音像設計|2|E
6|人本設計創作（專題）II|3|E|人本設計創作（專題）I
6|數位展演創作（專題）II|3|E|數位展演創作（專題）I
6|互動設計創作（專題）II|3|E|互動設計創作（專題）I
6|行動裝置互動設計實務|3|E
6|使用者經驗分析實務|2|E
7|專題製作I|2|R|互動設計創作（專題）I
7|人機科技創作|3|X
7|設計與創新科技跨域專題|3|X
8|專題製作II|2|R|專題製作I
8|互動設計作品集製作|2|E
8|智慧空間互動程式設計|2|X`);
const scm=map(`1|管理學|3|R
1|經濟學|3|R
1|會計學|3|R
1|微積分|3|R
1|程式設計|3|X
2|供應鏈概論|3|R|管理學
2|管理軟體概論|3|R
2|統計學|3|R|微積分
2|資料庫應用|3|X|程式設計
2|物流管理|3|E|供應鏈概論
3|生產與作業管理|3|R|管理學
3|行銷管理|3|R
3|作業研究|3|R|微積分
3|管理資訊系統|3|R
3|大數據分析|3|X|統計學
4|採購管理|3|R|供應鏈概論
4|存貨管理|3|R|生產與作業管理
4|全面品質管理|3|R|統計學
4|財務管理|3|R|會計學
4|倉儲管理|3|E|物流管理
5|運輸管理|3|R|供應鏈概論
5|企業資源規劃|3|R|管理資訊系統
5|成本管理|3|R|會計學
5|實務專題（一）|2|R
5|系統分析|3|X|資料庫應用
6|綠色供應鏈|3|R|供應鏈概論
6|水產供應鏈|3|R
6|實務專題（二）|2|R|實務專題（一）
6|冷鏈管理|3|E|倉儲管理
6|半導體供應鏈|3|E|生產與作業管理
7|物聯網應用|3|X
7|供應鏈金融|3|E|財務管理
8|產業智慧化|3|X|企業資源規劃
8|永續運輸與物流|3|E|運輸管理`);
const mech=map(`1|物理（一）|3|R
1|微積分（一）|3|R
1|化學|3|R
1|計算機程式與實習|2|R
1|氣壓工程實習|1|R
1|電腦輔助機械製圖實習|2|R
2|物理（二）|3|R|物理（一）
2|微積分（二）|3|R|微積分（一）
2|靜力學|3|R|物理（一）
2|工程材料|3|R
2|精密量測與實習|2|R
2|機械製造實習|1|R
3|工程數學（一）|3|R|微積分（二）
3|動力學|3|R|靜力學
3|熱力學|3|R|物理（一）
3|材料力學|3|R|靜力學
3|電機學|3|R
3|材料實驗|1|R
4|工程數學（二）|3|R|工程數學（一）
4|流體力學|3|R|熱力學
4|機構學|3|R|動力學
4|應用電子學|3|R|電機學
4|電機實驗|1|R
4|感測器原理與實習|2|E
5|機械設計|3|R|材料力學,機構學
5|自動控制|3|R|工程數學（二）
5|順序控制原理與應用|3|R
5|實務專題（一）|1|R
5|邏輯設計|3|X
6|實務專題（二）|1|R|實務專題（一）
6|電子電路實習|1|R
6|熱流實驗|1|R
6|微處理機原理與實習|2|R
6|光電工程|3|R
6|可程式控制器與實習|2|E|順序控制原理與應用
7|光電檢測與實習|2|R|光電工程
7|機電整合|3|E|自動控制
7|機器人學|3|X|自動控制
7|工業4.0概論|3|X
8|電動車科技|3|X
8|伺服控制|3|E|自動控制`);
const templates={cs:{name:'資訊工程系｜100 學分',courses:cs},design:{name:'跨域互動設計學士學位學程｜100 學分',courses:design},scm:{name:'供應鏈管理系｜100 學分',courses:scm},mech:{name:'機械工程系（智能與控制組）｜100 學分',courses:mech}};
const templateCourses = {cs:suggestDemoTracks('cs',cs), design:suggestDemoTracks('design',design), scm:suggestDemoTracks('scm',scm), mech:suggestDemoTracks('mech',mech)};
const defaultCourses = templateCourses.cs;
const GOAL_KEY = '100-orbits-planning-goal';
function restore(): {courses: Course[]; title?: string; goal?: number} {
  try { if (location.hash.startsWith('#tree=')) return readShare(location.hash); } catch { /* An invalid share leaves the local save available. */ }
  try {
    const saved = localStorage.getItem(STORE) ?? localStorage.getItem('gradtree-v02-courses');
    if (saved !== null) {
      const rows: unknown = JSON.parse(saved);
      const title = localStorage.getItem('100-orbits-title') ?? undefined;
      const storedGoal = Number(localStorage.getItem(GOAL_KEY));
      const goal = validGoal(storedGoal) ? storedGoal : undefined;
      try { return readCurriculum({ courses: rows, title, goal }); }
      catch {
        if (!Array.isArray(rows)) throw new Error('Invalid local save');
        const used = new Set<string>();
        const repaired = rows.map(row => {
          if (!row || typeof row.id !== 'string') return row;
          const original = row.id;
          let id = original;
          for (let i = 2; used.has(id); i++) id = original + '-' + i;
          used.add(id);
          return { ...row, id };
        });
        return readCurriculum({ courses: repaired, title, goal });
      }
    }
  } catch { /* Keep the original stored value until the user edits or loads a map. */ }
  return { courses: defaultCourses, title: undefined };
}
export default function App(){const [saved] = useState(restore); const [courses,setCourses]=useState<Course[]>(saved.courses),[key,setKey]=useState<keyof typeof templates>('cs'),[intro,setIntro]=useState(true),[builder,setBuilder]=useState(false),[modal,setModal]=useState(false),[tab,setTab]=useState<'text'|'json'>('text'),[raw,setRaw]=useState(''),[json,setJson]=useState(''),[filter,setFilter]=useState<'all'|LearningTrack>('all'),[term,setTerm]=useState(0),[q,setQ]=useState(''),[selected,setSelected]=useState<string|null>(null),[confirm,setConfirm]=useState(false),[win,setWin]=useState(false),[poster,setPoster]=useState(false),[curriculumTitle,setCurriculumTitle]=useState(saved.title ?? '');const audio = useOrbitAudio(poster?'universe':intro?'beginning':'orbit',
  CUSTOM_BGM_URL && import.meta.env.MODE!=='offline' ? import.meta.env.BASE_URL + String(CUSTOM_BGM_URL).replace(/^\//,'') : '');
const stopAtlasCue=useRef<(()=>void)|undefined>(undefined);
const celebrated=useRef(new Set<number>());
const victoryTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
const endAtlasSound=useCallback(()=>{stopAtlasCue.current?.();stopAtlasCue.current=undefined;},[]);
useEffect(()=>()=>clearTimeout(victoryTimer.current),[]);
function openAtlas() {
  endAtlasSound();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) stopAtlasCue.current=audio.engine.cue('atlas');
  setPoster(true);
}
function closeAtlas() {
  endAtlasSound();setPoster(false);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.poster-button')?.focus());
}

const [requirement,setRequirement]=useState<'all'|Requirement>('all');
const [editingId,setEditingId]=useState<string|null>(null);
const [batchEdits,setBatchEdits]=useState<ClassificationEdits>({});
const updateRaw=(value:string)=>{setRaw(value);setBatchEdits({});};
const [guide,setGuide]=useState(()=>!journeySeen()), [batchTitle,setBatchTitle]=useState(''), [copyMessage,setCopyMessage]=useState('');
const [goal,setGoal]=useState(saved.goal ?? DEFAULT_GOAL);
const [inspected,setInspected]=useState<string|null>(null), [relations,setRelations]=useState(false);
const [future,setFuture]=useState<Set<string>>(()=>new Set());
const [previous,setPrevious]=useState<{courses:Course[];title:string;goal:number;key:typeof key;builder:boolean}|null>(null);
const [notice,setNotice]=useState('');
const touched=useRef(false);
const [compact,setCompact]=useState(()=>matchMedia('(max-width: 900px)').matches);
const [panelOpen,setPanelOpen]=useState(()=>!matchMedia('(max-width: 900px)').matches);
const toolsMenu=useRef<HTMLDetailsElement>(null);
const panelTrigger=useRef<HTMLButtonElement|null>(null);
useEffect(()=>{
  const media=matchMedia('(max-width: 900px)');
  const resize=()=>{setCompact(media.matches);setPanelOpen(!media.matches);};
  media.addEventListener('change',resize);
  return ()=>media.removeEventListener('change',resize);
},[]);
function restorePanelFocus() { requestAnimationFrame(()=>panelTrigger.current?.focus()); }
function closeDetail() {
  setInspected(null);setRelations(false);setEditingId(null);
  if(compact)setPanelOpen(false);
  restorePanelFocus();
}
const graph=useMemo(()=>courseGraph(courses),[courses]);
const summary=useMemo(()=>summarize(courses,goal),[courses,goal]);
const detail=inspected?graph.byId.get(inspected):undefined;
const upstream=useMemo(()=>detail&&relations?graph.upstream(detail.id):new Set<string>(),[detail,relations,graph]);
const timeline=useRef<HTMLDivElement>(null);
const downstream=useMemo(()=>detail&&relations?graph.downstream(detail.id):new Set<string>(),[detail,relations,graph]);
const linked=useMemo(()=>detail?new Set([...upstream,detail.id,...downstream]):new Set<string>(),[detail,upstream,downstream]);
function remember() { setPrevious({courses,title:curriculumTitle,goal,key,builder}); }
function undo() {
  if (!previous) return;
  setCourses(previous.courses); setCurriculumTitle(previous.title); setGoal(previous.goal);
  setKey(previous.key); setBuilder(previous.builder); setSelected(null); setInspected(null); setRelations(false);
  setFuture(new Set()); setPrevious(null); setNotice('已復原上一筆修改。'); audio.engine.cue('undo');
}
function inspect(id:string,trigger?:HTMLButtonElement) {
  if(trigger)panelTrigger.current=trigger;
  setInspected(id);setPanelOpen(true);setEditingId(null);
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('.inspector-heading h2')?.focus());
}
function focusTerm(semester:number) {
  setTerm(Math.ceil(semester/2));
  if(compact)setPanelOpen(false);
  document.querySelector(`[data-semester="${semester}"]`)?.scrollIntoView({block:'nearest',inline:'start'});
}
function deleteCourse(course:Course) {
  const affected=graph.downstream(course.id);
  if (!window.confirm(affected.size
    ? `刪除「${course.title}」會移除 ${graph.after(course.id).length} 條直接先修關係，影響 ${affected.size} 門下游課程。確定繼續？`
    : `確定刪除「${course.title}」？`)) return;
  change(removeCourse(courses,course.id));
  closeDetail();
  if (selected===course.id) setSelected(null);
  setFuture(current=>new Set([...current].filter(id=>id!==course.id)));
}
function resetExploration() { setEditingId(null);setInspected(null);setRelations(false);setFuture(new Set()); }useEffect(() => {
  if (!touched.current && courses === saved.courses && curriculumTitle === (saved.title ?? '') && goal === (saved.goal ?? DEFAULT_GOAL)) return;
  touched.current=true;
  try {
    localStorage.setItem(STORE, JSON.stringify(courses));
    localStorage.setItem('100-orbits-title', curriculumTitle);
    localStorage.setItem(GOAL_KEY, String(goal));
    if (location.hash.startsWith('#tree=')) history.replaceState(null, '', location.pathname + location.search);
  } catch { /* Editing and JSON export remain available without storage. */ }
}, [courses, curriculumTitle, goal, saved]);useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){
  if(toolsMenu.current?.open){toolsMenu.current.open=false;toolsMenu.current.querySelector('summary')?.focus();return}
  if(editingId){setEditingId(null);return}
  if(modal||confirm){setModal(false);setConfirm(false);return}
  setSelected(null);
  if(detail)closeDetail();else if(compact&&panelOpen){setPanelOpen(false);restorePanelFocus()}
}};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[compact,detail,modal,confirm,panelOpen,editingId]);const change=(x:Course[])=>{remember();setCourses(norm(x));setNotice('')};const {done}=summary;const distribution=summarizeTracks(courses);
const trackOptions=tracks.filter(track=>track!=='unclassified'||distribution.byTrack[track].count>0);
const activeTrack=filter==='unclassified'&&!distribution.byTrack.unclassified.count?'all':filter;
const mayReplace=()=>courses===defaultCourses&&!curriculumTitle || window.confirm('這會取代目前星圖。若要保留，請取消後用頂部 JSON 匯出備份。確定繼續？');
const start=(create:boolean,k:keyof typeof templates='cs')=>{if(!mayReplace())return;remember();resetExploration();celebrated.current.clear();setGoal(DEFAULT_GOAL);setSelected(null);setTerm(0);setQ('');setIntro(false);setBuilder(create);setFilter('all');setRequirement('all');if(create){setCurriculumTitle('');change([])}else{setKey(k);setCurriculumTitle('');change(templateCourses[k].map(x=>({...x})))}};const toggle=(c:Course)=>{if(builder){if(!selected){setSelected(c.id);return}if(selected===c.id){setSelected(null);return}const from=selected;const to=c.id;const cyclic=(id:string,target:string):boolean=>courses.filter(x=>x.prerequisites.includes(id)).some(x=>x.id===target||cyclic(x.id,target));if(c.prerequisites.includes(from))change(courses.map(x=>x.id===to?{...x,prerequisites:x.prerequisites.filter(p=>p!==from)}:x));else if(!cyclic(to,from))change(courses.map(x=>x.id===to?{...x,prerequisites:[...x.prerequisites,from]}:x));else audio.engine.cue('blocked');setSelected(null);return}if(c.status==='locked'){audio.engine.cue('blocked');return}const n:Status=c.status==='available'?'completed':c.status==='completed'?'planned':c.status==='planned'?'available':'available';const next=norm(courses.map(x=>x.id===c.id?{...x,status:n}:x));const impact = newlyLocked(courses,next,c.id);
if(c.status==='completed'&&impact.length&&!window.confirm(`撤銷「${c.title}」會使 ${impact.length} 門下游課程回鎖：${impact.map(x=>x.title).join('、')}。確定繼續？`))return;
if(n==='completed'){
  if(crossedGoal(done,done+c.credits,goal)&&!celebrated.current.has(goal)){
    celebrated.current.add(goal);audio.engine.cue('goal');clearTimeout(victoryTimer.current);setWin(true);victoryTimer.current=setTimeout(()=>setWin(false),3500);
  } else {
    audio.engine.cue(next.some(course=>course.status==='available'&&graph.byId.get(course.id)?.status==='locked')?'unlock':'complete');
  }
}else if(n==='planned')audio.engine.cue('plan');
change(next)};const load=(k:keyof typeof templates)=>{if(!mayReplace())return;remember();resetExploration();celebrated.current.clear();setGoal(DEFAULT_GOAL);setSelected(null);setCurriculumTitle('');setKey(k);setBuilder(false);setFilter('all');setRequirement('all');change(templateCourses[k].map(x=>({...x})))};const parsed=useMemo(()=>parseBatch(raw),[raw]);const [importError,setImportError]=useState('');
const importJson=()=>{try{
  const next=readCurriculum(JSON.parse(json));
  if(!mayReplace())return; setIntro(false);setTerm(0);setFilter('all');setRequirement('all');setQ('');
  change(next.courses); resetExploration(); celebrated.current.clear(); setGoal(next.goal ?? DEFAULT_GOAL); setCurriculumTitle(next.title ?? ''); setBuilder(true); setSelected(null); setImportError(''); setModal(false);
}catch(error){audio.engine.cue('blocked');setImportError(error instanceof Error ? error.message : '無法匯入課表。')}};
const importBatch=()=>{const next=createBatch(raw,batchEdits);if(!next.length||!mayReplace())return;change(next);resetExploration();celebrated.current.clear();setGoal(DEFAULT_GOAL);setCurriculumTitle(batchTitle.trim());setBuilder(true);setSelected(null);setTerm(0);setFilter('all');setRequirement('all');setQ('');setModal(false);setIntro(false);};
const copyShare=async()=>{
  const url=new URL(location.href);
  url.hash=shareHash({title:curriculumTitle,courses,goal,schemaVersion:1});
  try { await navigator.clipboard.writeText(url.href); } catch { window.prompt('複製分享網址', url.href); }
};return <><main inert={intro||modal||confirm||poster}><header className="orbit-toolbar" inert={compact&&panelOpen&&!intro}><div className="brand"><span className="brand-mark">O</span><div><b>百軌 <span className="orbit-number">100 Orbits</span></b><small>你的大學，你的運行軌跡</small></div></div><button className="home-btn" onClick={()=>setIntro(true)}><Home size={14}/>返回啟動頁</button><select aria-label="目前課綱" value={builder?'custom':key} onChange={e=>{if(e.target.value!=='custom')load(e.target.value as keyof typeof templates)}}>{builder&&<option value="custom">✨ 自訂：{curriculumTitle||'未命名課綱'}</option>}{Object.entries(templates).map(([k,v])=><option value={k} key={k}>{v.name}</option>)}</select><button className={`mode ${builder?'editing':''}`} onClick={()=>{setBuilder(!builder);setSelected(null);setFilter('all');setRequirement('all')}}>{builder?<><Wrench size={14}/>編輯課綱模式</>:<><Gamepad2 size={14}/>模擬選課模式</>}</button><div className="header-actions">{!intro&&!poster&&!modal&&!confirm&&<AudioControl sound={audio}/> }<button className="poster-button" onClick={openAtlas}>🌟 生成專屬星圖海報</button><details className="orbit-tools" ref={toolsMenu}><summary>更多工具</summary><div className="orbit-tools-popover" onClick={event=>{if((event.target as HTMLElement).closest?.("button")&&toolsMenu.current)toolsMenu.current.open=false}}><button className="ai" onClick={()=>setModal(true)}><Sparkles size={14}/>匯入課表</button>{import.meta.env.MODE!=='offline'&&location.protocol!=='file:'&&<button onClick={copyShare}><Link2 size={14}/>分享</button>}<button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({title:curriculumTitle,courses,goal,schemaVersion:1})],{type:'application/json'}));a.download='100-orbits.json';a.click()}}><Download size={14}/>JSON</button><button onClick={()=>load(key)}><RotateCcw size={14}/>重置</button><button disabled={!previous} onClick={undo}>復原上一步</button><button onClick={()=>setGuide(true)}>操作引導</button></div></details></div></header>{notice&&<p className="orbit-notice" role="status">{notice}</p>}{guide&&!intro&&<JourneyGuide onClose={()=>setGuide(false)}/>}<section className="layout orbit-workspace" data-panel={panelOpen?'open':'closed'}><div className="canvas-panel" inert={compact&&panelOpen&&!intro}><div className="canvas-title"><div><span className="eyebrow">KNOWLEDGE CONSTELLATION / 8-SEMESTER ORBIT</span>{builder?<div className="title-editor"><span>✏️</span><input value={curriculumTitle} onChange={e=>setCurriculumTitle(e.target.value)} placeholder="點此輸入你的系所或自訂課綱名稱..."/><b>｜ {goal} 學分</b></div>:<h1>{templates[key].name}</h1>}</div><button className="overview-toggle" aria-expanded={panelOpen} aria-controls="orbit-info" onClick={event=>{panelTrigger.current=event.currentTarget;if(panelOpen){setPanelOpen(false);return;}setInspected(null);setRelations(false);setPanelOpen(true);requestAnimationFrame(()=>document.querySelector<HTMLElement>('#orbit-info h2')?.focus())}}>{panelOpen?'隱藏資訊面板':'學分總覽'}</button></div><div className="canvas-tools"><div className="filter-pills" aria-label="學習軌道篩選">
<button aria-pressed={activeTrack==='all'} className={activeTrack==='all'?'active':''} onClick={()=>setFilter('all')}>全部顯示</button>{trackOptions.map(track=><button aria-pressed={activeTrack===track} className={activeTrack===track?'active':''} key={track} onClick={()=>setFilter(track)}><i className="dot" style={{background:trackColors[track]}}/>{trackLabels[track]}</button>)}</div>
<label className="requirement-filter">修課性質<select aria-label="修課性質" value={requirement} onChange={event=>setRequirement(event.target.value as Requirement|'all')}><option value="all">全部</option>{requirements.map(key=><option key={key} value={key}>{requirementLabels[key]}</option>)}</select></label><div className="term-pills"><button className={!term?'active':''} onClick={()=>setTerm(0)}>全部學期</button>{[1,2,3,4].map(y=><button key={y} className={term===y?'active':''} onClick={()=>setTerm(y)}>大{['一','二','三','四'][y-1]}</button>)}</div><label className="course-search"><Search size={12}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="搜尋課程節點"/></label></div>{builder&&<div className="builder-banner">⚡ 編輯模式開啟中：依序點擊兩個節點即可建立／解除擋修軌道。<button onClick={()=>setConfirm(true)}>清空畫布</button></div>}{!courses.length&&<p className="journey-hint">目前沒有課程。請按學期欄位的「新增課程」，或<button onClick={()=>{setTab('text');setModal(true)}}>批次匯入課表</button>。</p>}<div className="orbit-timeline" ref={timeline}><div className="tree eight">{sems.map((name,i)=>{const ss=i+1,cs=courses.filter(c=>c.semester===ss),subtotal=cs.filter(c=>c.status==='completed'||c.status==='planned').reduce((s,c)=>s+c.credits,0);return <div className={`year ${term&&Math.ceil(ss/2)!==term?'term-dim':''}`} key={ss} data-semester={ss}><div className="year-label"><span>{ss%2?'SEMESTER A':'SEMESTER B'}</span>{name}<small>{subtotal}/{cs.reduce((s,c)=>s+c.credits,0)} CR</small></div>{cs.map(c=>{const relation=detail&&relations?(c.id===detail.id?'current':upstream.has(c.id)?'before':downstream.has(c.id)?'after':'unrelated'):'';
const label=classification(c);
const dim=!matchesClassification(c,activeTrack,requirement)||(!!q&&!c.title.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()))||relation==='unrelated';
return <article className={`orbit-node ${relation}${dim?" orbit-filtered":""}`} key={c.id} data-course-id={c.id}>
  <button type="button" className={`course ${c.status} ${dim?'dim':''} ${selected===c.id?'link-source':''}`} onClick={()=>toggle(c)}>
    <span className="course-head"><span className="cat-dot" style={{background:trackColors[label.learningTrack]}}/><strong title={c.title}>{c.title}</strong><em>{c.credits} CR</em></span>
    <span className="course-classification"><span>{trackLabels[label.learningTrack]}</span><span>{requirementLabels[label.requirement]}</span></span>
    <span className="course-meta">{c.status==='locked'?<Lock size={13}/>:c.status==='completed'?<Check size={13}/>:c.status==='planned'?<Sparkles size={13}/>:<Zap size={13}/>}<span>{builder?'設定先修':statusLabels[c.status]}</span></span>
  </button>
  {relation&&relation!=='unrelated'&&<span className="orbit-node-role" aria-label={relation==='current'?'目前課程':relation==='before'?'前置課程':'後續課程'}>{relation==='current'?'◆':relation==='before'?'←':'→'}</span>}
  <button type="button" className="course-more" aria-label={`查看更多：${c.title}`} onClick={e=>inspect(c.id,e.currentTarget)}>查看更多 <span aria-hidden="true">›</span></button>
</article>})}{builder&&<button className="add-node" onClick={()=>{const c:Course={id:`custom${Date.now()}`,title:'新課程',credits:3,category:'elective',learningTrack:'unclassified',requirement:'unspecified',semester:ss,year:Math.ceil(ss/2),prerequisites:[],status:'available'};change([...courses,c])}}><Plus size={13}/>新增課程</button>}</div>})}</div>{detail&&relations&&<DependencyLines viewport={timeline} graph={graph} linked={linked}/>}</div></div>{panelOpen&&<>{compact&&<button type="button" className="orbit-panel-scrim" aria-label="關閉面板背景" tabIndex={-1} onClick={()=>{setPanelOpen(false);restorePanelFocus()}}/>}
<aside id="orbit-info" className="workspace-panel" aria-label={detail?'課程資訊':'學分資訊'} role={compact?'dialog':undefined} aria-modal={compact||undefined} onKeyDown={compact?trapFocus:undefined}>
{detail?(editingId===detail.id?<CourseEditor key={detail.id} course={detail}
  onSave={updated=>{change(courses.map(c=>c.id===updated.id?updated:c));setEditingId(null)}}
  onClose={()=>setEditingId(null)} onDelete={()=>deleteCourse(detail)}/>:<CourseInspector course={detail} graph={graph} exploring={relations}
  onExplore={()=>{setRelations(!relations);if(!relations)setTerm(0)}} onClose={closeDetail}
  onCanvas={compact&&relations?()=>{setPanelOpen(false);restorePanelFocus()}:undefined}
  onEdit={builder?()=>setEditingId(detail.id):undefined}
  onInspect={inspect} preview={future} onPreview={id=>setFuture(current=>{const next=new Set(current);if(next.has(id))next.delete(id);else next.add(id);return next})}/>)
:<><div className="overview-heading"><h2 tabIndex={-1}>學分總覽</h2><button type="button" onClick={()=>{setPanelOpen(false);restorePanelFocus()}}>關閉總覽</button></div>
<CreditRing done={done} goal={goal} planned={summary.planned}/><div className="orbit-rate"><span>專屬軌跡達成率</span><b>{Number(summary.actualRate.toFixed(2))}%</b><i><em style={{width:`${Math.min(100,summary.actualRate)}%`}}/></i></div><CreditNavigator goal={goal} summary={summary} onGoal={value=>{if(value!==goal){remember();setGoal(value);setNotice('已儲存學分目標。')}}} onTerm={focusTerm}/>
<TrackOverview data={distribution}/></>}
</aside></>}</section></main>{modal&&<div className="overlay journey-modal"><div className="modal" role="dialog" aria-modal="true" aria-label="匯入課表" onKeyDown={trapFocus}><button className="close" aria-label="關閉匯入" onClick={()=>setModal(false)}><X/></button><span className="eyebrow">ZERO-COST COURSE IMPORTER</span><h2>匯入課表</h2><div className="tabs"><button className={tab==='text'?'selected':''} onClick={()=>setTab('text')}>批次文字匯入</button><button className={tab==='json'?'selected':''} onClick={()=>setTab('json')}>進階：JSON 匯入</button></div>{tab==='text'?<><p>每個學期先寫標題，再用「課名,學分,修課性質,學習軌道」逐行輸入。舊版三欄格式仍可使用，預覽可調整分類。</p><div className="import-example"><button onClick={()=>{if(!raw.trim()||window.confirm('以範例取代目前輸入的文字？'))updateRaw(example)}}>填入格式範例</button><button onClick={async()=>{try{await navigator.clipboard.writeText(example);setCopyMessage('已複製範例')}catch{window.prompt('複製格式範例',example)}}}>複製範例</button><span role="status">{copyMessage}</span></div><label className="import-field">課綱名稱（選填）<input value={batchTitle} onChange={e=>setBatchTitle(e.target.value)}/></label><label className="import-field">貼上課程文字<textarea autoFocus value={raw} onChange={e=>updateRaw(e.target.value)} placeholder={example}/></label><BatchPreview result={parsed} edits={batchEdits} onEdit={(line,update)=>setBatchEdits(current=>({...current,[line]:{...current[line],...update}}))}/><button className="parse-btn" disabled={!!parsed.errors||!parsed.valid.length} onClick={importBatch}>確認匯入課綱</button></>:<><p>可貼上百軌 JSON 備份，或貼入已驗證的課程 JSON。不用透過外部 AI 即可匯入。</p><textarea aria-label="貼上課綱 JSON" value={json} onChange={e=>setJson(e.target.value)} placeholder="貼上 AI 產生的課程 JSON 陣列"/><button className="parse-btn" onClick={async()=>{const prompt='請將課綱轉為 JSON 陣列，每筆有唯一 id、title、credits、category（舊格式 required/elective/cross）、semester（1 至 8）、prerequisites（先修課 ID 陣列）。可另填 learningTrack（foundation/specialization/exploration/unclassified）與 requirement（required/elective/unspecified）。不確定請填待分類或未指定。';try{await navigator.clipboard.writeText(prompt)}catch{window.prompt('複製 AI 轉換指令',prompt)}}}><Copy size={14}/>複製 AI 轉換指令</button>{importError&&<p role="alert">{importError}</p>}<button className="parse-btn purple-btn" onClick={importJson}>驗證並生成星圖</button></>}</div></div>}{confirm&&<div className="overlay"><div className="confirm modal"><h2>建立全新空白星圖？</h2><p>會清空所有課程與擋修連線。</p><button className="danger" onClick={()=>{change([]);setConfirm(false)}}>確認清空</button><button className="parse-btn" onClick={()=>setConfirm(false)}>取消</button></div></div>}{poster&&<AtlasPoster courses={courses} title={curriculumTitle.trim()||(builder?'自訂課綱':templates[key].name.split('｜')[0])} goal={goal} onBack={closeAtlas} audio={<AudioControl sound={audio}/>} onBirthStop={endAtlasSound} onDownload={()=>audio.engine.cue('download')}/>} {intro&&<UniverseHome saved={courses!==defaultCourses||!!curriculumTitle} blocked={modal} version={version} audio={<AudioControl sound={audio}/>}
  offline={import.meta.env.MODE==='offline'} download={import.meta.env.MODE==='release'?import.meta.env.BASE_URL+'downloads/100-Orbits.html':undefined}
  templates={Object.entries(templates).map(([id,template])=>({id,title:template.name}))}
  onExplore={id=>start(false,id as keyof typeof templates)} onCreate={()=>start(true)}
  onImport={()=>{setTab('text');setModal(true)}} onResume={()=>{setIntro(false);setBuilder(true)}}/>}{win&&<div className="starburst">{Array.from({length:36},(_,i)=><i key={i} style={{'--i':i} as any}/>)}<div>✦ 專業修課規劃目標達成 ✦</div></div>}</>}
