import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atlasGraph, atlasLabels, intersects, sky, wrapText } from '../src/atlas-layout.ts';

const course = (id, semester, status = 'completed', prerequisites = []) => ({
  id, title: `專業課程 ${id}`, semester, year: Math.ceil(semester / 2), status, prerequisites, category: 'required', credits: 3,
});
const measure = text => Array.from(text).reduce((width, char) => width + (/[\x00-\x7F]/.test(char) ? 8 : 16), 0);

test('星圖星點、軌道與連線只由已修、預選和實際先修關係產生', () => {
  const rows = [course('planned', 8, 'planned', ['done']), course('done', 1), course('hidden', 1, 'available', ['done'])];
  const actual = atlasGraph(rows);
  assert.deepEqual(actual.stars.map(star => [star.course.id, star.ring]), [['done',0], ['planned',3]]);
  assert.deepEqual(actual.edges.map(edge => [edge.from.course.id, edge.to.course.id]), [['done','planned']]);
  assert.deepEqual(actual, atlasGraph([...rows].reverse()));
  assert.equal(atlasGraph([]).stars.length, 0);
  assert.ok(actual.rings.at(-1).rx < atlasGraph(Array.from({ length: 20 }, (_, i) => course(String(i), i % 8 + 1))).rings.at(-1).rx);
});

test('各密度的標籤避開星點、其他文字與海報安全邊界，密集資訊存於索引', () => {
  const rows = Array.from({ length: 68 }, (_, i) => course(String(i + 1), i % 8 + 1));
  rows[0].title = '超長中文與英文跨領域專題'.repeat(5) + ' ComputationalInterdisciplinaryDesignSystems'.repeat(5);
  const atlas = atlasGraph(rows);
  assert.equal(atlas.stars.length, 68);
  const crowded = atlasGraph(rows.map(row => ({ ...row, semester:1, year:1 })));
  assert.ok(crowded.stars.every((star, i) => crowded.stars.slice(i + 1).every(other =>
    Math.hypot(star.x - other.x, star.y - other.y) >= 18)));
  for (const mode of ['minimal','standard','full']) {
    const { labels, index } = atlasLabels(atlas, mode, measure);
    for (const [i, { box }] of labels.entries()) {
      assert.ok(box.x >= sky.x && box.y >= sky.y && box.x + box.w <= sky.x + sky.w && box.y + box.h <= sky.y + sky.h);
      assert.ok(labels.slice(i + 1).every(other => !intersects(box, other.box, 3)));
      assert.ok(atlas.stars.every(({ x, y }) => !intersects(box, { x:x-8,y:y-8,w:16,h:16 }, 3)));
    }
    if (mode === 'minimal') assert.ok(labels.length <= 6 && !index.length);
    else {
      assert.equal(new Set([...labels.filter(label => !label.indexed).map(label => label.star.number), ...index.map(star => star.number)]).size, rows.length);
      assert.ok(index.some(star => star.course.id === rows[0].id));
      assert.ok(index.every(star => labels.some(label => label.star.number === star.number)));
    }
  }
});

test('中英長字換行保留內容並遵守測量寬度', () => {
  const input = '跨領域工程實務Supercalifragilisticexpialidocious';
  const lines = wrapText(input, 92, measure);
  assert.equal(lines.join(''), input);
  assert.ok(lines.every(line => measure(line) <= 92));
});
