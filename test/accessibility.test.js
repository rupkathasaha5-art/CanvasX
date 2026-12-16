import test from 'node:test';
import assert from 'node:assert/strict';
import { createBlock } from '../shared/blocks.js';
import { checkPortfolio, contrast } from '../src/editor/accessibility.js';
import { templates, instantiate } from '../src/editor/model.js';

test('checks text contrast and distinguishes illustrations from uploaded images', () => {
  assert.equal(contrast('#ffffff', '#000000'), 21);
  assert.equal(contrast('#999999', '#999999'), 1);
  const blocks = instantiate(templates[0]);
  assert.deepEqual(checkPortfolio(blocks), []);
  const gallery = blocks.find(block => block.type === 'gallery');
  gallery.content.images[1].photo = { alt: '   ' };
  gallery.style.color = '#888888';
  const issues = checkPortfolio(blocks);
  assert.equal(issues.length, 2);
  assert.ok(issues.every(issue => issue.id === gallery.id));
  assert.match(issues[0].message, /image 2/);
  assert.match(issues[1].message, /Contrast/);
});

test('warns on missing, repeated, skipped and empty headings', () => {
  const about = createBlock('about');
  assert.match(checkPortfolio([about])[0].message, /Heading 1/);
  const hero = createBlock('hero');
  about.content.heading = { tag: 'h3', runs: [] };
  const issues = checkPortfolio([hero, about, createBlock('hero')]);
  assert.ok(issues.some(issue => issue.message.includes('skips')));
  assert.ok(issues.some(issue => issue.message.includes('empty')));
  assert.ok(issues.some(issue => issue.message.includes('Keep one')));
});
