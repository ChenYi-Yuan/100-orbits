import type { Course } from './curriculum';

export type Density = 'minimal' | 'standard' | 'full';
export type Rect = { x: number; y: number; w: number; h: number };
export type Star = { course: Course; number: number; x: number; y: number; ring: number };
export type Label = { star: Star; box: Rect; lines: string[]; indexed: boolean };
export const sky: Rect = { x: 551, y: 125, w: 977, h: 675 };
export const skyCenter = { x: 1039, y: 470 };

export function intersects(a: Rect, b: Rect, gap = 0) {
  return a.x < b.x + b.w + gap && b.x < a.x + a.w + gap
    && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
}

export function wrapText(text: string, width: number, measure: (text: string) => number) {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    // Keep Latin words intact where possible and permit breaks between CJK characters.
    for (const token of paragraph.match(/[A-Za-z0-9][A-Za-z0-9'’.-]*|[^]/gu) ?? []) {
      if (measure(line + token) <= width) { line += token; continue; }
      if (line.trim()) lines.push(line.trimEnd());
      line = '';
      for (const char of token.trimStart()) {
        if (line && measure(line + char) > width) { lines.push(line); line = ''; }
        line += char;
      }
    }
    lines.push(line.trim());
  }
  return lines;
}

export function atlasGraph(courses: Course[]) {
  const active = courses.filter(c => c.status === 'completed' || c.status === 'planned')
    .sort((a, b) => a.semester - b.semester || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const scale = active.length <= 2 ? .72 : active.length <= 10 ? .88 : 1;
  const rings = [125, 217, 311, 410].map((radius, ring) => ({
    rx: radius * scale, ry: radius * scale * .73, ring,
  }));
  const stars: Star[] = [];
  const occupied = (x: number, y: number) => stars.some(s => Math.hypot(x - s.x, y - s.y) < 19);
  for (const { rx, ry, ring } of rings) {
    const group = active.filter(course => Math.floor((course.semester - 1) / 2) === ring);
    const lanes = Math.min(3, Math.max(1, Math.ceil(group.length / Math.floor(4.58 * rx / 25))));
    const step = 2 * Math.PI / group.length;
    group.forEach((course, i) => {
      const offset = group.length <= 2 ? -.48 + ring * .92 : -.72 + ring * Math.PI / group.length;
      const lane = (i % lanes - (lanes - 1) / 2) * 26;
      let x = 0;
      let y = 0;
      for (let attempt = 0; attempt < 19; attempt++) {
        const shift = Math.ceil(attempt / 2) * (attempt % 2 ? 1 : -1) * Math.min(.035, step / 24);
        const angle = offset + i * step + shift;
        x = skyCenter.x + Math.cos(angle) * (rx + lane);
        y = skyCenter.y + Math.sin(angle) * (ry + lane * .87);
        if (!occupied(x, y)) break;
      }
      stars.push({ course, number: stars.length + 1, x, y, ring });
    });
  }
  const byId = new Map(stars.map(star => [star.course.id, star]));
  const edges = stars.flatMap(to => to.course.prerequisites.flatMap(id => {
    const from = byId.get(id);
    return from ? [{ from, to }] : [];
  }));
  return { stars, rings, edges };
}

const starBox = ({ x, y }: Star): Rect => ({ x: x - 8, y: y - 8, w: 16, h: 16 });
export function atlasLabels(graph: ReturnType<typeof atlasGraph>, mode: Density, measure: (line: string) => number) {
  const { stars, edges } = graph;
  const degree = new Map<number, number>();
  for (const { from, to } of edges) {
    degree.set(from.number, (degree.get(from.number) ?? 0) + 1);
    degree.set(to.number, (degree.get(to.number) ?? 0) + 1);
  }
  const ranked = [...stars].sort((a, b) => (degree.get(b.number) ?? 0) - (degree.get(a.number) ?? 0)
    || Number(b.course.status === 'completed') - Number(a.course.status === 'completed') || a.number - b.number);
  // In the collection edition choose one course from each active year before filling the remaining slots.
  const representatives = [...new Set([...Array.from({ length: 4 }, (_, i) => ranked.find(s => s.ring === i)).filter((s): s is Star => !!s), ...ranked])];
  const targets = mode === 'minimal' ? representatives.slice(0, stars.length <= 2 ? 2 : 6) : ranked;
  const occupied = stars.map(starBox);
  const labels: Label[] = [];
  const index: Star[] = [];

  function place(star: Star, lines: string[], indexed: boolean) {
    const w = Math.max(...lines.map(measure)) + 6;
    const h = lines.length * 22;
    for (const d of [13, 24, 36, 51, 71, 94, 124, 157]) {
      const { x, y } = star;
      const boxes = [
        { x: x + d, y: y - h / 2 }, { x: x - w - d, y: y - h / 2 },
        { x: x - w / 2, y: y - h - d }, { x: x - w / 2, y: y + d },
        { x: x + d, y: y - h - d }, { x: x - w - d, y: y + d },
        { x: x - w - d, y: y - h - d }, { x: x + d, y: y + d },
      ];
      for (const position of boxes) {
        const box = { ...position, w, h };
        if (box.x < sky.x || box.y < sky.y || box.x + w > sky.x + sky.w || box.y + h > sky.y + sky.h
          || occupied.some(other => intersects(box, other, 3))) continue;
        occupied.push(box);
        labels.push({ star, box, lines, indexed });
        return true;
      }
    }
    return false;
  }

  for (const star of targets) {
    const lines = wrapText(star.course.title, 186, measure);
    if (mode === 'minimal') {
      if (lines.length <= 2) place(star, lines, false);
      else place(star, [lines[0], `${lines[1]}…`], false);
      continue;
    }
    if ((mode === 'full' && stars.length > 10) || lines.length > 2) {
      index.push(star);
      continue;
    }
    if (mode === 'full') lines.push(`${star.course.credits} CR · ${star.course.status === 'completed' ? '已修畢' : '預選'}`);
    if (!place(star, lines, false)) index.push(star);
  }
  if (mode === 'full') {
    // Include all relations in the companion index, even for courses labeled in the sky.
    for (const star of stars) if (!index.includes(star)) index.push(star);
  }
  for (const star of index) {
    if (!labels.some(label => label.star === star)) place(star, [String(star.number).padStart(2, '0')], true);
  }
  return { labels, index: index.sort((a, b) => a.number - b.number) };
}
