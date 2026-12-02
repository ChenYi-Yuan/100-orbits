import { useEffect, useId, useState, type FormEvent, type RefObject } from 'react';
import { ArrowRight } from 'lucide-react';
import { validGoal, type Course, type Status } from './curriculum';
import { categoryLabels, semesterLabels } from './batch-import';
import { assessPlan, type courseGraph, type summarize } from './navigation';

export const statusLabels: Record<Status,string> = {
  available:'可修習', completed:'已修畢', planned:'預選', locked:'待完成先修',
};

export function DependencyLines({ viewport, graph, linked }: {
  viewport:RefObject<HTMLDivElement|null>; graph:ReturnType<typeof courseGraph>; linked:ReadonlySet<string>;
}) {
  const markerId = useId();
  const [paths,setPaths] = useState<string[]>([]);
  useEffect(() => {
    const wrapper=viewport.current;
    const tree=wrapper?.querySelector('.tree');
    if (!wrapper || !tree) return;
    let frame=0;
    function redraw() {
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const rect=wrapper!.getBoundingClientRect();
        const nodes=new Map([...tree!.querySelectorAll<HTMLElement>('[data-course-id]')].map(node=>[
          node.dataset.courseId, node.querySelector('.course')?.getBoundingClientRect(),
        ]));
        setPaths([...linked].flatMap(to=>graph.before(to).flatMap(from=>{
          if(!linked.has(from)) return [];
          const a=nodes.get(from), b=nodes.get(to);
          if(!a||!b) return [];
          const ys=a.top+a.height/2-rect.top, ye=b.top+b.height/2-rect.top;
          if(Math.abs(a.left-b.left)<2) {
            const x=a.right-rect.left, gap=Math.max(12,Math.min(26,Math.abs(ye-ys)/3));
            return [`M${x} ${ys} C${x+gap} ${ys}, ${x+gap} ${ye}, ${b.right-rect.left} ${ye}`];
          }
          const forward=a.left<b.left;
          const xs=(forward?a.right:a.left)-rect.left, xe=(forward?b.left:b.right)-rect.left;
          const midpoint=(xs+xe)/2;
          return [`M${xs} ${ys} C${midpoint} ${ys}, ${midpoint} ${ye}, ${xe} ${ye}`];
        })));
      });
    }
    const observer=new ResizeObserver(redraw);
    observer.observe(wrapper);
    tree.querySelectorAll('.year').forEach(column=>observer.observe(column));
    tree.addEventListener('scroll',redraw,{passive:true});
    redraw();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();tree.removeEventListener('scroll',redraw);};
  },[viewport,graph,linked]);
  return <svg className="orbit-dependencies" aria-hidden="true">
    <defs><marker id={markerId} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#9ff9ee"/></marker></defs>
    {paths.map((path,i)=><path key={i} d={path} markerEnd={`url(#${markerId})`} />)}
  </svg>;
}
const amount = (n: number) => new Intl.NumberFormat('zh-TW',{maximumFractionDigits:2}).format(n);

export function CreditNavigator({goal, summary, onGoal, onTerm}:{
  goal:number; summary:ReturnType<typeof summarize>; onGoal:(n:number)=>void; onTerm:(n:number)=>void;
}) {
  const [error,setError] = useState('');
  function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get('goal'));
    if (!validGoal(value)) { setError('請輸入大於 0 且不超過 1000 的學分數。'); return; }
    setError('');
    onGoal(value);
  }
  return <section className="orbit-nav" aria-label="學分規劃儀表板">
    <dl className="orbit-metrics">
      <div><dt>已修畢</dt><dd>{amount(summary.done)}</dd></div>
      <div><dt>預選規劃</dt><dd>{amount(summary.planned)}</dd></div>
      <div><dt>預計累積</dt><dd>{amount(summary.projected)}</dd></div>
    </dl>
    <div className="orbit-projection">
      <span>預計達成率 {amount(summary.projectedRate)}%</span>
      <progress max={100} value={Math.min(100,summary.projectedRate)} aria-label="預計達成率" />
    </div>
    <details className="orbit-terms">
    <summary>規劃目標與學分缺口</summary>
    <dl className="orbit-metrics orbit-secondary-metrics">
      <div><dt>目前缺口</dt><dd>{amount(summary.remaining)}</dd></div>
      <div><dt>規劃後缺口</dt><dd>{amount(summary.projectedRemaining)}</dd></div>
      <div><dt>課綱包含</dt><dd>{amount(summary.total)}</dd></div>
    </dl>
    <form onSubmit={update} noValidate>
      <label className="orbit-goal">專業修課規劃目標
        <input name="goal" type="number" inputMode="decimal" min="0" max="1000" step="any" key={goal} defaultValue={goal} />
      </label>
      <button type="submit">儲存目標</button>
      {error&&<p role="alert">{error}</p>}
    </form>
    </details>
    <details className="orbit-terms">
      <summary>八學期修課分析</summary>
      <p>課綱包含的選修不等於必修負荷。預計修課學分僅計預選。</p>
      <ul>{summary.terms.map((term,i)=><li key={i}>
        <button onClick={()=>onTerm(i+1)}>定位{semesterLabels[i]}</button>
        <small>已修 {amount(term.done)} · 預選 {amount(term.planned)} · 其他未修 {amount(term.other)} · 含 {amount(term.total)}</small>
        {!!term.total&&<div className="orbit-term-bar" aria-hidden="true">
          <i style={{width:(term.done/term.total*100)+'%'}}/><i style={{width:(term.planned/term.total*100)+'%'}}/>
        </div>}
      </li>)}</ul>
    </details>
  </section>;
}

