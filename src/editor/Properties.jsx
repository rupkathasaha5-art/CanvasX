import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import { safeLink } from '../../shared/blocks.js';
import { ImageInput } from './ImageInput.jsx';
import { lookup } from './Blocks.jsx';
import { snap } from './model.js';

function Fields({ values, defaults, change, media, editText }) {
  return Object.entries(values).map(([key, value]) => {
    const label = key === 'url' ? 'URL' : (key[0].toUpperCase() + key.slice(1)).replace(/[A-Z]/g, ' $&').trim();
    const set = (next, group) => change({ ...values, [key]: next }, group);
    if (Array.isArray(value)) {
      const itemName = key.slice(0, -1);
      function move(i, step) {
        const items = [...value];
        items.splice(i + step, 0, ...items.splice(i, 1));
        set(items);
      }
      return <fieldset key={key}><legend>{label}</legend>
        {value.map((item, i) => <div className="entry" key={i}>
          <div className="tools">
            <strong>{i+1}</strong>
            <button disabled={!i} aria-label={'Move ' + itemName + ' up'} onClick={() => move(i,-1)}><ArrowUp/></button>
            <button disabled={i === value.length-1} aria-label={'Move ' + itemName + ' down'} onClick={() => move(i,1)}><ArrowDown/></button>
            <button aria-label={'Remove ' + itemName} onClick={() => set(value.filter((_, n) => n !== i))}><Trash2/></button>
          </div>
          <Fields values={item} media={media} defaults={defaults[key][0]} change={(next, group) =>
            set(value.map((old, n) => n === i ? next : old), group && key+i+group)}/>
        </div>)}
        <button className="link" disabled={value.length >= 100} onClick={() => set([...value, { ...defaults[key][0] }])}>+ Add {itemName}</button>
      </fieldset>;
    }
    if (key === 'photo') return null;
    if (key === 'illustration') return <ImageInput key={key} values={values} change={change} {...media}/>;
    if (typeof value === 'object') return <button key={key} className="link block" onClick={() => editText(key, value.tag)}>
      Edit {label} on canvas
    </button>;
    const Input = ['introduction','biography','experience','researchInterests'].includes(key) ? 'textarea' : 'input';
    return <label key={key}>{label}
      <Input aria-label={label} aria-invalid={key === 'url' && !!value && !safeLink(value)}
        maxLength={4000} value={value} onChange={e => set(e.target.value, key)}/>
      {key === 'url' && value && !safeLink(value) && <small>Use https://, http:// or mailto:</small>}
    </label>;
  });
}

export function Properties({ block, index, count, update, move, duplicate, remove, media, editText }) {
  if (!block) return <p>Select a section to edit its content and layout.</p>;
  const def = lookup(block.type);
  const { layout, style } = block;
  const changeLayout = next => update({ layout: next }, 'layout');
  return <>
    <div className="tools">
      <button disabled={!index} aria-label="Move up" onClick={() => move(index - 1)}><ArrowUp/></button>
      <button disabled={index === count-1} aria-label="Move down" onClick={() => move(index + 2)}><ArrowDown/></button>
      <button aria-label="Duplicate block" disabled={count >= 500} onClick={duplicate}><Copy/></button>
      <button aria-label="Delete block" onClick={remove}><Trash2/></button>
    </div>
    {def && <>
      <details open><summary>Content</summary>
        <Fields values={block.content} defaults={def.content} media={media} editText={editText}
          change={(content, group) => update({ content }, group)}/>
      </details>
      <details open><summary>Appearance</summary>
        <label>Typeface<select value={style.font || ''} onChange={e => {
          const next = { ...style, font: e.target.value };
          if (!next.font) delete next.font;
          update({ style: next });
        }}>
          <option value="">Template default</option><option value="sans">Space Grotesk</option>
          <option value="serif">Fraunces</option><option value="mono">Monospace</option>
        </select></label>
        <label>Line spacing<select value={style.leading ?? 1.5} onChange={e => update({ style: { ...style, leading: +e.target.value } })}>
          {[1.2,1.5,1.8,2].map(n => <option key={n}>{n}</option>)}
        </select></label>
        {['color','background'].map(key => <label className="bar" key={key}>{key === 'color' ? 'Text color' : 'Background'}
          <input type="color" value={style[key]} onChange={e => update({ style: { ...style, [key]: e.target.value } }, key)}/></label>)}
        <label>Text alignment<select value={style.align} onChange={e => update({ style: { ...style, align: e.target.value } })}>
          {['left','center','right'].map(a => <option key={a}>{a}</option>)}</select></label>
      </details>
      <details open><summary>Layout</summary>
        <label>Width · {layout.width}/12<input type="range" min="4" max="12" value={layout.width}
          onChange={e => changeLayout(snap(layout, +e.target.value, layout.offset))}/></label>
        <label>Left offset · {layout.offset}<input type="range" min="0" step="0.001" max={12-layout.width} disabled={layout.width === 12}
          value={layout.offset} onChange={e => changeLayout(snap(layout, layout.width, +e.target.value))}/></label>
        <label>Padding · {layout.padding}px<input type="range" min="8" max="80" step="4" value={layout.padding}
          onChange={e => changeLayout({ ...layout, padding: +e.target.value })}/></label>
        <small>Sections fill the row on narrow screens.</small>
      </details>
    </>}
  </>;
}
