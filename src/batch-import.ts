import { requirementLabels, requirements, trackLabels, tracks, type Category, type Course, type LearningTrack, type Requirement } from './curriculum.ts';

export const example = `大一上
程式設計（一）,3,必修,核心基礎
微積分（一）,3,必修,核心基礎

大一下
程式設計（二）,3,必修,專業深化
資料結構,3,選修,專業深化`;

export const semesterLabels = ['大一上','大一下','大二上','大二下','大三上','大三下','大四上','大四下'];
export const categoryLabels: Record<Category, string> = {required:'必修',elective:'專業選修',cross:'跨域與實務'};
const categories = new Map([
  ['必修','required'],['必修課','required'],['專業選修','elective'],['選修','elective'],
  ['跨域與實務','cross'],['跨域選修','cross'],['跨域','cross'],
] as const);

export function parseBatch(input: string) {
  const rows: {line: number; raw: string; course?: Omit<Course,'id'>; error?: string}[] = [];
  let semester = 1;
  for (const [index, raw] of input.split(/\r?\n/).entries()) {
    const value = raw.trim();
    if (!value) continue;
    const line = index + 1;
    const reject = (error: string) => rows.push({line,raw,error});
    const heading = /^(大[一二三四1234]([上下])?|[1-4]-[12])\s*[:：]?$/.exec(value);
    if (heading) {
      const label = heading[1];
      semester = label.startsWith('大')
        ? ('一二三四1234'.indexOf(label[1]) % 4) * 2 + (label.endsWith('下') ? 2 : 1)
        : (Number(label[0]) - 1) * 2 + Number(label[2]);
      continue;
    }
    const termPrefix = /^(大[一二三四1234]([上下])?)\s+/.exec(value);
    const term = termPrefix ? ('一二三四1234'.indexOf(termPrefix[1][1]) % 4) * 2 + (termPrefix[2] === '下' ? 2 : 1) : semester;
    const fields = value.slice(termPrefix?.[0].length ?? 0).split(/[,，]/).map(field => field.trim());
    const legacy = fields.length === 1 ? /^(.+?)\s+(\d+(?:\.\d+)?)\s*學分\s*(.+)$/.exec(fields[0]) : null;
    const [title, credit, label, track] = legacy ? legacy.slice(1) : fields;
    if (fields.length !== 3 && fields.length !== 4 && !legacy) {
      reject(/^(大|\d+-)/.test(value) ? '學期或格式無法辨識，請使用「大一上」至「大四下」。' : '請輸入「課名,學分,分類」或四欄新版格式。');
      continue;
    }
    if (!title) { reject('課名不能空白。'); continue; }
    const credits = Number(credit);
    if (!/^\d+(?:\.\d+)?$/.test(credit) || !Number.isFinite(credits)) { reject('學分必須為非負數字。'); continue; }
    const requirement = requirements.find(key => label === requirementLabels[key] || label === key);
    const learningTrack = tracks.find(key => track === trackLabels[key] || track === key);
    const category = fields.length === 4
      ? requirement === 'required' ? 'required' : requirement === 'elective' && learningTrack !== 'exploration' ? 'elective' : 'cross'
      : [...categories].find(([name]) => name === label)?.[1];
    if (fields.length === 4 && (!learningTrack || !requirement)) { reject('新版分類請填寫有效的修課性質與學習軌道。'); continue; }
    if (!category) { reject('舊版分類請使用必修、專業選修或跨域與實務。'); continue; }
    rows.push({line,raw,course:{title,credits,category,semester:term,year:Math.ceil(term / 2),prerequisites:[],status:'available',
      ...(learningTrack && requirement ? {learningTrack,requirement} : {})}});
  }
  const valid = rows.flatMap(row => row.course ? [row.course] : []);
  return {rows, valid, credits:valid.reduce((total,course)=>total+course.credits,0), errors:rows.length-valid.length};
}

export type ClassificationEdits = Record<number, {learningTrack?: LearningTrack; requirement?: Requirement}>;

export function createBatch(input: string, edits: ClassificationEdits = {}): Course[] {
  const {rows, valid, errors} = parseBatch(input);
  if (errors || !valid.length) return [];
  const batchId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return rows.flatMap(({course,line})=>course ? [{...course,...edits[line],id:`batch-${batchId}-${line}`}] : []);
}
