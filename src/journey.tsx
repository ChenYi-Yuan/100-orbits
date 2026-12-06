import { useState, type KeyboardEvent } from 'react';
import { categoryLabels, semesterLabels, type parseBatch } from './batch-import';

const key = '100-orbits-journey-seen';
const steps = [
  ['選擇課綱','可探索示範、批次帶入自己的課表，或從空白開始。編輯模式用來設定課程。'],
  ['點亮一門已修課','切到模擬選課模式，點選可修習的課程即可標記已修。'],
  ['查看先修與學分','完成所有先修後，後續課程會解鎖。右側會顯示已修學分。'],
  ['分辨已修與預選','再點一次已修課會改為預選，預選不計入實得學分。'],
  ['開啟知識星圖','按下「生成專屬星圖海報」，可換色並下載 PNG。'],
];

export function journeySeen() {
  try { return localStorage.getItem(key) === 'yes'; } catch { return false; }
}

export function JourneyGuide({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  function close() {
    try { localStorage.setItem(key, 'yes'); } catch { /* The guide can still be dismissed. */ }
    onClose();
  }
  return <aside className="journey-guide" aria-label="新手操作引導">
    <div aria-live="polite"><strong>{step+1}／{steps.length} · {steps[step][0]}</strong><p>{steps[step][1]}</p></div>
    <div className="journey-actions">
      {step>0&&<button onClick={()=>setStep(step-1)}>上一步</button>}
      <button onClick={()=>step===steps.length-1?close():setStep(step+1)}>{step===steps.length-1?'完成引導':'下一步'}</button>
      <button onClick={close}>跳過</button>
    </div>
  </aside>;
}

export function trapFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const targets = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea, a[href], summary')]
    .filter(target=>target.getClientRects().length>0 && target.tabIndex>=0);
  const first = targets[0], last = targets[targets.length-1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
}

export function BatchPreview({ result }: { result: ReturnType<typeof parseBatch> }) {
  return <div className="preview">
    <p role="status">可匯入 {result.valid.length} 門・{result.credits} 學分{result.errors>0&&`・${result.errors} 列待修正`}</p>
    {result.rows.length ? <div className="batch-scroll" tabIndex={0} aria-label="課程預覽"><table>
      <thead><tr><th scope="col">列</th><th scope="col">課名</th><th scope="col">學期</th><th scope="col">學分</th><th scope="col">分類</th></tr></thead>
      <tbody>{result.rows.map(row=><tr key={row.line}><td>{row.line}</td>{row.course ? <>
        <td>{row.course.title}</td><td>{semesterLabels[row.course.semester-1]}</td><td>{row.course.credits}</td><td>{categoryLabels[row.course.category]}</td>
      </> : <td colSpan={4}><strong>{row.error}</strong><br/>{row.raw}</td>}</tr>)}</tbody>
    </table></div> : <small>貼上課程後，這裡會顯示學期、分類與需要修正的資料列。</small>}
  </div>;
}
