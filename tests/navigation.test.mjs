import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, DEFAULT_GOAL, readCurriculum, validGoal, shareHash, readShare } from '../src/curriculum.ts';
import { assessPlan, courseGraph, newlyLocked, removeCourse, summarize } from '../src/navigation.ts';

const course = (id, semester=1, prerequisites=[], status='available', credits=3) =>
  ({id,title:id,semester,year:Math.ceil(semester/2),prerequisites,status,credits,category:'required'});
const diamond = [course('A'),course('B',2,['A']),course('C',2,['A']),course('D',3,['B','C'])];

test('學分互斥、八學期加總、缺口與超過目標', () => {
  const courses = [course('A',1,[],'completed',4),course('B',8,[],'planned',3),course('C',8,[],'locked',2)];
  const first = summarize(courses,10), second = summarize(courses,2);
  assert.deepEqual([first.done,first.planned,first.projected,first.total,first.remaining,first.projectedRemaining],[4,3,7,9,6,3]);
  assert.equal(first.terms.length,8);
  assert.deepEqual(first.terms[7],{done:0,planned:3,other:2,total:5});
  assert.deepEqual([second.actualRate,second.projectedRate,second.remaining,second.projectedRemaining],[200,350,0,0]);
});

test('圖形關係有方向且多路徑去重', () => {
  const graph = courseGraph(diamond);
  assert.deepEqual(graph.before('D'),['B','C']);
  assert.deepEqual(graph.after('A'),['B','C']);
  assert.deepEqual([...graph.downstream('A')].sort(),['B','C','D']);
  assert.deepEqual([...graph.upstream('D')].sort(),['A','B','C']);
  assert.deepEqual([...graph.upstream('A'),...graph.downstream('D')],[]);
});

test('路徑預覽辨識已修、較早規劃、缺課及學期順序，資料不變', () => {
  const rows = [course('A',1,[],'completed'),course('B',2,['A'],'planned'),course('C',3,['B']),course('D',2,['B']),course('E',1,['B']),course('F',4,['C'])];
  const initial=structuredClone(rows), graph=courseGraph(rows);
  assert.equal(assessPlan(graph,'B',new Set()).kind,'ready');
  assert.equal(assessPlan(graph,'C',new Set()).kind,'projected');
  assert.equal(assessPlan(graph,'F',new Set()).kind,'missing');
  assert.equal(assessPlan(graph,'F',new Set(['C'])).kind,'projected');
  assert.equal(assessPlan(graph,'D',new Set()).kind,'order');
  assert.equal(assessPlan(graph,'E',new Set()).kind,'order');
  assert.deepEqual(rows,initial);
});

test('回鎖影響去重、試算不改寫快照、刪除後引用完整', () => {
  const before=diamond.map(c=>({...c,status:'completed'}));
  const next=normalize(before.map(c=>c.id==='A'?{...c,status:'planned'}:c));
  assert.deepEqual(newlyLocked(before,next,'A').map(c=>c.id),['B','C','D']);
  assert.equal(summarize(before,100).done,12);
  assert.equal(summarize(next,100).done,0);
  assert.equal(readCurriculum(removeCourse(before,'B')).courses.length,3);
  assert.equal(summarize(structuredClone(before),100).done,12);
});

test('目標與 schema 相容，拒絕不支援格式與不合理目標', () => {
  assert.equal(readCurriculum(diamond).goal ?? DEFAULT_GOAL,100);
  const data={goal:83.5,schemaVersion:1,title:'測試星圖',courses:diamond};
  assert.equal(readShare(shareHash(data)).goal,83.5);
  for (const goal of [0,-1,Infinity,1001,'100',null]) {
    assert.equal(validGoal(goal),false);
    assert.throws(()=>readCurriculum({...data,goal}),/目標/);
  }
  assert.throws(()=>readCurriculum({...data,schemaVersion:2}),/格式版本/);
});
