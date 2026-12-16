import { createBlock } from '../../shared/blocks.js';

export const templates = [
  { name: 'Professor', category: 'Academic', types: ['hero', 'about', 'publications', 'gallery', 'contact', 'footer'] },
  { name: 'Research profile', category: 'Academic', types: ['hero', 'publications', 'about', 'contact', 'footer'],
    colors: ['#eee7ff', '#ffffff', '#f8f5ff', '#eee7ff', '#382556'] },
];

export function instantiate(template) {
  return template.types.map((type, i) => {
    const block = createBlock(type);
    if (template.colors) block.style.background = template.colors[i];
    return block;
  });
}

export function snap(layout, width, offset) {
  const columns = Math.min(12, Math.max(4, Math.round(width)));
  return { ...layout, width: columns, offset: Math.max(0, Math.min(12 - columns, Math.round(offset))) };
}

// The destination is a gap in the original list, before removing the source.
export function place(blocks, block, gap) {
  const from = blocks.findIndex(item => item.id === block.id);
  if (!Number.isInteger(gap) || gap < 0 || gap > blocks.length) return blocks;
  if (from < 0 && blocks.length >= 500) return blocks;
  if (from >= 0 && (from === gap || from === gap - 1) && block === blocks[from]) return blocks;
  const result = blocks.slice();
  if (from >= 0) result.splice(from, 1);
  result.splice(from >= 0 && from < gap ? gap - 1 : gap, 0, block);
  return result;
}

export function history(state, action) {
  const { past, blocks, future } = state;
  if (action === 'endGroup') return state.group ? { ...state, group: undefined } : state;
  if (action === 'undo') return past.length
    ? { past: past.slice(0, -1), blocks: past.at(-1), future: [blocks, ...future] } : state;
  if (action === 'redo') return future.length
    ? { past: [...past, blocks], blocks: future[0], future: future.slice(1) } : state;
  if (action.blocks === blocks) return state;
  return {
    past: !action.startGroup && action.group && action.group === state.group ? past : [...past.slice(-79), blocks],
    blocks: action.blocks, group: action.group, future: [],
  };
}
