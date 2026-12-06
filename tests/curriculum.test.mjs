import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { classification, matchesClassification, normalize, readCurriculum, shareHash, readShare, summarizeTracks, tracks } from '../src/curriculum.ts';
import { suggestDemoTracks } from '../src/demo-tracks.ts';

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
  const templateCode = source.slice(source.indexOf('const slug='), source.indexOf('const templateCourses'));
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
    const suggested=suggestDemoTracks(name,validated.courses);
    const {byTrack,byRequirement}=summarizeTracks(suggested);
    assert.equal(tracks.reduce((sum,track)=>sum+byTrack[track].total,0),100);
    assert.ok(tracks.slice(0,3).every(track=>byTrack[track].total>0));
    assert.deepEqual(suggested.map(({learningTrack,requirement,...original})=>original),validated.courses);
    console.log(name, tracks.map(track=>byTrack[track].total).join('/'), Object.values(byRequirement).join('/'));
  }
});

test('舊分類保留來源欄位，跨域性質無從確認時列為未指定',()=>{
  const data=['required','elective','cross','general','domain_a'].map(category=>({...row(category),category}));
  const {courses}=readCurriculum(data);
  assert.deepEqual(courses.map(classification),['required','elective','unspecified','unspecified','elective'].map(requirement=>({learningTrack:'unclassified',requirement})));
  assert.ok(courses.every(course=>!('learningTrack' in course)));
  assert.equal(courses[2].category,'cross');
  assert.deepEqual(courses[2].prerequisites,[]);
  assert.equal(courses[2].status,'completed');
});

test('新舊 JSON 相容，分類各自獨立，組合篩選使用交集',()=>{
  const courses=[{...row('跨域必修'),learningTrack:'exploration',requirement:'required'},
    {...row('基礎選修'),learningTrack:'foundation',requirement:'elective'},row('舊課')];
  const data={schemaVersion:1,title:'新舊課綱',goal:112,courses};
  assert.deepEqual(readShare(shareHash(data)).courses,courses);
  const roundTrip=readCurriculum(JSON.parse(JSON.stringify(data))).courses;
  assert.deepEqual(roundTrip.filter(c=>matchesClassification(c,'exploration','required')).map(c=>c.id),['跨域必修']);
  assert.deepEqual(roundTrip.filter(c=>matchesClassification(c,'foundation','required')),[]);
  assert.throws(()=>readCurriculum([{...row('無效'),learningTrack:'unknown'}]),/學習軌道/);
});

test('軌道分母取自課綱，待分類與預選均計入相應統計',()=>{
  const data=[row('舊必修'),{...row('選修',[],'planned'),credits:2,learningTrack:'exploration',requirement:'elective'},
    {...row('舊跨域',[],'available'),category:'cross',credits:1}];
  const {byTrack,byRequirement}=summarizeTracks(data);
  assert.deepEqual(byTrack.unclassified,{done:3,planned:0,total:4,count:2});
  assert.deepEqual(byTrack.exploration,{done:0,planned:2,total:2,count:1});
  assert.deepEqual(byRequirement,{required:3,elective:2,unspecified:1});
});
