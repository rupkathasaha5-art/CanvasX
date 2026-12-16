import { useEffect, useRef, useState } from 'react';
import interact from 'interactjs';
import { GripVertical, Plus } from 'lucide-react';
import { Block, lookup } from './Blocks.jsx';
import { snap } from './model.js';
import { Editing } from './RichText.jsx';

export function Section({ block, children, editing, ...props }) {
  const layout = lookup(block.type) ? block.layout : { offset: 0, width: 12 };
  return <section style={{ '--offset': layout.offset, '--width': layout.width }} {...props}>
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
          const width = Math.min(12 - layout.offset, layout.width + (event.clientX - start) / step);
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

export function Canvas({ blocks, selected, select, insert, drag, update, openTemplates, editing }) {
  const [gap, setGap] = useState(null);
  const [preview, setPreview] = useState(null);
  const [guides, setGuides] = useState(false);
  const resize = useRef(null);
  resize.current = (layout, done) => {
    setPreview(done ? null : layout);
    if (done && layout) update({ layout });
  };
  function destination(event) {
    const rows = [...event.currentTarget.querySelectorAll('.canvas-block')];
    const index = rows.findIndex(row => {
      const box = row.getBoundingClientRect();
      return event.clientY < box.top + box.height / 2;
    });
    return index < 0 ? rows.length : index;
  }
  function drop(event) {
    event.preventDefault();
    if (!drag.current) return;
    const { block, type, grab } = drag.current;
    const box = event.currentTarget.getBoundingClientRect();
    let moved = block;
    if (block && lookup(block.type) && box.width > 480) {
      const layout = block.layout;
      const offset = (event.clientX - box.left - grab) * 12 / box.width;
      moved = { ...block, layout: snap(layout, layout.width, offset) };
    }
    insert(type, destination(event), moved);
    drag.current = null;
    setGap(null);
  }
  return <div className={'sheet' + (guides || gap !== null ? ' guiding' : '')}
    onDragOver={event => {
      if (!drag.current) return;
      event.preventDefault();
      setGap(destination(event));
    }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setGap(null); }}
    onDrop={drop}>
    {!blocks.length && <div className="empty">
      <Plus size={32}/><h2>Start your portfolio</h2>
      <p>Add a block or choose a template to begin.</p>
      <button className="btn secondary" onClick={openTemplates}>Browse templates</button>
    </div>}
    {blocks.map((block, i) => {
      const active = selected === block.id;
      const name = lookup(block.type)?.name || block.type;
      return <Section key={block.id} block={active && preview ? { ...block, layout: preview } : block}
        editing={{ ...editing, field: active ? editing.field : null,
          start: (field, tag) => { select(block.id); editing.start(field, tag); } }}
        className={'canvas-block' + (active ? ' active' : '') + (gap === i ? ' before' : '')}
        tabIndex={0} aria-label={name + ' section'}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(block.id); } }}
        onClick={e => { e.preventDefault(); select(block.id); }}>
        <span className="grip" draggable title="Drag to move"
          onDragStart={e => {
            const grab = e.clientX - e.currentTarget.parentElement.getBoundingClientRect().left;
            drag.current = { block, grab };
            e.dataTransfer.setData('text/plain', block.id);
            select(block.id);
          }} onDragEnd={() => { drag.current = null; setGap(null); }}>
          <GripVertical size={15}/>{name}
        </span>
        {active && lookup(block.type) && <Resize block={block} resize={resize} guide={setGuides}/>}
      </Section>;
    })}
    {gap === blocks.length && <div className="end-line"/>}
  </div>;
}
