import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowLeft, LayoutTemplate, PanelRightClose, PanelRightOpen, Pencil, Redo2, Save, Undo2 } from 'lucide-react';
import { createBlock } from '../../shared/blocks.js';
import { FormatBar, textValue } from './RichText.jsx';
import { useAutosave } from './useAutosave.js';
import { registry, lookup } from './Blocks.jsx';
import { history, place } from './model.js';
import { reorder } from './placement.js';
import { Canvas, startDrag } from './Canvas.jsx';
import { Properties } from './Properties.jsx';
import { Templates } from './Templates.jsx';
import { Publishing } from './Publishing.jsx';
import './editor.css';

export function Editor({ project, rename, recorded, children }) {
  const [{ past, blocks, future }, dispatch] = useReducer(history,
    { past: [], blocks: project.document.blocks, future: [] });
  const [selected, setSelected] = useState(blocks[0]?.id);
  const [text, setText] = useState(null);
  const view = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [panel, setPanel] = useState(true);
  const select = (id, open = true) => { setSelected(id); setText(null); if (open) setPanel(true); };
  const [templates, showTemplates] = useState(false);
  const { dirty, busy, error, save, revision } = useAutosave(project, blocks, dispatch);
  const drag = useRef(null);
  const index = blocks.findIndex(item => item.id === selected);
  const block = blocks[index];
  const change = (next, group) => {
    dispatch({ blocks: next, group, startGroup: !dirty });
  };
  useEffect(() => {
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    function shortcut(event) {
      if (uploading || templates || !(event.ctrlKey || event.metaKey) || event.target.closest('input,textarea,select,dialog')) return;
      const key = event.key.toLowerCase();
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        dispatch(key === 'y' || event.shiftKey ? 'redo' : 'undo');
      }
    }
    if (dirty || busy || uploading) window.addEventListener('beforeunload', warn);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('keydown', shortcut);
    };
  }, [dirty, busy, uploading, templates]);

  function insert(type, gap, existing) {
    const item = existing || createBlock(type);
    const moving = blocks.includes(item);
    if (!moving && block?.layout.top !== undefined) {
      item.layout = { ...item.layout, top: block.layout.top };
    }
    const next = moving ? reorder(blocks, item, gap) : place(blocks, item, gap);
    if (next === blocks) return;
    change(next);
    select(item.id);
    requestAnimationFrame(() => document.querySelector('.canvas-block.active')?.scrollIntoView({ block: 'nearest' }));
  }
  function update(values, group) {
    change(blocks.map(item => item === block ? { ...item, ...values } : item),
      group && selected + ':' + group);
  }
  const editing = {
    field: block && text?.field, view,
    start: (field, tag) => setText({ field, tag }),
    close: () => { setText(null); dispatch('endGroup'); },
    change: (value, group) => update({ content: { ...block.content, [text.field]: value } }, group && text.field),
  };
  return <main className="editor">
    <div className="editor-top">
      <a className="row" href="/dashboard"><ArrowLeft/> All projects</a>
      <strong title={project.name}>{project.name}</strong>
      <button aria-label="Rename project" disabled={dirty || busy || uploading} title={dirty ? 'Save your changes before renaming' : 'Rename project'}
        onClick={() => rename(revision)}><Pencil/></button>
      <div className="tools">
        <button aria-label="Undo" title="Undo" disabled={uploading || !past.length} onClick={() => dispatch('undo')}><Undo2/></button>
        <button aria-label="Redo" title="Redo" disabled={uploading || !future.length} onClick={() => dispatch('redo')}><Redo2/></button>
      </div>
      <small role="status">{uploading ? 'Uploading…' : busy ? 'Saving…' : error ? 'Save failed' : dirty ? 'Unsaved changes' : 'Saved'}</small>
      <button className="btn" disabled={!dirty || busy || uploading} onClick={save}><Save/> {error ? 'Retry save' : 'Save'}</button>
      <button aria-expanded={panel} aria-controls="properties" aria-label="Toggle properties"
        title={panel ? 'Hide properties' : 'Show properties'} onClick={() => setPanel(!panel)}>
        {panel ? <PanelRightClose/> : <PanelRightOpen/>}
      </button>
      <Publishing project={project} blocks={blocks} revision={revision} canExport={!dirty && !busy}
        disabled={uploading} select={select} recorded={recorded}/>
    </div>
    {error && <p role="alert">{error}</p>}
    {editing.field && !uploading && <FormatBar key={selected + text.field} editing={editing}
      value={textValue(block.content[text.field], text.tag)}/>}
    <div className={panel ? "studio" : "studio collapsed"} inert={uploading}>
      <aside className="library">
        <h2>Portfolio sections</h2>
        <button className="btn secondary" onClick={() => showTemplates(true)}><LayoutTemplate/> Templates</button>
        <div className="palette">{registry.map(({ type, name, Icon }) =>
          <button key={type} draggable disabled={blocks.length >= 500} aria-label={'Add ' + name}
            onDragStart={e => startDrag(e, drag, createBlock(type))}
            onDragEnd={() => { drag.current?.cancel?.(); drag.current = null; }}
            onClick={() => insert(type, index < 0 ? blocks.length : index + 1)}>
            <Icon/>{name}
          </button>)}</div>
        <small>{blocks.length >= 500 ? 'Section limit reached.' : 'Drag or click to add a section. Click a heading or paragraph to format it.'}</small>
        <details><summary>Project details</summary>
          <small>Created {new Date(project.createdAt).toLocaleDateString()}</small>{children}
        </details>
      </aside>
      <div className="desk">
        <Canvas blocks={blocks} selected={selected} select={select} insert={insert} drag={drag} change={change} editing={editing}
          update={update} openTemplates={() => showTemplates(true)}/>
      </div>
      <aside id="properties" hidden={!panel} className="inspector" key={selected} onBlur={() => dispatch('endGroup')}>
        <div className="bar"><h2>{lookup(block?.type)?.name || 'Properties'}</h2>
          <button aria-label="Collapse properties" title="Collapse properties" onClick={() => setPanel(false)}><PanelRightClose/></button>
        </div>
        <Properties block={block} count={blocks.length} index={index} update={update}
          media={{ projectId: project._id, setUploading }} editText={editing.start}
          move={gap => insert(null, gap, block)}
          duplicate={() => insert(null, index+1, { ...block, id: crypto.randomUUID() })}
          remove={() => {
            const remaining = blocks.filter(item => item !== block);
            change(remaining);
            select(remaining[Math.min(index, remaining.length - 1)]?.id);
          }}/>
      </aside>
    </div>
    {templates && <Templates close={() => showTemplates(false)} replacing={!!blocks.length}
      apply={items => { change(items); select(items[0]?.id); showTemplates(false); document.querySelector('.desk').scrollTop = 0; }}/>}
  </main>;
}
