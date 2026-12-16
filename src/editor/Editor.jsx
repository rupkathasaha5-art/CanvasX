import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowLeft, LayoutTemplate, Pencil, Redo2, Save, Undo2 } from 'lucide-react';
import { createBlock, validBlock } from '../../shared/blocks.js';
import { api } from '../api.js';
import { registry, lookup } from './Blocks.jsx';
import { history, place } from './model.js';
import { Canvas } from './Canvas.jsx';
import { Properties } from './Properties.jsx';
import { Templates } from './Templates.jsx';
import './editor.css';

export function Editor({ project, rename, children }) {
  const [{ past, blocks, future }, dispatch] = useReducer(history,
    { past: [], blocks: project.document.blocks, future: [] });
  const [selected, select] = useState(blocks[0]?.id);
  const [templates, showTemplates] = useState(false);
  const [saved, setSaved] = useState(project.document.blocks);
  const [revision, setRevision] = useState(project.revision);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const drag = useRef(null);
  const dirty = blocks !== saved;
  const index = blocks.findIndex(item => item.id === selected);
  const block = blocks[index];
  const change = (next, group) => {
    dispatch({ blocks: next, group, startGroup: !dirty });
    setError('');
  };
  useEffect(() => {
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    function shortcut(event) {
      if (templates || !(event.ctrlKey || event.metaKey) || event.target.closest('input,textarea,select,dialog')) return;
      const key = event.key.toLowerCase();
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        dispatch(key === 'y' || event.shiftKey ? 'redo' : 'undo');
        setError('');
      }
    }
    if (dirty) window.addEventListener('beforeunload', warn);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('keydown', shortcut);
    };
  }, [dirty, templates]);

  function insert(type, gap, existing) {
    const item = existing || createBlock(type);
    const next = place(blocks, item, gap);
    if (next === blocks) return;
    change(next);
    select(item.id);
    requestAnimationFrame(() => document.querySelector('.canvas-block.active')?.scrollIntoView({ block: 'nearest' }));
  }
  function update(values, group) {
    change(blocks.map(item => item === block ? { ...item, ...values } : item),
      group && selected + ':' + group);
  }
  async function save() {
    const invalid = blocks.find(item => !validBlock(item));
    if (invalid) {
      select(invalid.id);
      setError('Check the selected section’s email, links and layout.');
      return;
    }
    setBusy(true);
    dispatch('endGroup');
    setError('');
    try {
      const result = await api('/projects/' + project._id, 'PATCH',
        { revision, document: { schemaVersion: 1, blocks } });
      setRevision(result.revision);
      setSaved(blocks);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <main className="editor">
    <div className="editor-top">
      <a className="row" href="/dashboard"><ArrowLeft/> All projects</a>
      <strong title={project.name}>{project.name}</strong>
      <button aria-label="Rename project" disabled={dirty || busy} title={dirty ? 'Save your changes before renaming' : 'Rename project'}
        onClick={() => rename(revision)}><Pencil/></button>
      <div className="tools">
        <button aria-label="Undo" title="Undo" disabled={!past.length} onClick={() => { dispatch('undo'); setError(''); }}><Undo2/></button>
        <button aria-label="Redo" title="Redo" disabled={!future.length} onClick={() => { dispatch('redo'); setError(''); }}><Redo2/></button>
      </div>
      <small role="status">{busy ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved'}</small>
      <button className="btn" disabled={!dirty || busy} onClick={save}><Save/> Save</button>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="studio">
      <aside className="library">
        <h2>Portfolio sections</h2>
        <button className="btn secondary" onClick={() => showTemplates(true)}><LayoutTemplate/> Templates</button>
        <div className="palette">{registry.map(({ type, name, Icon }) =>
          <button key={type} draggable disabled={blocks.length >= 500} aria-label={'Add ' + name}
            onDragStart={e => { drag.current = { type }; e.dataTransfer.setData('text/plain', type); }}
            onDragEnd={() => { drag.current = null; }}
            onClick={() => insert(type, index < 0 ? blocks.length : index + 1)}>
            <Icon/>{name}
          </button>)}</div>
        <small>{blocks.length >= 500 ? 'Section limit reached.' : 'Drag onto the page or click to insert after the selection.'}</small>
        <details><summary>Project details</summary>
          <small>Created {new Date(project.createdAt).toLocaleDateString()}</small>{children}
        </details>
      </aside>
      <div className="desk">
        <Canvas blocks={blocks} selected={selected} select={select} insert={insert} drag={drag}
          update={update} openTemplates={() => showTemplates(true)}/>
      </div>
      <aside className="inspector" key={selected} onBlur={() => dispatch('endGroup')}>
        <h2>{lookup(block?.type)?.name || 'Properties'}</h2>
        <Properties block={block} count={blocks.length} index={index} update={update}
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
