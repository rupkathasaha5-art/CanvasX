import test from 'node:test';
import assert from 'node:assert/strict';
import { history, instantiate, place, snap, templates } from '../src/editor/model.js';
import { definitions, createBlock } from '../shared/blocks.js';
import { newProject } from '../server/validation.js';
import { grid, position, reorder } from '../src/editor/placement.js';

const project = blocks => newProject.safeParse({ name: 'Academic', document: { schemaVersion: 1, blocks } });

test('free placement snaps near edges, keeps independent heights and persists fractional offsets', () => {
  const a = createBlock('about');
  const b = createBlock('footer');
  a.layout.width = b.layout.width = 6;
  assert.deepEqual(grid([a,b]), { rows: [] });
  const pair = position([a], b, [96], 495, 100, 1000);
  assert.equal(pair[1].layout.offset, 6);
  assert.equal(pair[1].layout.top, 96);
  assert.deepEqual(grid(pair), { rows: ['2 / 4','3 / 4'], tracks: '96px 0px auto' });
  const moved = position(pair, pair[1], [96,96], 210, 350, 1000);
  assert.equal(moved[1].layout.offset, 2.52);
  assert.deepEqual(grid(moved), { rows: ['2 / 3','3 / 4'], tracks: '96px minmax(254px,auto) auto' });
  assert.deepEqual(project(moved).data.document.blocks, moved);
  const swapped = reorder(moved, moved[1], 0);
  assert.equal(swapped[0].id, b.id);
  assert.equal(swapped[0].layout.top, 96);
  assert.equal(a.layout.top, undefined);
});

test('free placement clamps to the canvas and rejects malformed saved coordinates', () => {
  const item = createBlock('about');
  item.layout.width = 5;
  const [placed] = position([], item, [], 1300, -10, 900);
  assert.equal(placed.layout.offset, 7);
  assert.equal(placed.layout.top, 0);
  for (const top of [-1, 1.5, '8', 10000001]) {
    placed.layout.top = top;
    assert.equal(project([placed]).success, false);
  }
});

test('formatted fields allow structured text with safe links only', () => {
  const about = createBlock('about');
  const run = { text: 'Lab website', italic: true, link: 'https://example.org' };
  about.content.biography = { tag: 'p', size: 16, runs: [run] };
  assert.deepEqual(project([about]).data.document.blocks, [about]);
  run.link = 'javascript:alert(1)';
  assert.equal(project([about]).success, false);
  delete run.link;
  about.content.biography.tag = 'script';
  assert.equal(project([about]).success, false);
});

test('templates produce independent, serializable blocks accepted by the project API', () => {
  for (const template of templates) {
    const blocks = instantiate(template);
    assert.deepEqual(project(blocks).data.document.blocks, blocks);
    const fresh = instantiate(template);
    blocks[0].content.buttons[0].label = 'Changed';
    assert.notEqual(fresh[0].content.buttons[0].label, 'Changed');
    assert.notEqual(blocks[0].id, fresh[0].id);
  }
  assert.deepEqual(new Set(templates[0].types), new Set(Object.keys(definitions)));
});

test('grid bounds, invalid link schemes and malformed entries are enforced on save', () => {
  const hero = createBlock('hero');
  assert.deepEqual(snap(hero.layout, 7.7, 9), { width: 8, offset: 4, padding: 32 });
  assert.equal(snap(hero.layout, -8, -1).width, 4);
  assert.equal(snap(hero.layout, 30, 2).offset, 0);
  hero.layout.offset = 1;
  assert.equal(project([hero]).success, false);
  hero.layout.offset = 0;
  hero.content.buttons[0].url = 'javascript:alert(1)';
  assert.equal(project([hero]).success, false);
  hero.content.buttons = [null];
  assert.equal(project([hero]).success, false);
});

test('moving between gaps respects bounds and history branches after a new edit', () => {
  const a = createBlock('about');
  const b = createBlock('footer');
  const blocks = [a,b];
  assert.equal(place(blocks, a, -1), blocks);
  assert.equal(place(blocks, b, 3), blocks);
  const swapped = place(blocks, a, 2);
  assert.deepEqual(swapped, [b,a]);
  assert.deepEqual(place(swapped, a, 0), blocks);
  const state = history({ blocks, past: [], future: [] }, { blocks: swapped });
  const undone = history(state, 'undo');
  assert.deepEqual(undone.blocks, blocks);
  assert.deepEqual(history(undone, 'redo').blocks, swapped);
  const branch = history(undone, { blocks: [a] });
  assert.equal(history(branch, 'redo'), branch);
});
