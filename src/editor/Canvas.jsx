import { useEffect, useRef, useState } from 'react';
import interact from 'interactjs';
import { GripVertical, Plus } from 'lucide-react';
import { Block, lookup } from './Blocks.jsx';
import { grid, position } from './placement.js';
import { snap } from './model.js';
import { Editing } from './RichText.jsx';

export function Section({ block, children, editing, row, ...props }) {
  const layout = lookup(block.type) ? block.layout : { offset: 0, width: 12 };
  return <section style={{ '--row': row, '--offset': layout.offset, '--width': layout.width }} {...props}>
    <Editing.Provider value={editing}><Block block={block}/></Editing.Provider>{children}
  </section>;
}

function Resize({ block, resize, guide }) {
  const handle = useRef(null);
  useEffect(() => {
    let start, step, next;
    const target = interact(handle.current).draggable({
      listeners: {
        start(event) {
          start = event.x0;
          step = handle.current.closest('.sheet').clientWidth / 12;
          guide(true);
        },
        move(event) {
          const layout = block.layout;
          const width = Math.min(Math.floor(12 - layout.offset), layout.width + (event.clientX - start) / step);
          next = snap(layout, width, layout.offset);
          resize.current(next, false);
        },
        end() {
          resize.current(next, true);
          guide(false);
          next = null;
        },
      },
    });
    return () => target.unset();
  }, [block, resize, guide]);
  return <span className="resize" ref={handle} title="Drag to resize" aria-hidden="true"/>;
}

export function startDrag(event, drag, block, source) {
  const box = source?.getBoundingClientRect();
  drag.current = { block, existing: !!box,
    grabX: box ? event.clientX - box.left : null, grabY: box ? event.clientY - box.top : 20 };
  event.dataTransfer.effectAllowed = box ? 'move' : 'copy';
  event.dataTransfer.setData('text/plain', block.type);
  event.dataTransfer.setDragImage(document.querySelector('.drag-icon'), 10, 10);
}

export function Canvas({ blocks, selected, select, insert, drag, update, openTemplates, editing, change }) {
  const [target, setTarget] = useState(null);
  const [preview, setPreview] = useState(null);
  const [guides, setGuides] = useState(false);
  const resize = useRef(null);
  resize.current = (layout, done) => {
    setPreview(done ? null : layout);
    if (done && layout) update({ layout });
  };
  function destination(event) {
    const data = drag.current;
    const sheet = event.currentTarget;
    const box = sheet.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (!data.rects) {
      data.rects = [...sheet.querySelectorAll('.canvas-block')].map(node => {
        const rect = node.getBoundingClientRect();
        return { top: Math.round(rect.top - box.top), height: rect.height };
      });
      data.cancel = () => setTarget(null);
    }
    if (box.width <= 480 || !lookup(data.block.type)) {
      const index = data.rects.findIndex(rect => y < rect.top + rect.height / 2);
      return { gap: index < 0 ? blocks.length : index };
    }
    const { block, grabX, grabY, rects } = data;
    // Leave room for a neighbor. Full-width sections keep their size on vertical moves.
    const narrow = !data.existing || (block.layout.width === 12 && x - grabX > box.width / 12);
    const item = narrow ? { ...block, layout: { ...block.layout, width: 6 } } : block;
    const next = position(blocks, item, rects.map(rect => rect.top),
      x - (grabX ?? box.width / 4), y - grabY, box.width);
    return { next, id: block.id };
  }
  function drop(event) {
    if (!drag.current) return;
    event.preventDefault();
    const { block } = drag.current;
    const { next, gap } = destination(event);
    if (next) {
      change(next);
      select(block.id, false);
    } else insert(null, gap, block);
    drag.current = null;
    setTarget(null);
  }
  const items = target?.next ?? blocks;
  const visible = preview ? items.map(b => b.id === selected ? { ...b, layout: preview } : b) : items;
  const { rows, tracks } = grid(visible);
  // Keep the source node mounted while the browser owns the drag.
  const positions = new Map(visible.map((block, i) => [block.id, { block, row: rows[i] }]));
  const nodes = items.length > blocks.length ? [...blocks, positions.get(target.id).block] : blocks;
  return <div className={'sheet' + (guides ? ' guiding' : '') + (target ? ' dropping' : '')}
    style={{ '--tracks': tracks }}
    onDragOver={event => {
      if (!drag.current) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = drag.current.existing ? 'move' : 'copy';
      setTarget(destination(event));
    }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setTarget(null); }}
    onDrop={drop}>
    <span className="drag-icon" aria-hidden="true"><Plus size={18}/></span>
    {!blocks.length && <div className="empty">
      <Plus size={32}/><h2>Start your portfolio</h2>
      <p>Drag a section here or start with a template.</p>
      <button className="btn secondary" onClick={openTemplates}>Browse templates</button>
    </div>}
    {nodes.map((source, i) => {
      const { id } = source;
      const { block, row } = positions.get(id);
      const active = selected === id;
      const name = lookup(block.type)?.name || block.type;
      const ghost = target?.id === id;
      return <Section key={id} block={block} row={row}
        editing={{ ...editing, field: active ? editing.field : null,
          start: (field, tag) => { select(id); editing.start(field, tag); } }}
        className={'canvas-block' + (active ? ' active' : '') + (target?.gap === i ? ' before' : '') + (ghost ? ' ghost' : '')}
        tabIndex={0} aria-label={name + ' section'}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); } }}
        onClick={e => { e.preventDefault(); select(id); }}>
        <span className="grip" draggable title="Drag to move"
          onDragStart={e => startDrag(e, drag, block, e.currentTarget.parentElement)}
          onDragEnd={() => { drag.current = null; setTarget(null); }}>
          <GripVertical size={15}/>{ghost ? 'Drop ' : ''}{name}
        </span>
        {active && lookup(block.type) && <Resize block={source} resize={resize} guide={setGuides}/>}
      </Section>;
    })}
    {target?.gap === blocks.length && <div className="end-line"/>}
  </div>;
}
