import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Section } from './Canvas.jsx';
import { grid } from './placement.js';
import { lookup } from './Blocks.jsx';
import { validBlock, assetIds } from '../../shared/blocks.js';
import styles from './standalone.css?inline';
import spaceLicense from '@fontsource-variable/space-grotesk/LICENSE?raw';
import frauncesLicense from '@fontsource-variable/fraunces/LICENSE?raw';

async function embed(url, mime) {
  const path = new URL(url, location.origin);
  if (path.origin !== location.origin) throw new Error('Unexpected external portfolio asset.');
  const response = await fetch(path, { signal: AbortSignal.timeout(20000) });
  const blob = await response.blob();
  if (!response.ok || !blob.size || (mime === 'image/webp' && blob.type !== mime)
    || blob.type.startsWith('text/')) {
    throw new Error('Could not load a portfolio image or font. Check your connection and retry.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Cannot read portfolio assets.'));
    reader.readAsDataURL(blob.slice(0, blob.size, mime));
  });
}

let cachedStyles;
async function offlineStyles() {
  if (cachedStyles) return cachedStyles;
  const sources = [...styles.matchAll(/url\(\s*["']?([^"')]+?\.woff2)["']?\s*\)/g)];
  const fonts = await Promise.all(sources.map(async ([token, url]) =>
    [token, 'url(' + await embed(url, 'font/woff2') + ')']));
  let css = styles;
  for (const [token, replacement] of fonts) css = css.replaceAll(token, replacement);
  if (/url\(\s*["']?(?!data:)(?:\/|https?:)/i.test(css)) throw new Error('Unable to embed fonts.');
  cachedStyles = css + '\n/*\n' + spaceLicense + '\n' + frauncesLicense + '\n*/';
  return cachedStyles;
}

export async function portfolioHTML(name, blocks) {
  if (!blocks.length) throw new Error('Add a section before exporting.');
  if (blocks.some(block => !lookup(block.type) || !validBlock(block))) {
    throw new Error('Fix unsupported or invalid sections before opening this portfolio.');
  }
  const css = await offlineStyles();
  const images = new Map();
  for (const id of assetIds(blocks)) {
    images.set('/api/images/' + id, await embed('/api/images/' + id, 'image/webp'));
  }

  // Use a detached document so editor controls, application state and session data stay out.
  const doc = document.implementation.createHTMLDocument(name);
  doc.documentElement.lang = 'en';
  const main = doc.createElement('main');
  main.className = 'sheet';
  const root = createRoot(main);
  try {
    const { tracks, rows } = grid(blocks);
    if (tracks) main.style.setProperty('--tracks', tracks);
    flushSync(() => root.render(blocks.map((block, i) => <Section key={block.id} block={block} row={rows[i]}/>)));
    const page = main.cloneNode(true);
    for (const img of page.querySelectorAll('img')) {
      const data = images.get(img.getAttribute('src'));
      if (!data) throw new Error('An image could not be embedded.');
      img.setAttribute('src', data);
    }
    for (const link of page.querySelectorAll('a')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    doc.body.append(page);
  } finally {
    root.unmount();
  }
  doc.head.replaceChildren();
  const charset = doc.createElement('meta');
  charset.setAttribute('charset', 'utf-8');
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  const policy = doc.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
  const style = doc.createElement('style');
  style.textContent = css;
  doc.head.append(charset, viewport, policy);
  doc.title = name;
  doc.head.append(style);
  return '<!doctype html>\n' + doc.documentElement.outerHTML;
}

export function downloadHTML(name, html) {
  const link = document.createElement('a');
  link.download = (name.replace(/[^\p{L}\p{N}_ -]/gu, '').trim() || 'Portfolio') + '.html';
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
