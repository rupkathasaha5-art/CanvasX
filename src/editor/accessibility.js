import { definitions, richFields } from '../../shared/blocks.js';

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const c = parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function checkPortfolio(blocks) {
  const warnings = [];
  let previous = 0;
  let titles = 0;
  for (const [index, block] of blocks.entries()) {
    const { type, content, style, id } = block;
    const warn = message => warnings.push({ id, section: index + 1, message });
    if (!Object.hasOwn(definitions, type)) {
      warn('Unsupported section. Remove it or update CanvasX before exporting.');
      continue;
    }
    const images = type === 'gallery' ? content.images : [content];
    images.forEach(({ photo }, i) => {
      if (photo && !photo.alt.trim()) warn('Add alternative text for image ' + (i + 1) + ' in Content.');
    });
    const ratio = contrast(style.color, style.background);
    if (ratio < 4.5) warn('Contrast is ' + ratio.toFixed(2) + ':1. Adjust text or background color for at least 4.5:1 on normal text.');

    // Follow the rendered field order even when the hero title was promoted to a heading.
    const fields = type === 'hero' ? ['title', 'name', 'introduction'] : Object.keys(definitions[type].content);
    for (const field of fields) {
      if (!richFields.includes(field)) continue;
      const value = content[field];
      const tag = value?.tag ?? ({ name: 'h1', heading: 'h2' })[field];
      if (!/^h[1-3]$/.test(tag)) continue;
      const level = Number(tag[1]);
      const text = typeof value === 'string' ? value : value.runs.map(run => run.text).join('');
      if (!text.trim()) warn('Fill in the empty heading or switch it to a paragraph.');
      if (level === 1 && ++titles > 1) warn('Keep one Heading 1. Change this heading to a lower level.');
      if (level > previous + 1) warn('Heading ' + level + ' skips a level. Use Heading ' + (previous + 1) + ' here.');
      previous = level;
    }
  }
  if (!titles) warnings.unshift({ id: blocks[0]?.id, message: 'Add a Hero or set the page title to Heading 1.' });
  return warnings;
}