export function CourseInspector({course,graph,exploring,onExplore,onClose,onInspect,preview,onPreview,onCanvas,onEdit}:{
  course:Course; graph:ReturnType<typeof courseGraph>; exploring:boolean; onExplore:()=>void;
  onClose:()=>void; onInspect:(id:string)=>void; preview:ReadonlySet<string>; onPreview:(id:string)=>void;
  onCanvas?:()=>void; onEdit?:()=>void;
}) {
  const before=graph.before(course.id), after=graph.after(course.id);
  const upstream=graph.upstream(course.id), downstream=graph.downstream(course.id);
  const indirect=[...downstream].filter(id=>!after.includes(id));
  const result=assessPlan(graph,course.id,preview);
  const labels={ready:'目前可修習',projected:'規劃中可望滿足先修',missing:'規劃仍缺少先修',order:'學期順序待確認'};
  const titles=(ids:string[])=>ids.map(id=>graph.byId.get(id)?.title??id).join('、')||'無';
  const list=(ids:string[])=>ids.length?<ul>{ids.map(id=><li key={id}>
    <button onClick={()=>onInspect(id)}>{graph.byId.get(id)?.title}</button>
  </li>)}</ul>:null;
  const linked = new Set([...upstream,course.id,...downstream]);
  const indirectBefore = [...upstream].filter(id=>!before.includes(id));
  const incomplete=before.filter(id=>graph.byId.get(id)?.status!=='completed');
  return <section className="orbit-nav course-inspector" aria-label="課程詳情">
    <div className="inspector-heading"><span>課程詳情</span><button onClick={onClose}>關閉詳情</button><h2 tabIndex={-1}>{course.title}</h2></div>
    <p className="inspector-meta">{semesterLabels[course.semester-1]} · {amount(course.credits)} 學分 · {categoryLabels[course.category]} · {statusLabels[course.status]}</p>
    <div className="inspector-actions">
      <button aria-pressed={exploring} onClick={onExplore}>{exploring?'退出探索':'探索關聯'}</button>
      {onCanvas&&<button onClick={onCanvas}>回畫布看關聯</button>}
      {onEdit&&<button aria-label={`編輯 ${course.title}`} onClick={onEdit}>編輯課程</button>}
    </div>
    <section className="inspector-plan">
    <h3>修課與未來路徑</h3>
    <p><strong>{labels[result.kind]}</strong></p>
    <p>{incomplete.length?`尚未完成的必要先修：${titles(incomplete)}`:'目前沒有未完成的直接先修。'}</p>
    {!!result.planned.length&&<p>依賴預選路徑：{titles(result.planned)}</p>}
    {!!result.missing.length&&<p>尚未納入規劃：{titles(result.missing)}</p>}
    {!!result.order.length&&<p>同學期或逆序待確認：{titles(result.order)}</p>}
    {course.status!=='completed'&&course.status!=='planned'&&<button aria-pressed={preview.has(course.id)} onClick={()=>onPreview(course.id)}>
      {preview.has(course.id)?'移出未來路徑':'加入未來路徑'}
    </button>}
    <small>預覽暫存於本次操作，不計入學分、不解鎖課程。實際選課資格以校方規定為準。</small>
    </section>
    <details className="inspector-relations">
      <summary>完整直接與間接關聯（{upstream.size+downstream.size}）</summary>
      {linked.size===1?<p>這門課沒有已設定的先修或後續關係。</p>:<>
        {before.length>0&&<><h3>直接先修</h3>{list(before)}</>}
        {indirectBefore.length>0&&<><h3>間接上游</h3>{list(indirectBefore)}</>}
        {after.length>0&&<><h3>直接後續</h3>{list(after)}</>}
        {indirect.length>0&&<><h3>間接下游</h3>{list(indirect)}</>}
        {exploring&&<ul className="inspector-links">{[...linked].flatMap(to=>
          graph.before(to).filter(from=>linked.has(from)).map(from=><li key={JSON.stringify([from,to])}>
            {titles([from])} <ArrowRight size={14} aria-label="先修指向"/> {titles([to])}
          </li>))}</ul>}
      </>}
    </details>
  </section>;
}
