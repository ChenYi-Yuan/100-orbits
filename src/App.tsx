import { version } from '../package.json';
import { CreditNavigator, CourseInspector, DependencyLines, statusLabels } from './navigator';
import { summarize, courseGraph, removeCourse, newlyLocked } from './navigation';
import { BatchPreview, JourneyGuide, journeySeen, trapFocus } from './journey';
import { createBatch, parseBatch, example } from './batch-import';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Lock,Check,Sparkles,RotateCcw,Zap,X,Plus,Gamepad2,Wrench,Link2,Download,Copy,Trash2,Save,Music,Home,Search} from 'lucide-react';
import { normalize as norm, readCurriculum, readShare, shareHash, type Course, type Status, type Category, DEFAULT_GOAL, validGoal } from './curriculum';
const STORE='100-orbits-v05';const cats:{id:Category;label:string;goal:number;color:string}[]=[{id:'required',label:'必修課',goal:60,color:'#9a7bff'},{id:'elective',label:'專業選修',goal:25,color:'#43edc5'},{id:'cross',label:'跨域與實務',goal:15,color:'#ffbf58'}];const sems=['大一上','大一下','大二上','大二下','大三上','大三下','大四上','大四下'];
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
6|機器動力學|2|E
7|光電檢測與實習|2|R|光電工程
7|機電整合|3|E|自動控制
7|機器人學|3|X|自動控制
7|工業4.0概論|3|X
8|電動車科技|3|X
8|伺服控制|3|E|自動控制`);
const templates={cs:{name:'資訊工程系｜100 學分',courses:cs},design:{name:'跨域互動設計學士學位學程｜100 學分',courses:design},scm:{name:'供應鏈管理系｜100 學分',courses:scm},mech:{name:'機械工程系（智能與控制組）｜102 學分',courses:mech}};
function sound(k:'ok'|'plan'|'bad'|'win'){try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.connect(g);g.connect(a.destination);o.type=k==='bad'?'sawtooth':'sine';o.frequency.setValueAtTime(k==='bad'?130:k==='win'?660:k==='ok'?520:720,t);o.frequency.linearRampToValueAtTime(k==='win'?990:k==='ok'?780:560,t+.2);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.start();o.stop(t+.32)}catch{}}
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
  return { courses: cs, title: undefined };
}
function Poster({courses,title,onBack}:{courses:Course[];title:string;onBack:()=>void}){const canvas=useRef<HTMLCanvasElement>(null),[theme,setTheme]=useState(0);const palettes=[['#071329','#7c62ff','#4eeeff','#ffc15a'],['#17091f','#df58ff','#55dcff','#ff8eaf'],['#061d1d','#47f5d1','#7ce8ff','#f5da68']][theme];const lit=courses.filter(c=>c.status==='completed'||c.status==='planned');const credits=lit.reduce((s,c)=>s+c.credits,0);useEffect(()=>{const cv=canvas.current;if(!cv)return;const x=cv.getContext('2d')!,w=1600,h=1000,cx=800,cy=485;let raf=0,t=0;const pill=(txt:string,px:number,py:number,font:string,color:string)=>{x.font=font;const ww=x.measureText(txt).width+22;x.fillStyle='rgba(7,10,18,.78)';x.beginPath();x.roundRect(px-ww/2,py-16,ww,25,12);x.fill();x.fillStyle=color;x.textAlign='center';x.fillText(txt,px,py+2)};const draw=()=>{t++;x.fillStyle=palettes[0];x.fillRect(0,0,w,h);const bg=x.createRadialGradient(cx,cy,30,cx,cy,780);bg.addColorStop(0,palettes[1]+'35');bg.addColorStop(.55,palettes[2]+'12');bg.addColorStop(1,'#00000000');x.fillStyle=bg;x.fillRect(0,0,w,h);for(let i=0;i<190;i++){x.fillStyle=`rgba(215,245,255,${.12+(i%6)/24})`;x.fillRect((i*137)%w,(i*239)%h,(i%3)+1,(i%3)+1)}const pos=new Map<string,[number,number]>(),groups=[1,2,3,4].map(y=>lit.filter(c=>Math.ceil(c.semester/2)===y));groups.forEach((g,ri)=>{const rx=245+ri*125,ry=125+ri*68,rot=ri*.19;x.strokeStyle=palettes[2]+'45';x.lineWidth=2;x.beginPath();x.ellipse(cx,cy,rx,ry,rot,0,Math.PI*2);x.stroke();const n=Math.max(g.length,1),offset=ri*Math.PI/n+Math.PI/2;g.forEach((c,i)=>{let a=offset+i*Math.PI*2/n;let px=cx+Math.cos(a)*rx*Math.cos(rot)-Math.sin(a)*ry*Math.sin(rot),py=cy+Math.cos(a)*rx*Math.sin(rot)+Math.sin(a)*ry*Math.cos(rot);for(const [,p] of pos){if(Math.abs(px-p[0])<110&&Math.abs(py-p[1])<48){a+=.16;px=cx+Math.cos(a)*rx*Math.cos(rot)-Math.sin(a)*ry*Math.sin(rot);py=cy+Math.cos(a)*rx*Math.sin(rot)+Math.sin(a)*ry*Math.cos(rot)}}pos.set(c.id,[px,py])})});x.strokeStyle='rgba(192,232,255,.30)';x.lineWidth=1.2;lit.forEach(c=>c.prerequisites.forEach(pr=>{const a=pos.get(pr),b=pos.get(c.id);if(a&&b){x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}}));lit.forEach(c=>{const p=pos.get(c.id)!;const col=c.category==='required'?palettes[1]:c.category==='elective'?palettes[2]:palettes[3],g=x.createRadialGradient(p[0],p[1],1,p[0],p[1],25);g.addColorStop(0,'#fff');g.addColorStop(.18,col);g.addColorStop(1,'transparent');x.fillStyle=g;x.beginPath();x.arc(p[0],p[1],25,0,Math.PI*2);x.fill();pill(c.title,p[0],p[1]+34,'16px sans-serif','#edfaff');pill(`${c.credits} CR · ${c.status==='completed'?'完成':'預選'}`,p[0],p[1]+62,'12px sans-serif',col)});const pulse=1+Math.sin(t*.05)*.07,core=x.createRadialGradient(cx,cy,0,cx,cy,120*pulse);core.addColorStop(0,'#fff');core.addColorStop(.12,palettes[3]);core.addColorStop(.42,palettes[1]+'cc');core.addColorStop(1,'transparent');x.fillStyle=core;x.beginPath();x.arc(cx,cy,120*pulse,0,Math.PI*2);x.fill();x.strokeStyle='#fff';x.globalAlpha=.55;x.beginPath();x.moveTo(cx-135,cy);x.lineTo(cx+135,cy);x.moveTo(cx,cy-135);x.lineTo(cx,cy+135);x.stroke();x.globalAlpha=1;x.fillStyle='#fff';x.shadowColor='#000';x.shadowBlur=10;x.font='bold 29px sans-serif';x.textAlign='center';x.fillText(title||'我的知識星圖',cx,cy-8);x.shadowBlur=0;pill(`已點亮 ${credits} CR（已修 ${lit.filter(c=>c.status==='completed').reduce((sum,c)=>sum+c.credits,0)} · 含預選）`,cx,cy+30,'17px sans-serif',palettes[2]);x.fillStyle='rgba(220,240,255,.75)';x.font='15px sans-serif';x.textAlign='left';x.fillText('🪐 百軌 100 Orbits — 扣掉共同必修後，剩下的 100 學分決定你是誰',50,944);x.font='13px sans-serif';x.fillText(`生成日期 ${new Date().toLocaleDateString('zh-TW')} · 必修／選修／跨域 ${lit.filter(c=>c.category==='required').length}／${lit.filter(c=>c.category==='elective').length}／${lit.filter(c=>c.category==='cross').length}`,50,970);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)raf=requestAnimationFrame(draw)};draw();return()=>cancelAnimationFrame(raf)},[courses,title,theme,palettes]);const download=()=>{const a=document.createElement('a');a.href=canvas.current!.toDataURL('image/png');a.download=`100-Orbits-${title||'我的知識星圖'}.png`;a.click()};return <div className="poster-view"><div className="poster-top"><div><span className="eyebrow">MY ORBIT CONSTELLATION</span><h1>專屬知識星圖</h1></div><div className="poster-header-actions"><button onClick={()=>setTheme((theme+1)%3)}>🎨 切換星圖配色</button><button className="poster-download" onClick={download}>📸 下載高畫質星圖 (PNG)</button><button onClick={onBack}>🔙 返回編輯星軌</button></div></div><canvas ref={canvas} width="1600" height="1000"/></div>}export default function App(){const [saved] = useState(restore); const [courses,setCourses]=useState<Course[]>(saved.courses),[key,setKey]=useState<keyof typeof templates>('cs'),[intro,setIntro]=useState(true),[builder,setBuilder]=useState(false),[modal,setModal]=useState(false),[tab,setTab]=useState<'text'|'json'>('text'),[raw,setRaw]=useState(''),[json,setJson]=useState(''),[filter,setFilter]=useState<'all'|Category>('all'),[term,setTerm]=useState(0),[q,setQ]=useState(''),[selected,setSelected]=useState<string|null>(null),[confirm,setConfirm]=useState(false),[bgm,setBgm]=useState(false),[win,setWin]=useState(false),[poster,setPoster]=useState(false),[curriculumTitle,setCurriculumTitle]=useState(saved.title ?? '');const bgmRef=useRef<HTMLAudioElement>(null);
const [exploring,setExploring]=useState(false), [guide,setGuide]=useState(()=>!journeySeen()), [batchTitle,setBatchTitle]=useState(''), [copyMessage,setCopyMessage]=useState('');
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
  setInspected(null);setRelations(false);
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
  setFuture(new Set()); setPrevious(null); setNotice('已復原上一筆修改。');
}
function inspect(id:string,trigger?:HTMLButtonElement) {
  if(trigger)panelTrigger.current=trigger;
  setInspected(id);setPanelOpen(true);
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('.inspector-heading h2')?.focus());
}
function focusTerm(semester:number) {
  setTerm(Math.ceil(semester/2));
  if(compact)setPanelOpen(false);
  document.querySelector(`[data-semester="${semester}"]`)?.scrollIntoView({block:'nearest',inline:'start'});
}
function editCourse(course:Course) {
  const name=window.prompt('輸入課程名稱，或輸入 DELETE 刪除課程。',course.title);
  if (name==='DELETE') {
    const affected=graph.downstream(course.id);
    if (affected.size && !window.confirm(`刪除「${course.title}」會移除 ${graph.after(course.id).length} 條直接先修關係，影響 ${affected.size} 門下游課程。確定繼續？`)) return;
    change(removeCourse(courses,course.id));
    if (inspected===course.id) { setInspected(null); setRelations(false); }
    if (selected===course.id) setSelected(null);
    setFuture(current=>new Set([...current].filter(id=>id!==course.id)));
  } else if (name?.trim() && name.trim()!==course.title) {
    change(courses.map(c=>c.id===course.id?{...c,title:name.trim()}:c));
  }
}
function resetExploration() { setInspected(null);setRelations(false);setFuture(new Set()); }useEffect(() => {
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
  if(modal||confirm){setModal(false);setConfirm(false);return}
  setSelected(null);
  if(detail)closeDetail();else if(compact&&panelOpen){setPanelOpen(false);restorePanelFocus()}
}};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[compact,detail,modal,confirm,panelOpen]);const change=(x:Course[])=>{remember();setCourses(norm(x));setNotice('')};const {done}=summary;useEffect(()=>{if(done>=goal){setWin(true);sound('win');const t=setTimeout(()=>setWin(false),3500);return()=>clearTimeout(t)}},[done,goal]);const stats=cats.map(a=>({...a,done:courses.filter(c=>c.category===a.id&&c.status==='completed').reduce((s,c)=>s+c.credits,0),plan:courses.filter(c=>c.category===a.id&&c.status==='planned').reduce((s,c)=>s+c.credits,0)}));const mayReplace=()=>courses===cs&&!curriculumTitle || window.confirm('這會取代目前星圖。若要保留，請取消後用頂部 JSON 匯出備份。確定繼續？');
const start=(create:boolean,k:keyof typeof templates='cs')=>{if(!mayReplace())return;remember();resetExploration();setGoal(DEFAULT_GOAL);setExploring(false);setSelected(null);setTerm(0);setQ('');sound('plan');if(CUSTOM_BGM_URL&&import.meta.env.MODE!=='offline'){void bgmRef.current?.play().then(()=>setBgm(true)).catch(()=>setBgm(false))}setIntro(false);setBuilder(create);setFilter('all');if(create){setCurriculumTitle('');change([])}else{setKey(k);setCurriculumTitle('');change(templates[k].courses.map(x=>({...x})))}};const toggle=(c:Course)=>{if(builder){if(!selected){setSelected(c.id);return}if(selected===c.id){setSelected(null);return}const from=selected;const to=c.id;const cyclic=(id:string,target:string):boolean=>courses.filter(x=>x.prerequisites.includes(id)).some(x=>x.id===target||cyclic(x.id,target));if(c.prerequisites.includes(from))change(courses.map(x=>x.id===to?{...x,prerequisites:x.prerequisites.filter(p=>p!==from)}:x));else if(!cyclic(to,from))change(courses.map(x=>x.id===to?{...x,prerequisites:[...x.prerequisites,from]}:x));else sound('bad');setSelected(null);return}if(c.status==='locked'){sound('bad');return}const n:Status=c.status==='available'?'completed':c.status==='completed'?'planned':c.status==='planned'?'available':'available';const next=norm(courses.map(x=>x.id===c.id?{...x,status:n}:x));const impact = newlyLocked(courses,next,c.id);
if(c.status==='completed'&&impact.length&&!window.confirm(`撤銷「${c.title}」會使 ${impact.length} 門下游課程回鎖：${impact.map(x=>x.title).join('、')}。確定繼續？`))return;
sound(n==='completed'?'ok':'plan');change(next)};const load=(k:keyof typeof templates)=>{if(!mayReplace())return;remember();resetExploration();setGoal(DEFAULT_GOAL);setSelected(null);setCurriculumTitle('');setKey(k);setBuilder(false);setFilter('all');change(templates[k].courses.map(x=>({...x})))};const parsed=useMemo(()=>parseBatch(raw),[raw]);const [importError,setImportError]=useState('');
const importJson=()=>{try{
  const next=readCurriculum(JSON.parse(json));
  if(!mayReplace())return; setIntro(false);setTerm(0);setFilter('all');setQ('');
  change(next.courses); resetExploration(); setGoal(next.goal ?? DEFAULT_GOAL); setCurriculumTitle(next.title ?? ''); setBuilder(true); setSelected(null); setImportError(''); setModal(false);
}catch(error){sound('bad');setImportError(error instanceof Error ? error.message : '無法匯入課表。')}};
const importBatch=()=>{const next=createBatch(raw);if(!next.length||!mayReplace())return;change(next);resetExploration();setGoal(DEFAULT_GOAL);setCurriculumTitle(batchTitle.trim());setBuilder(true);setSelected(null);setTerm(0);setFilter('all');setQ('');setModal(false);setIntro(false);};
const copyShare=async()=>{
  const url=new URL(location.href);
  url.hash=shareHash({title:curriculumTitle,courses,goal,schemaVersion:1});
  try { await navigator.clipboard.writeText(url.href); } catch { window.prompt('複製分享網址', url.href); }
};return <><main inert={intro||modal||confirm||poster}><header className="orbit-toolbar" inert={compact&&panelOpen&&!intro}><div className="brand"><span className="brand-mark">O</span><div><b>百軌 <span className="orbit-number">100 Orbits</span></b><small>你的大學，你的運行軌跡</small></div></div><button className="home-btn" onClick={()=>setIntro(true)}><Home size={14}/>返回啟動頁</button><select aria-label="目前課綱" value={builder?'custom':key} onChange={e=>{if(e.target.value!=='custom')load(e.target.value as keyof typeof templates)}}>{builder&&<option value="custom">✨ 自訂：{curriculumTitle||'未命名課綱'}</option>}{Object.entries(templates).map(([k,v])=><option value={k} key={k}>{v.name}</option>)}</select><button className={`mode ${builder?'editing':''}`} onClick={()=>{setBuilder(!builder);setSelected(null);setFilter('all')}}>{builder?<><Wrench size={14}/>編輯課綱模式</>:<><Gamepad2 size={14}/>模擬選課模式</>}</button><div className="header-actions"><button className="poster-button" onClick={()=>setPoster(true)}>🌟 生成專屬星圖海報</button><details className="orbit-tools" ref={toolsMenu}><summary>更多工具</summary><div className="orbit-tools-popover" onClick={event=>{if((event.target as HTMLElement).closest?.("button")&&toolsMenu.current)toolsMenu.current.open=false}}><button className={bgm?'music-on':''} onClick={()=>{if(!CUSTOM_BGM_URL||import.meta.env.MODE==='offline')return;if(bgm){bgmRef.current?.pause();setBgm(false)}else{void bgmRef.current?.play().then(()=>setBgm(true)).catch(()=>setBgm(false))}}}><Music size={14}/>星際 BGM</button><button className="ai" onClick={()=>setModal(true)}><Sparkles size={14}/>匯入課表</button>{import.meta.env.MODE!=='offline'&&location.protocol!=='file:'&&<button onClick={copyShare}><Link2 size={14}/>分享</button>}<button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({title:curriculumTitle,courses,goal,schemaVersion:1})],{type:'application/json'}));a.download='100-orbits.json';a.click()}}><Download size={14}/>JSON</button><button onClick={()=>load(key)}><RotateCcw size={14}/>重置</button><button disabled={!previous} onClick={undo}>復原上一步</button><button onClick={()=>setGuide(true)}>操作引導</button></div></details></div></header>{notice&&<p className="orbit-notice" role="status">{notice}</p>}{guide&&!intro&&<JourneyGuide onClose={()=>setGuide(false)}/>}<section className="layout orbit-workspace" data-panel={panelOpen?'open':'closed'}><div className="canvas-panel" inert={compact&&panelOpen&&!intro}><div className="canvas-title"><div><span className="eyebrow">KNOWLEDGE CONSTELLATION / 8-SEMESTER ORBIT</span>{builder?<div className="title-editor"><span>✏️</span><input value={curriculumTitle} onChange={e=>setCurriculumTitle(e.target.value)} placeholder="點此輸入你的系所或自訂課綱名稱..."/><b>｜ {goal} 學分</b></div>:<h1>{templates[key].name}</h1>}</div><div className="legend">{cats.map(c=><span key={c.id}><i className="dot" style={{background:c.color}}/>{c.label}</span>)}</div><button className="overview-toggle" aria-expanded={panelOpen} aria-controls="orbit-info" onClick={event=>{panelTrigger.current=event.currentTarget;if(panelOpen){setPanelOpen(false);return;}setInspected(null);setRelations(false);setPanelOpen(true);requestAnimationFrame(()=>document.querySelector<HTMLElement>('#orbit-info h2')?.focus())}}>{panelOpen?'隱藏資訊面板':'學分總覽'}</button></div><div className="canvas-tools"><div className="filter-pills">{([{id:'all',label:'全部顯示'},...cats] as any[]).map(x=><button className={filter===x.id?'active':''} key={x.id} onClick={()=>setFilter(x.id)}>{x.label}</button>)}</div><div className="term-pills"><button className={!term?'active':''} onClick={()=>setTerm(0)}>全部學期</button>{[1,2,3,4].map(y=><button key={y} className={term===y?'active':''} onClick={()=>setTerm(y)}>大{['一','二','三','四'][y-1]}</button>)}</div><label className="course-search"><Search size={12}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="搜尋課程節點"/></label></div>{builder&&<div className="builder-banner">⚡ 編輯模式開啟中：依序點擊兩個節點即可建立／解除擋修軌道。<button onClick={()=>setConfirm(true)}>清空畫布</button></div>}{!courses.length&&<p className="journey-hint">目前沒有課程。請按學期欄位的「新增課程」，或<button onClick={()=>{setTab('text');setModal(true)}}>批次匯入課表</button>。</p>}<div className="orbit-timeline" ref={timeline}><div className="tree eight">{sems.map((name,i)=>{const ss=i+1,cs=courses.filter(c=>c.semester===ss),subtotal=cs.filter(c=>c.status==='completed'||c.status==='planned').reduce((s,c)=>s+c.credits,0);return <div className={`year ${term&&Math.ceil(ss/2)!==term?'term-dim':''}`} key={ss} data-semester={ss}><div className="year-label"><span>{ss%2?'SEMESTER A':'SEMESTER B'}</span>{name}<small>{subtotal}/{cs.reduce((s,c)=>s+c.credits,0)} CR</small></div>{cs.map(c=>{const relation=detail&&relations?(c.id===detail.id?'current':upstream.has(c.id)?'before':downstream.has(c.id)?'after':'unrelated'):'';
const dim=relation ? relation==='unrelated' : (filter!=='all'&&filter!==c.category)||(!!q&&!c.title.includes(q));
return <article className={`orbit-node ${relation}`} key={c.id} data-course-id={c.id}>
  <button type="button" className={`course ${c.status} ${dim?'dim':''} ${selected===c.id?'link-source':''}`} onClick={()=>toggle(c)}>
    <span className="course-head"><span className="cat-dot" style={{background:cats.find(x=>x.id===c.category)?.color}}/><strong title={c.title}>{c.title}</strong><em>{c.credits} CR</em></span>
    <span className="course-meta">{c.status==='locked'?<Lock size={13}/>:c.status==='completed'?<Check size={13}/>:c.status==='planned'?<Sparkles size={13}/>:<Zap size={13}/>}<span>{builder?'設定先修':statusLabels[c.status]}</span></span>
  </button>
  {relation&&relation!=='unrelated'&&<span className="orbit-node-role" aria-label={relation==='current'?'目前課程':relation==='before'?'前置課程':'後續課程'}>{relation==='current'?'◆':relation==='before'?'←':'→'}</span>}
  <button type="button" className="course-more" aria-label={`查看更多：${c.title}`} onClick={e=>inspect(c.id,e.currentTarget)}>查看更多 <span aria-hidden="true">›</span></button>
</article>})}{builder&&<button className="add-node" onClick={()=>{const c:Course={id:`custom${Date.now()}`,title:'新課程',credits:3,category:'elective',semester:ss,year:Math.ceil(ss/2),prerequisites:[],status:'available'};change([...courses,c])}}><Plus size={13}/>新增課程</button>}</div>})}</div>{detail&&relations&&<DependencyLines viewport={timeline} graph={graph} linked={linked}/>}</div></div>{panelOpen&&<>{compact&&<button type="button" className="orbit-panel-scrim" aria-label="關閉面板背景" tabIndex={-1} onClick={()=>{setPanelOpen(false);restorePanelFocus()}}/>}
<aside id="orbit-info" className="workspace-panel" aria-label={detail?'課程資訊':'學分資訊'} role={compact?'dialog':undefined} aria-modal={compact||undefined} onKeyDown={compact?trapFocus:undefined}>
{detail?<CourseInspector course={detail} graph={graph} exploring={relations}
  onExplore={()=>{setRelations(!relations);if(!relations)setTerm(0)}} onClose={closeDetail}
  onCanvas={compact&&relations?()=>{setPanelOpen(false);restorePanelFocus()}:undefined}
  onEdit={builder?()=>editCourse(detail):undefined}
  onInspect={inspect} preview={future} onPreview={id=>setFuture(current=>{const next=new Set(current);if(next.has(id))next.delete(id);else next.add(id);return next})}/>
:<><div className="overview-heading"><h2 tabIndex={-1}>學分總覽</h2><button type="button" onClick={()=>{setPanelOpen(false);restorePanelFocus()}}>關閉總覽</button></div>
<div className="radar"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="48"/><circle className="ring-done" cx="60" cy="60" r="48" strokeDasharray={`${Math.min(summary.actualRate,100)*3.02} 302`}/></svg><div><b>{done}</b><span>/ {goal} 學分</span></div></div><div className="orbit-rate"><span>專屬軌跡達成率</span><b>{Number(summary.actualRate.toFixed(2))}%</b><i><em style={{width:`${Math.min(100,summary.actualRate)}%`}}/></i></div><CreditNavigator goal={goal} summary={summary} onGoal={value=>{if(value!==goal){remember();setGoal(value);setNotice('已儲存學分目標。')}}} onTerm={focusTerm}/>
<details className="orbit-terms"><summary>按分類查看</summary><div className="baskets">{stats.map(s=><div className="basket" key={s.id}><div><span><i className="dot" style={{background:s.color}}/>{s.label}</span><b>{s.done}<small> 學分</small></b></div><div className="bar"><i style={{width:`${Math.min(100,s.done/goal*100)}%`,background:s.color}}/></div></div>)}</div></details></>}
</aside></>}</section></main>{modal&&<div className="overlay journey-modal"><div className="modal" role="dialog" aria-modal="true" aria-label="匯入課表" onKeyDown={trapFocus}><button className="close" aria-label="關閉匯入" onClick={()=>setModal(false)}><X/></button><span className="eyebrow">ZERO-COST COURSE IMPORTER</span><h2>匯入課表</h2><div className="tabs"><button className={tab==='text'?'selected':''} onClick={()=>setTab('text')}>批次文字匯入</button><button className={tab==='json'?'selected':''} onClick={()=>setTab('json')}>進階：JSON 匯入</button></div>{tab==='text'?<><p>每個學期先寫標題，每門課各一行。匯入後可自行設定先修關係。</p><div className="import-example"><button onClick={()=>{if(!raw.trim()||window.confirm('以範例取代目前輸入的文字？'))setRaw(example)}}>填入格式範例</button><button onClick={async()=>{try{await navigator.clipboard.writeText(example);setCopyMessage('已複製範例')}catch{window.prompt('複製格式範例',example)}}}>複製範例</button><span role="status">{copyMessage}</span></div><label className="import-field">課綱名稱（選填）<input value={batchTitle} onChange={e=>setBatchTitle(e.target.value)}/></label><label className="import-field">貼上課程文字<textarea autoFocus value={raw} onChange={e=>setRaw(e.target.value)} placeholder={example}/></label><BatchPreview result={parsed}/><button className="parse-btn" disabled={!!parsed.errors||!parsed.valid.length} onClick={importBatch}>確認匯入課綱</button></>:<><p>可貼上百軌 JSON 備份，或貼入已驗證的課程 JSON。不用透過外部 AI 即可匯入。</p><textarea aria-label="貼上課綱 JSON" value={json} onChange={e=>setJson(e.target.value)} placeholder="貼上 AI 產生的課程 JSON 陣列"/><button className="parse-btn" onClick={async()=>{const prompt='請將課綱轉為 JSON 陣列，每筆有 title, credits, category(required/elective/cross), semester(1-8), prerequisites。';try{await navigator.clipboard.writeText(prompt)}catch{window.prompt('複製 AI 轉換指令',prompt)}}}><Copy size={14}/>複製 AI 轉換指令</button>{importError&&<p role="alert">{importError}</p>}<button className="parse-btn purple-btn" onClick={importJson}>驗證並生成星圖</button></>}</div></div>}{confirm&&<div className="overlay"><div className="confirm modal"><h2>建立全新空白星圖？</h2><p>會清空所有課程與擋修連線。</p><button className="danger" onClick={()=>{change([]);setConfirm(false)}}>確認清空</button><button className="parse-btn" onClick={()=>setConfirm(false)}>取消</button></div></div>}<audio ref={bgmRef} src={CUSTOM_BGM_URL && import.meta.env.MODE!=='offline' ? import.meta.env.BASE_URL + String(CUSTOM_BGM_URL).replace(/^\//, '') : undefined} loop preload="none"/>{poster&&<Poster courses={courses} title={curriculumTitle||templates[key].name} onBack={()=>setPoster(false)}/>} {intro&&<div className="intro-overlay" inert={modal}><div className="orbit-bg"><i/><i/><i/><b/><b/><b/><b/></div><div className="intro-content"><span className="intro-kicker">KNOWLEDGE CONSTELLATION · 100 ORBITS</span><h1>百軌 <em>100 Orbits</em></h1><p>你的大學，你的運行軌跡。</p>{(courses !== cs || !!curriculumTitle) && <button className="parse-btn" style={{margin:"16px auto 0"}} onClick={()=>{setIntro(false);setBuilder(true);sound("plan")}}>繼續目前星圖</button>}<p className="journey-value">用八學期畫布規劃課程、看懂先修，把修課進度變成知識星圖。</p>
<div className="entry-cards journey-entries"><button className="entry-card" onClick={()=>setExploring(!exploring)} aria-expanded={exploring}><h2>先探索百軌</h2><p>試玩四套示範課綱</p></button><button className="entry-card" onClick={()=>{setTab('text');setModal(true)}}><h2>帶入我的課表</h2><p>一次貼上多門課，不需外部 AI</p></button><button className="entry-card" onClick={()=>start(true)}><h2>從空白開始</h2><p>自行新增課程與先修</p></button></div>
{exploring&&<div className="template-picks" aria-label="示範課綱">{(Object.keys(templates) as (keyof typeof templates)[]).map(k=><button key={k} onClick={()=>start(false,k)}>{templates[k].name}</button>)}</div>}
<p className="journey-trust">無須帳號或 API Key。存檔只在目前瀏覽器，清除資料前請匯出 JSON。線上與離線不會同步。示範課綱僅供規劃，不能判定官方畢業資格。</p><p className="offline-entry">v{version}</p>{import.meta.env.MODE==='release'&&<p className="offline-entry"><a href={`${import.meta.env.BASE_URL}downloads/100-Orbits.html`} download="100-Orbits.html">下載離線版</a><small>無需網路，雙擊 HTML 即可使用。</small></p>}{import.meta.env.MODE==='offline'&&<p className="offline-entry"><small>離線版 · 請使用 JSON 定期備份，搬移檔案或更換瀏覽器可能無法讀取原存檔。</small></p>}</div></div>}{win&&<div className="starburst">{Array.from({length:36},(_,i)=><i key={i} style={{'--i':i} as any}/>)}<div>✦ 專業修課規劃目標達成 ✦</div></div>}</>}
