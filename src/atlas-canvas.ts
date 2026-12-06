import { atlasGraph, atlasLabels, sky, skyCenter, wrapText, type Density } from './atlas-layout';
import { classification, requirementLabels, trackLabels, type Course } from './curriculum';

export const ATLAS_WIDTH = 1600;
export const ATLAS_HEIGHT = 1000;
export const themes = [
  { name: 'Golden Atlas', ground: '#090F1B', depth: '#17243A', light: '#D9BF86', text: '#F1E5CE', muted: '#A1ABC1' },
  { name: '超新星金藍', ground: '#081323', depth: '#17324a', light: '#a5d8f5', text: '#ecf2ff', muted: '#a0b9d0' },
  { name: '賽博紫紅', ground: '#160e1e', depth: '#31213f', light: '#e0aed1', text: '#f5e6f3', muted: '#beaccb' },
  { name: '極光青綠', ground: '#091918', depth: '#18352e', light: '#9ed8ba', text: '#e9f5eb', muted: '#a2c2bc' },
];

export type AtlasSettings = { title: string; author: string; declaration: string; density: Density; theme: number; date: boolean };
export const defaults: AtlasSettings = { title: '', author: '', declaration: '', density: 'minimal', theme: 0, date: false };
type AtlasProps = { courses: Course[]; curriculum: string; goal: number; settings: AtlasSettings; generated: string };

const sans = '"Segoe UI", "Microsoft JhengHei", "PingFang TC", sans-serif';
const serif = 'Georgia, "Noto Serif TC", "PMingLiU", serif';
const semesters = ['大一上','大一下','大二上','大二下','大三上','大三下','大四上','大四下'];
const padded = (n: number) => String(n).padStart(2, '0');
const amount = (n: number) => new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 2 }).format(n);

