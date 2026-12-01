import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { normalize, readCurriculum, shareHash, readShare } from '../src/curriculum.ts';

const row = (id, prerequisites = [], status = 'completed') => ({
  id, title: id, prerequisites, status, category: 'required', semester: 1, year: 1, credits: 3,
});

test('撤銷先修會跨層回鎖，重新解鎖不恢復舊學分', () => {
  const courses = normalize([row('丙', ['乙']), row('乙', ['甲']), row('甲', [], 'planned')]);
  assert.deepEqual(courses.map(c => c.status), ['locked', 'locked', 'planned']);
  courses[2].status = 'completed';
  assert.deepEqual(normalize(courses).map(c => c.status), ['locked', 'available', 'completed']);
});

test('拒絕錯誤學分、重複 ID、不存在的先修與循環', () => {
  for (const courses of [[{...row('a'), credits: -1}], [row('a'), row('a')],
    [row('a', ['b'])], [row('a', ['a'])], [row('a', ['b']), row('b', ['a'])]]) {
    assert.throws(() => readCurriculum(courses));
  }
});

test('中文分享、JSON 物件、舊格式與空白星圖', () => {
  const data = { title: '自訂課綱 ✨', courses: [row('微積分')] };
  assert.deepEqual(readShare(shareHash(data)), data);
  assert.deepEqual(readCurriculum(JSON.parse(JSON.stringify(data))), data);
  assert.deepEqual(readCurriculum([]).courses, []);
  assert.equal(readCurriculum([{...row('a'), category: 'core', semester: undefined, year: 2}]).courses[0].semester, 3);
});

test('四套範本通過資料驗證，保留原始逐學期學分', () => {
  const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const templateCode = source.slice(source.indexOf('const slug='), source.indexOf('function sound('));
  const fixtures = Object.entries(runInNewContext(
    ts.transpile(templateCode + '\n({ cs, design, scm, mech });', { target: ts.ScriptTarget.ES2020 }),
  ));
  assert.equal(fixtures.length, 4);
  for (const [name, courses] of fixtures) {
    assert.equal(readCurriculum(courses).courses.length, courses.length);
    const sums = Array.from({length:8}, (_,i) => courses.filter(c=>c.semester===i+1).reduce((a,c)=>a+c.credits,0));
    console.log(name, courses.length, sums.join(' / '), sums.reduce((a,c)=>a+c,0));
    assert.equal(sums.reduce((a,c)=>a+c,0), name === 'mech' ? 102 : 100);
  }
});
