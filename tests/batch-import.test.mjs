import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBatch, example, parseBatch } from '../src/batch-import.ts';
import { readCurriculum } from '../src/curriculum.ts';

test('產生跨學期預覽，支援中英文逗號與數字學期',()=>{
  const preview = parseBatch(example + '\n4-2：\n藝術與科技， 2 ，跨域與實務');
  assert.equal(preview.errors,0);
  assert.equal(preview.credits,14);
  assert.deepEqual(preview.valid.map(c=>c.semester),[1,1,2,2,8]);
  assert.equal(preview.valid.at(-1).category,'cross');
  assert.ok(preview.valid.every(c=>!('id' in c)));
});

test('指出無效學分、空課名與不明學期，阻止部分匯入',()=>{
  const input='大五上\n,2,必修\n演算法,-1,專業選修\n經典閱讀,3,通識';
  const preview=parseBatch(input);
  assert.deepEqual(preview.rows.map(row=>row.line),[1,2,3,4]);
  assert.match(preview.rows[0].error,/學期/);
  assert.match(preview.rows[1].error,/課名/);
  assert.match(preview.rows[2].error,/學分/);
  assert.match(preview.rows[3].error,/分類/);
  assert.deepEqual(createBatch(input),[]);
});

test('同名課程各有唯一 ID，且不補造先修關係',()=>{
  const input='大二上\n專題,1.5,必修\n大二下\n專題,0,選修';
  const first=createBatch(input), second=createBatch(input);
  assert.equal(new Set([...first,...second].map(c=>c.id)).size,4);
  assert.equal(readCurriculum(first).courses.length,2);
  assert.ok(first.every(c=>c.prerequisites.length===0&&c.status==='available'));
});