export function createAtlas(ctx: CanvasRenderingContext2D, { courses, curriculum, goal, settings, generated }: AtlasProps) {
  const graph = atlasGraph(courses);
  const { stars, edges, rings } = graph;
  const theme = themes[settings.theme] ?? themes[0];
  const title = settings.title.trim() || '我的知識星圖';
  const done = stars.filter(s => s.course.status === 'completed').reduce((sum, s) => sum + s.course.credits, 0);
  const planned = stars.filter(s => s.course.status === 'planned').reduce((sum, s) => sum + s.course.credits, 0);
  const fraction = Math.min(1, done / goal);
  const planFraction = Math.min(1 - fraction, planned / goal);
  const labelFont = `500 16px ${sans}`;
  ctx.font = labelFont;
  const { labels, index } = atlasLabels(graph, settings.density, value => ctx.measureText(value).width);

  const indexPages: { number: number; lines: string[]; x: number; y: number; continued: boolean }[][] = [];
  const numbers = new Map(stars.map(s => [s.course.id, s.number]));
  if (index.length) {
    ctx.font = `400 18px ${sans}`;
    const measure = (value: string) => ctx.measureText(value).width;
    let page = 0, col = 0, y = 245;
    const nextColumn = () => { if (col === 1) page++; col = 1 - col; y = 245; };
    for (const { course, number } of index) {
      const prerequisites = course.prerequisites.flatMap(id => numbers.has(id) ? [padded(numbers.get(id)!)] : []);
      const {learningTrack,requirement}=classification(course);
      const details = `${semesters[course.semester - 1]} · ${amount(course.credits)} CR · ${course.status === 'completed' ? '已修畢' : '預選'} · ${trackLabels[learningTrack]} · ${requirementLabels[requirement]}`;
      const lines = wrapText(settings.density === 'full'
        ? `${course.title}\n${details}${prerequisites.length ? ` · 先修 ${prerequisites.join('、')}` : ''}` : course.title, 595, measure);
      if (y + Math.min(lines.length, 5) * 25 + 22 > 845) nextColumn();
      for (let start = 0; start < lines.length;) {
        const capacity = Math.floor((845 - y - 22) / 25);
        if (!capacity) { nextColumn(); continue; }
        const part = lines.slice(start, start + capacity);
        (indexPages[page] ??= []).push({ number, lines: part, x: col ? 820 : 86, y, continued: start > 0 });
        y += part.length * 25 + 22;
        start += part.length;
      }
    }
  }

  function text(value: string, x: number, y: number, size: number, color = theme.text, weight = 400, family = sans) {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  function block(value: string, x: number, y: number, width: number, size: number, maxLines: number, color = theme.text, weight = 400, family = sans) {
    ctx.font = `${weight} ${size}px ${family}`;
    const measure = (line: string) => ctx.measureText(line).width;
    const all = wrapText(value, width, measure);
    const lines = all.slice(0, maxLines);
    if (all.length > maxLines) {
      const last = Array.from(lines[maxLines - 1]);
      while (last.length && measure(last.join('') + '…') > width) last.pop();
      lines[maxLines - 1] = last.join('').trimEnd() + '…';
    }
    lines.forEach((line, i) => text(line, x, y + i * (size + 10), size, color, weight, family));
    return lines.length;
  }
  function line(ax: number, ay: number, bx: number, by: number, color: string, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  function star(x: number, y: number, filled: boolean, detailed = false) {
    ctx.beginPath(); ctx.arc(x, y, filled ? 4.2 : 4.7, 0, Math.PI * 2);
    if (filled) {
      ctx.fillStyle = theme.light;
      ctx.shadowColor = theme.light; ctx.shadowBlur = detailed ? 13 : 0;
      ctx.fill(); ctx.shadowBlur = 0;
      if (detailed) {
        line(x - 9, y, x + 9, y, theme.light + '75');
        line(x, y - 9, x, y + 9, theme.light + '75');
      }
    } else {
      ctx.fillStyle = theme.ground; ctx.fill();
      ctx.strokeStyle = theme.muted; ctx.lineWidth = 1.7; ctx.stroke();
    }
  }
  function footer() {
    line(86, 897, 1514, 897, theme.light + '50');
    text('你的大學，你的運行軌跡。', 86, 948, 23, theme.text, 400, serif);
    if (settings.date) text(`生成於 ${generated}`, 1120, 948, 17, theme.muted);
    text('100 ORBITS', 1377, 948, 20, theme.light, 500, serif);
  }
  function base() {
    ctx.globalAlpha = 1;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = theme.ground; ctx.fillRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);
  }

  function draw(page = 0, progress = 1) {
    base();
    if (page > 0) {
      text('100 ORBITS     /     GOLDEN ATLAS', 86, 94, 19, theme.light, 500, serif);
      text('課程索引', 86, 160, 44, theme.text, 500, serif);
      block(curriculum, 335, 158, 955, 21, 1, theme.muted);
      text(`${padded(page)} / ${padded(indexPages.length)}`, 1350, 160, 20, theme.muted);
      line(86, 190, 1514, 190, theme.light + '45');
      line(784, 220, 784, 850, theme.light + '30');
      for (const entry of indexPages[page - 1] ?? []) {
        text(padded(entry.number) + (entry.continued ? '…' : ''), entry.x, entry.y, 18, theme.light, 600);
        entry.lines.forEach((value, i) => text(value, entry.x + 55, entry.y + i * 25, 18, theme.text));
      }
      footer();
      return;
    }

    const nebula = ctx.createRadialGradient(skyCenter.x + 70, skyCenter.y - 25, 10, skyCenter.x, skyCenter.y, 530);
    nebula.addColorStop(0, theme.depth); nebula.addColorStop(1, theme.ground);
    ctx.fillStyle = nebula; ctx.fillRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = theme.muted + (i % 7 === 0 ? '55' : '28');
      ctx.fillRect(sky.x + 22 + (i * 173 % 925), 110 + (i * 271 % 705), i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
    const ringAlpha = stars.length <= 2 ? '36' : '47';
    for (const { rx, ry, ring } of rings) {
      ctx.strokeStyle = theme.muted + ringAlpha; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(skyCenter.x, skyCenter.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      const theta = 2.51;
      const x = skyCenter.x + Math.cos(theta) * rx, y = skyCenter.y + Math.sin(theta) * ry;
      if (!stars.some(s => Math.hypot(x - s.x, y - s.y) < 30) && !labels.some(({ box }) => x > box.x - 22 && x < box.x + box.w && y > box.y - 3 && y < box.y + box.h + 14)) {
        text(['I','II','III','IV'][ring], x, y, 13, theme.muted, 400, serif);
      }
    }

    const opacity = (start: number, span: number) => Math.min(1, Math.max(0, (progress - start) / span));
    ctx.globalAlpha = opacity(.46, .31);
    for (const { from, to } of edges) line(from.x, from.y, to.x, to.y, theme.light + '57', 1.3);
    ctx.globalAlpha = opacity(0, .24);
    const settled = 1 - (1 - opacity(.1, .47)) ** 3;
    for (const s of stars) star(skyCenter.x + (s.x - skyCenter.x) * settled, skyCenter.y + (s.y - skyCenter.y) * settled,
      s.course.status === 'completed', stars.length <= 20);
    ctx.globalAlpha = opacity(.71, .29);
    for (const { star: point, box, lines, indexed } of labels) {
      const endX = Math.min(Math.max(point.x, box.x), box.x + box.w);
      const endY = Math.min(Math.max(point.y, box.y + 5), box.y + box.h - 5);
      line(point.x + (endX - point.x) * .26, point.y + (endY - point.y) * .26, endX, endY, theme.light + '76');
      ctx.fillStyle = theme.ground + 'ef'; ctx.fillRect(box.x, box.y, box.w, box.h);
      lines.forEach((value, i) => text(value, box.x + 3, box.y + 16 + i * 22, 16, indexed ? theme.light : theme.text, 500));
    }

    if (!stars.length) {
      text('尚未點亮課程', skyCenter.x - 88, skyCenter.y - 7, 25, theme.light, 500, serif);
      text('完成或預選課程後，星點將出現在對應的年級軌道。', skyCenter.x - 201, skyCenter.y + 25, 17, theme.muted);
    }
    text('四年知識軌道', 1277, 102, 17, theme.muted, 500);
    if (indexPages.length) text(`課程索引見附頁，共 ${indexPages.length} 頁`, 1112, 825, 18, theme.light);

    line(86, 79, 154, 79, theme.light, 2);
    text('100 ORBITS', 86, 117, 24, theme.light, 500, serif);
    const titleLines = block(title, 82, 191, 448, 50, 2, theme.text, 600, serif);
    const subtitleY = 244 + (titleLines - 1) * 60;
    if (settings.title.trim()) text('我的知識星圖', 86, subtitleY, 18, theme.light);
    block(curriculum, 86, subtitleY + (settings.title.trim() ? 33 : 0), 432, 23, 2, theme.muted);

    text('已修畢 / 規劃目標', 86, 434, 18, theme.muted, 500);
    const score = `${amount(done)} / ${amount(goal)}`;
    ctx.font = `500 73px ${serif}`;
    const scoreSize = Math.min(73, Math.floor(431 / ctx.measureText(score).width * 73));
    text(score, 81, 512, scoreSize, theme.text, 500, serif);
    ctx.fillStyle = theme.muted + '34'; ctx.fillRect(86, 547, 417, 4);
    ctx.fillStyle = theme.light; ctx.fillRect(86, 547, fraction * 417, 4);
    for (let px = 0; px < planFraction * 417; px += 5) ctx.fillRect(86 + fraction * 417 + px, 547, 2, 4);
    text(`預選規劃  +${amount(planned)} CR`, 86, 589, 19, theme.light);

    if (settings.density !== 'minimal') {
      star(91, 631, true); text('已修畢', 105, 637, 16, theme.muted);
      star(192, 631, false); text('預選', 207, 637, 16, theme.muted);
    }
    if (settings.author.trim()) block(settings.author, 86, 695, 434, 21, 1, theme.light, 500);
    if (settings.declaration.trim()) block(settings.declaration, 86, 739, 434, 22, 4, theme.text, 400, serif);
    footer();
    ctx.globalAlpha = 1;
  }
  return { draw, pageCount: indexPages.length + 1 };
}
