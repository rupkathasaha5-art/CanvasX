import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { Schema } from 'prosemirror-model';
import { EditorState, TextSelection } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { toggleMark } from 'prosemirror-commands';
import { keymap } from 'prosemirror-keymap';
import { Bold, Italic, Underline, Link2, Unlink, Check } from 'lucide-react';
import { safeLink } from '../../shared/blocks.js';

const schema = new Schema({
  nodes: { doc: { content: 'text*' }, text: { inline: true } },
  marks: {
    bold: { toDOM: () => ['strong', 0] },
    italic: { toDOM: () => ['em', 0] },
    underline: { toDOM: () => ['u', 0] },
    link: { attrs: { href: {} }, inclusive: false, toDOM: mark => ['a', { href: mark.attrs.href }, 0] },
  },
});
const keys = keymap({
  'Mod-b': toggleMark(schema.marks.bold),
  'Mod-i': toggleMark(schema.marks.italic),
  'Mod-u': toggleMark(schema.marks.underline),
  Enter: (state, dispatch) => { dispatch(state.tr.insertText('\n')); return true; },
});

function toDoc(runs) {
  return schema.node('doc', null, runs.map(run => {
    const marks = ['bold','italic','underline'].filter(key => run[key]).map(key => schema.mark(key));
    if (safeLink(run.link)) marks.push(schema.mark('link', { href: run.link }));
    return schema.text(run.text, marks);
  }));
}

function serialize(doc) {
  const runs = [];
  doc.forEach(node => {
    const run = { text: node.text };
    for (const mark of node.marks) {
      run[mark.type.name] = mark.type.name === 'link' ? mark.attrs.href : true;
    }
    runs.push(run);
  });
  return runs;
}

export const Editing = createContext(null);
export function textValue(value, tag) {
  return typeof value === 'string' ? { tag, size: 0, runs: value ? [{ text: value }] : [] } : value;
}

function Inline({ value, editing }) {
  const host = useRef(null);
  const latest = useRef();
  latest.current = { editing, value };
  useLayoutEffect(() => {
    const { view } = latest.current.editing;
    const instance = new EditorView(host.current, {
      state: EditorState.create({ doc: toDoc(latest.current.value.runs), plugins: [keys] }),
      attributes: { role: 'textbox', 'aria-label': 'Edit portfolio text', 'aria-multiline': 'true' },
      handlePaste(editor, event) {
        const text = event.clipboardData.getData('text/plain');
        editor.dispatch(editor.state.tr.insertText(text));
        return true;
      },
      handleDrop: () => true,
      dispatchTransaction(transaction) {
        const state = this.state.apply(transaction);
        this.updateState(state);
        if (transaction.docChanged) {
          const { editing, value } = latest.current;
          editing.change({ ...value, runs: serialize(state.doc) }, transaction.getMeta('format') ? null : 'typing');
        }
      },
    });
    view.current = instance;
    instance.focus();
    return () => { instance.destroy(); view.current = null; };
  }, []);
  useLayoutEffect(() => {
    const editor = editing.view.current;
    const doc = toDoc(value.runs);
    if (editor && !doc.eq(editor.state.doc)) {
      const state = EditorState.create({ doc, plugins: [keys] });
      const pos = Math.min(doc.content.size, editor.state.selection.head);
      editor.updateState(state.apply(state.tr.setSelection(TextSelection.create(doc, pos))));
    }
  }, [value, editing]);
  return <span className="inline-host" ref={host} onKeyDown={event => {
    if (event.key === 'Escape') editing.close();
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  }}/>;
}

export function Text({ field, tag = 'p', children }) {
  const editing = useContext(Editing);
  const value = textValue(children, tag);
  const Tag = value.tag;
  const active = editing?.field === field;
  const start = event => {
    event.stopPropagation();
    if (event.target.closest('a')) event.preventDefault();
    if (!active) editing.start(field, tag);
  };
  return <Tag className="folio-text" style={{ fontSize: value.size || undefined }}
    tabIndex={editing && !active ? 0 : undefined}
    onClick={editing ? start : undefined}
    onKeyDown={event => {
      if (editing && !active && event.key === 'Enter') start(event);
    }}>
    {active ? <Inline value={value} editing={editing}/> : value.runs.map((run, i) => {
      let result = run.text;
      if (run.bold) result = <strong>{result}</strong>;
      if (run.italic) result = <em>{result}</em>;
      if (run.underline) result = <u>{result}</u>;
      return safeLink(run.link) ? <a key={i} tabIndex={editing ? -1 : undefined} href={run.link}>{result}</a> : <span key={i}>{result}</span>;
    })}
  </Tag>;
}

export function FormatBar({ editing, value }) {
  const [url, setUrl] = useState(null);
  function command(action) {
    const view = editing.view.current;
    if (!view) return;
    const { selection, tr } = view.state;
    const send = transaction => view.dispatch(transaction.setMeta('format', true));
    if (action === 'link' || action === 'unlink') {
      const { from, to } = selection;
      const next = tr.removeMark(from, to, schema.marks.link);
      if (action === 'link') next.addMark(from, to, schema.mark('link', { href: url }));
      send(next);
      setUrl(null);
    } else toggleMark(schema.marks[action])(view.state, send);
    view.focus();
  }
  function editLink(remove) {
    const { state } = editing.view.current;
    if (state.selection.empty) { setUrl(''); return; }
    if (remove) command('unlink');
    else setUrl(state.doc.rangeHasMark(state.selection.from, state.selection.to, schema.marks.link)
      ? state.doc.nodeAt(state.selection.from)?.marks.find(mark => mark.type === schema.marks.link)?.attrs.href || '' : '');
  }
  return <div className="format-bar" role="group" aria-label="Text formatting"
    onMouseDown={event => { if (event.target.closest('button')) event.preventDefault(); }}>
    <select aria-label="Text style" value={value.tag} onChange={e => editing.change({ ...value, tag: e.target.value })}>
      <option value="p">Paragraph</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option>
      <option value="h3">Heading 3</option><option value="small">Small</option>
    </select>
    <select aria-label="Font size" value={value.size} onChange={e => editing.change({ ...value, size: +e.target.value })}>
      <option value="0">Auto</option>{[12,14,16,18,20,24,28,32,36,40,48,56,64,72,96].map(n => <option key={n} value={n}>{n}px</option>)}
    </select>
    <button aria-label="Bold" onClick={() => command('bold')}><Bold/></button>
    <button aria-label="Italic" onClick={() => command('italic')}><Italic/></button>
    <button aria-label="Underline" onClick={() => command('underline')}><Underline/></button>
    <button aria-label="Add link" onClick={() => editLink(false)}><Link2/></button>
    <button aria-label="Remove link" onClick={() => editLink(true)}><Unlink/></button>
    {url !== null && <form onSubmit={e => { e.preventDefault(); if (safeLink(url)) command('link'); }}>
      <input aria-label="Link address" placeholder="https:// or mailto:" value={url} onChange={e => setUrl(e.target.value)}/>
      <button disabled={!safeLink(url) || editing.view.current?.state.selection.empty}>Apply link</button>
      {editing.view.current?.state.selection.empty && <small>Select text first, then click Add link.</small>}
    </form>}
    <button onClick={editing.close}><Check/> Done</button>
  </div>;
}
