import { place } from './model.js';

const overlaps = (a, b) => a.offset < b.offset + b.width && b.offset < a.offset + a.width;

// Each track records the distance to the next starting point. A section can
// span independent neighbors, but pushes anything in its path below its content.
export function grid(blocks) {
  if (!blocks.some(b => b.layout.top !== undefined)) return { rows: [] };
  let y = 0;
  const starts = blocks.map(({ layout }) => (y = Math.max(y, layout.top ?? 0)));
  const tracks = [starts[0] + 'px'];
  const endings = new Set();
  const rows = blocks.map(({ layout }, i) => {
    let end = i + 1;
    while (end < blocks.length && !overlaps(layout, blocks[end].layout)) end++;
    endings.add(end);
    return (i + 2) + ' / ' + (end + 2);
  });
  // Only boundaries where a section ends need to grow with its content.
  for (let i = 1; i < blocks.length; i++) {
    const distance = (starts[i] - starts[i-1]) + 'px';
    tracks.push(endings.has(i) ? 'minmax(' + distance + ',auto)' : distance);
  }
  return { rows, tracks: [...tracks, 'auto'].join(' ') };
}

export function position(blocks, item, tops, x, y, pixels) {
  const width = item.layout.width;
  const others = blocks.flatMap((block, i) => block.id === item.id ? [] : [
    { ...block, layout: { ...block.layout, top: tops[i] } },
  ]);
  const edges = [0, 6, 12];
  const levels = [0];
  for (const { layout } of others) {
    edges.push(layout.offset, layout.offset + layout.width);
    levels.push(layout.top);
  }
  const nearest = (values, target) => values.reduce((a,b) => Math.abs(b-target) < Math.abs(a-target) ? b : a);
  const left = Math.max(0, Math.min(12 - width, x * 12 / pixels));
  const anchors = edges.flatMap(edge => [edge, edge-width]).filter(edge => edge >= 0 && edge + width <= 12);
  const anchor = nearest(anchors, left);
  const offset = Math.abs(anchor-left) * pixels / 12 <= 7 ? anchor : Math.round(left * 1000) / 1000;
  const level = nearest(levels, y);
  const top = Math.min(10000000, Math.max(0, Math.round(Math.abs(level-y) <= 7 ? level : y)));
  const moved = { ...item, layout: { ...item.layout, top, offset } };
  const next = others.findIndex(({layout}) => layout.top > top || (layout.top === top && layout.offset > offset));
  return place(others, moved, next === -1 ? others.length : next);
}

// Keyboard reordering swaps the two slots, including their responsive widths.
export function reorder(blocks, item, gap) {
  const result = place(blocks, item, gap);
  if (result === blocks || !blocks.some(b => b.layout.top !== undefined)) return result;
  return result.map((block, i) => {
    if (blocks[i] === block) return block;
    const { offset, width, top } = blocks[i].layout;
    return { ...block, layout: { ...block.layout, offset, width, top } };
  });
}
