import type { Course } from './curriculum';

export function summarize(courses: Course[], goal: number) {
  const terms = Array.from({length:8}, () => ({done:0, planned:0, other:0, total:0}));
  for (const course of courses) {
    const term = terms[course.semester-1];
    term.total += course.credits;
    const key = course.status === 'completed' ? 'done' : course.status === 'planned' ? 'planned' : 'other';
    term[key] += course.credits;
  }
  const sum = (key: keyof typeof terms[number]) => terms.reduce((total, term) => total + term[key], 0);
  const done = sum('done'), planned = sum('planned'), projected = done + planned;
  return {terms, done, planned, projected, total:sum('total'),
    remaining:Math.max(0,goal-done), projectedRemaining:Math.max(0,goal-projected),
    actualRate:done/goal*100, projectedRate:projected/goal*100};
}

export function courseGraph(courses: Course[]) {
  const byId = new Map(courses.map(course => [course.id, course]));
  const before = (id: string) => [...new Set(byId.get(id)?.prerequisites ?? [])].filter(p=>byId.has(p));
  const successors = new Map<string, Set<string>>();
  for (const course of courses) for (const prerequisite of before(course.id)) {
    if (!successors.has(prerequisite)) successors.set(prerequisite,new Set());
    successors.get(prerequisite)?.add(course.id);
  }
  const after = (id: string) => [...(successors.get(id) ?? [])];
  const collect = (id:string, adjacent:(id:string)=>string[]) => {
    const seen = new Set([id]);
    const pending = adjacent(id);
    while (pending.length) {
      const current = pending.pop()!;
      if (seen.has(current)) continue;
      seen.add(current);
      pending.push(...adjacent(current));
    }
    seen.delete(id);
    return seen;
  };
  return {byId,before,after,upstream:(id:string)=>collect(id,before),downstream:(id:string)=>collect(id,after)};
}

export function assessPlan(graph: ReturnType<typeof courseGraph>, id: string, preview: ReadonlySet<string>) {
  const missing = new Set<string>();
  const order = new Set<string>();
  const planned = new Set<string>();
  const visited = new Set<string>();
  function inspect(target: string) {
    if (visited.has(target)) return;
    visited.add(target);
    const course = graph.byId.get(target);
    if (!course) return;
    for (const p of graph.before(target)) {
      const prerequisite = graph.byId.get(p)!;
      if (prerequisite.status === 'completed') continue;
      const included = prerequisite.status === 'planned' || preview.has(p);
      if (!included) missing.add(p);
      if (prerequisite.semester >= course.semester) order.add(p);
      if (included) { planned.add(p); inspect(p); }
    }
  }
  inspect(id);
  const kind: 'missing' | 'order' | 'projected' | 'ready' = missing.size ? 'missing' : order.size ? 'order' : planned.size ? 'projected' : 'ready';
  return {kind,missing:[...missing],order:[...order],planned:[...planned]};
}

export function removeCourse(courses: Course[], id: string) {
  return courses.filter(course=>course.id!==id).map(course=>({
    ...course, prerequisites:course.prerequisites.filter(p=>p!==id),
  }));
}

export function newlyLocked(before: Course[], after: Course[], excludedId: string) {
  const previous = new Map(before.map(course=>[course.id,course.status]));
  return after.filter(course=>course.id!==excludedId && course.status==='locked' && previous.get(course.id)!=='locked');
}
