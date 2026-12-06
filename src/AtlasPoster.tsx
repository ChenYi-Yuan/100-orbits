import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Download, SlidersHorizontal } from 'lucide-react';
import { ATLAS_HEIGHT, ATLAS_WIDTH, createAtlas, defaults, themes, type AtlasSettings } from './atlas-canvas';
import type { Course } from './curriculum';
import { trapFocus } from './journey';
import './atlas.css';

const store = '100-orbits-atlas-settings';
const densities = { minimal: '極簡收藏', standard: '標準星圖', full: '完整資訊' };
function restore(): AtlasSettings {
  try {
    const data = JSON.parse(localStorage.getItem(store) ?? '{}');
    return {
      title: typeof data.title === 'string' ? data.title.slice(0, 60) : '',
      author: typeof data.author === 'string' ? data.author.slice(0, 40) : '',
      declaration: typeof data.declaration === 'string' ? data.declaration.slice(0, 120) : '',
      theme: Number.isInteger(data.theme) && themes[data.theme] ? data.theme : 0,
      density: data.density === 'standard' || data.density === 'full' ? data.density : 'minimal',
      date: data.date === true,
    };
  } catch { return defaults; }
}

export function AtlasPoster({ courses, title, goal, onBack, audio, onDownload, onBirthStop }: {
  courses: Course[]; title: string; goal: number; onBack: () => void; audio:ReactNode;
  onDownload:()=>void; onBirthStop:()=>void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [settings, setSettings] = useState(restore);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [configOpen, setConfigOpen] = useState(false);
  const [animating, setAnimating] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [generated] = useState(() => new Intl.DateTimeFormat('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));

  useEffect(() => { back.current?.focus(); }, []);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { if (motion.matches) stopBirth(); };
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, [onBirthStop]);

  function stopBirth() { setAnimating(false);onBirthStop(); }

  const config = { courses, curriculum: title, goal, settings, generated };
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const atlas = createAtlas(ctx, { courses, curriculum: title, goal, settings, generated });
    setPageCount(atlas.pageCount);
    if (!animating || page !== 0) { atlas.draw(Math.min(page, atlas.pageCount - 1)); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 1850);
      atlas.draw(0, progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setAnimating(false);
    };
    atlas.draw(0, 0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [courses, title, goal, settings, generated, page, animating]);

  function update(next: AtlasSettings) {
    setSettings(next);
    setPage(0);
    stopBirth();
    try { localStorage.setItem(store, JSON.stringify(next)); } catch { /* Settings still work for the open preview. */ }
  }
  function download() {
    const output = document.createElement('canvas');
    output.width = ATLAS_WIDTH;
    output.height = ATLAS_HEIGHT;
    const ctx = output.getContext('2d');
    if (!ctx) return;
    createAtlas(ctx, config).draw(Math.min(page, pageCount - 1));
    const link = document.createElement('a');
    link.href = output.toDataURL('image/png');
    link.download = page ? `100-Orbits-索引-${page}.png` : '100-Orbits-我的知識星圖.png';
    link.click();
    onDownload();
  }

  return <section className="poster-view atlas-view" data-animating={animating} role="dialog" aria-modal="true" aria-label="專屬知識星圖" onKeyDown={event => {
    trapFocus(event);
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (configOpen) setConfigOpen(false);
    else if (animating) stopBirth();
    else onBack();
  }}>
    <header className="atlas-header">
      <div><span>100 ORBITS · {themes[settings.theme].name}</span><h1>專屬知識星圖</h1></div>
      <div className="atlas-actions">
        <button type="button" ref={back} onClick={onBack}><ArrowLeft size={16}/>返回編輯星軌</button>
        <button type="button" className="atlas-download" onClick={download}><Download size={16}/>下載高畫質星圖 (PNG)</button>
        <button type="button" aria-expanded={configOpen} aria-controls="atlas-settings" onClick={() => setConfigOpen(!configOpen)}><SlidersHorizontal size={16}/>海報設定</button>
        {animating && <button type="button" onClick={stopBirth}>跳過動畫</button>}
        {audio}
      </div>
    </header>
    {configOpen && <div className="atlas-settings" id="atlas-settings">
      <label>資訊密度<select value={settings.density} onChange={event => update({ ...settings, density: event.target.value as AtlasSettings['density'] })}>
        {Object.entries(densities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>配色<select value={settings.theme} onChange={event => update({ ...settings, theme: Number(event.target.value) })}>
        {themes.map((theme, i) => <option key={theme.name} value={i}>{theme.name}</option>)}
      </select></label>
      <label>海報標題<input maxLength={60} value={settings.title} placeholder="我的知識星圖" onChange={event => update({ ...settings, title: event.target.value })}/></label>
      <label>署名（選填）<input maxLength={40} value={settings.author} onChange={event => update({ ...settings, author: event.target.value })}/></label>
      <label className="atlas-declaration">學習宣言（選填）<textarea maxLength={120} rows={2} value={settings.declaration} onChange={event => update({ ...settings, declaration: event.target.value })}/></label>
      <div className="atlas-settings-actions">
        <label><input type="checkbox" checked={settings.date} onChange={event => update({ ...settings, date: event.target.checked })}/>顯示生成日期</label>
        <button type="button" onClick={() => update(defaults)}>還原預設</button>
      </div>
    </div>}
    {pageCount > 1 && <div className="atlas-pages">
      <label>下載頁面<select value={page} onChange={event => { setPage(Number(event.target.value)); stopBirth(); }}>
        <option value={0}>星圖主頁</option>
        {Array.from({ length: pageCount - 1 }, (_, i) => <option key={i} value={i + 1}>課程索引 {i + 1} / {pageCount - 1}</option>)}
      </select></label>
    </div>}
    <div className="atlas-preview"><canvas ref={canvas} width={ATLAS_WIDTH} height={ATLAS_HEIGHT} role="img"
      aria-label={page ? `課程索引第 ${page} 頁` : `${title}的知識星圖，已修 ${courses.filter(c => c.status === 'completed').reduce((sum, c) => sum + c.credits, 0)} 學分，目標 ${goal} 學分`}/></div>
  </section>;
}
