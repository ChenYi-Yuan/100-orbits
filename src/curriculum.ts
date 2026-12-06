export type Status = 'locked' | 'available' | 'planned' | 'completed';
export type Category = 'required' | 'elective' | 'cross';
export const trackLabels = { foundation:'核心基礎', specialization:'專業深化', exploration:'跨域探索', unclassified:'待分類' } as const;
export const trackColors = { foundation:'#b9a1ff', specialization:'#72d7bd', exploration:'#d9bf86', unclassified:'#a3aec0' } as const;
export const requirementLabels = { required:'必修', elective:'選修', unspecified:'未指定' } as const;
export type LearningTrack = keyof typeof trackLabels;
export type Requirement = keyof typeof requirementLabels;
export const tracks = Object.keys(trackLabels) as LearningTrack[];
export const requirements = Object.keys(requirementLabels) as Requirement[];
export type Course = {
  id: string; title: string; credits: number; category: Category;
  semester: number; year: number; prerequisites: string[]; status: Status;
  learningTrack?: LearningTrack; requirement?: Requirement;
};

export function classification(course: Pick<Course,'category'|'learningTrack'|'requirement'>) {
  return {
    learningTrack: course.learningTrack ?? 'unclassified',
    requirement: course.requirement ?? (course.category === 'cross' ? 'unspecified' : course.category),
  } as const;
}

export function matchesClassification(course: Course, track: LearningTrack | 'all', requirement: Requirement | 'all') {
  const current = classification(course);
  return (track === 'all' || track === current.learningTrack) && (requirement === 'all' || requirement === current.requirement);
}

export function summarizeTracks(courses: Course[]) {
  const byTrack = { foundation:{done:0,planned:0,total:0,count:0}, specialization:{done:0,planned:0,total:0,count:0},
    exploration:{done:0,planned:0,total:0,count:0}, unclassified:{done:0,planned:0,total:0,count:0} };
  const byRequirement = { required:0, elective:0, unspecified:0 };
  for (const course of courses) {
    const { learningTrack, requirement } = classification(course);
    const group = byTrack[learningTrack];
    group.count++;
    group.total += course.credits;
    if (course.status === 'completed') group.done += course.credits;
    if (course.status === 'planned') group.planned += course.credits;
    byRequirement[requirement] += course.credits;
  }
  return { byTrack, byRequirement };
}

export function normalize(courses: Course[]): Course[] {
  const byId = new Map(courses.map(course => [course.id, course]));
  const statuses = new Map<string, Status>();
  const visiting = new Set<string>();
  function status(id: string): Status {
    const cached = statuses.get(id);
    if (cached) return cached;
    const course = byId.get(id);
    if (!course || visiting.has(id)) return 'locked';
    visiting.add(id);
    const next = course.prerequisites.every(p => status(p) === 'completed')
      ? course.status === 'locked' ? 'available' : course.status
      : 'locked';
    visiting.delete(id);
    statuses.set(id, next);
    return next;
  }
  return courses.map(course => ({ ...course, status: status(course.id) }));
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const DEFAULT_GOAL = 100;
export const validGoal = (goal: unknown): goal is number =>
  typeof goal === 'number' && Number.isFinite(goal) && goal > 0 && goal <= 1000;

export function readCurriculum(value: unknown) {
  if (object(value) && 'schemaVersion' in value && value.schemaVersion !== 1) {
    throw new Error('此課綱的資料格式版本尚不支援。');
  }
  const goal = object(value) ? value.goal : undefined;
  if (goal !== undefined && !validGoal(goal)) throw new Error('規劃目標須為大於 0 且不超過 1000 的數字。');
  const rows = Array.isArray(value) ? value : object(value) ? value.courses : null;
  if (!Array.isArray(rows)) throw new Error('需要課程陣列或包含 courses 的物件。');
  const courses = rows.map((row: unknown, i): Course => {
    if (!object(row)) throw new Error(`第 ${i + 1} 筆課程格式錯誤。`);
    const { id, title, credits, prerequisites = [], status = 'available', learningTrack, requirement } = row;
    const semester = row.semester ?? (typeof row.year === 'number' ? row.year * 2 - 1 : 1);
    const category = ({ core: 'required', domain_a: 'elective', domain_b: 'cross', general: 'cross' } as Record<string, string>)[String(row.category)] ?? row.category;
    if (typeof id !== 'string' || !id.trim() || typeof title !== 'string' || !title.trim()
      || typeof credits !== 'number' || !Number.isFinite(credits) || credits < 0
      || typeof semester !== 'number' || !Number.isInteger(semester) || semester < 1 || semester > 8
      || (category !== 'required' && category !== 'elective' && category !== 'cross')
      || (status !== 'locked' && status !== 'available' && status !== 'completed' && status !== 'planned')
      || !Array.isArray(prerequisites) || !prerequisites.every((p: unknown) => typeof p === 'string')) {
      throw new Error(`第 ${i + 1} 筆的課名、ID、分類、學分、學期、狀態或先修欄位不正確。`);
    }
    if (learningTrack !== undefined && !tracks.includes(learningTrack as LearningTrack)) throw new Error(`第 ${i + 1} 筆的學習軌道不正確。`);
    if (requirement !== undefined && !requirements.includes(requirement as Requirement)) throw new Error(`第 ${i + 1} 筆的修課性質不正確。`);
    return { id, title, credits, semester, year: Math.ceil(semester / 2), category, status, prerequisites,
      ...(learningTrack === undefined ? {} : { learningTrack: learningTrack as LearningTrack }),
      ...(requirement === undefined ? {} : { requirement: requirement as Requirement }) };
  });
  const byId = new Map(courses.map(course => [course.id, course]));
  if (byId.size !== courses.length) throw new Error('課程 ID 重複。');
  const checked = new Set<string>();
  const visiting = new Set<string>();
  function visit(id: string) {
    if (checked.has(id)) return;
    if (visiting.has(id)) throw new Error('先修關係存在循環。');
    const course = byId.get(id);
    if (!course) throw new Error(`找不到先修課程 ${id}。`);
    visiting.add(id);
    course.prerequisites.forEach(visit);
    visiting.delete(id);
    checked.add(id);
  }
  courses.forEach(course => visit(course.id));
  return { courses: normalize(courses), title: object(value) && typeof value.title === 'string' ? value.title : undefined,
    ...(goal === undefined ? {} : { goal }) };
}

export function shareHash(data: {title: string; courses: Course[]; goal?: number; schemaVersion?: 1}) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return '#tree=' + encodeURIComponent(btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join('')));
}

export function readShare(hash: string) {
  const bytes = Uint8Array.from(atob(decodeURIComponent(hash.slice(6))), char => char.charCodeAt(0));
  return readCurriculum(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
}
