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

test('四套示範範本的 ID、分類與先修有效，八學期實際學分合計 100', () => {
  const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const templateCode = source.slice(source.indexOf('const slug='), source.indexOf('function sound('));
  const fixtures = Object.entries(runInNewContext(
    ts.transpile(templateCode + '\n({ cs, design, scm, mech });', { target: ts.ScriptTarget.ES2020 }),
  ));
  assert.equal(fixtures.length, 4);
  const expected = {
    cs: [14, 15, 14, 15, 16, 13, 9, 4],
    design: [13, 14, 15, 15, 15, 14, 8, 6],
    scm: [15, 15, 15, 15, 14, 14, 6, 6],
    mech: [14, 15, 16, 15, 13, 10, 11, 6],
  };
  const codes = { required: 'R', elective: 'E', cross: 'X' };
  for (const [name, courses] of fixtures) {
    // The import validator also checks unique IDs, missing prerequisites and cycles.
    const validated = readCurriculum(JSON.parse(JSON.stringify(courses)));
    assert.equal(validated.courses.length, courses.length);
    const sourceRows = templateCode.split('const ' + name + '=map(`')[1].split('`);')[0].split(/\r?\n/);
    for (const [index, course] of validated.courses.entries()) {
      assert.equal(codes[course.category], sourceRows[index].split('|')[3], course.title);
    }
    const sums = Array.from({length:8}, (_,i) => courses.filter(c=>c.semester===i+1).reduce((a,c)=>a+c.credits,0));
    console.log(name, courses.length, sums.join(' / '), sums.reduce((a,c)=>a+c,0));
    assert.deepEqual(sums, expected[name]);
    assert.equal(sums.reduce((a,c)=>a+c,0), 100);
  }
});
