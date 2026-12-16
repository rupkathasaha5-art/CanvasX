import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { instantiate, templates } from './model.js';
import { Section } from './Canvas.jsx';

export function Templates({ close, apply, replacing }) {
  const dialog = useRef(null);
  const [choice, setChoice] = useState(templates[0]);
  const blocks = choice ? instantiate(choice) : [];
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog className="templates" ref={dialog} aria-label="Templates" onCancel={close}>
    <div className="bar"><h2>Choose a template</h2><button aria-label="Close" onClick={close}><X/></button></div>
    <div className="choices">
      {[null, ...templates].map(item => <button key={item?.name || 'blank'} aria-pressed={item === choice}
        onClick={() => setChoice(item)}>{item?.name || 'Blank canvas'}</button>)}
    </div>
    <div className="template-preview" key={choice?.name}>
      <div className="sheet" inert>
        {blocks.map(block => <Section block={block} key={block.id}/>)}
        {!choice && <p className="empty">An empty page for your own layout.</p>}
      </div>
    </div>
    <div className="bar">
      <small>{replacing ? 'Replaces all sections. You can undo this.' : choice?.category}</small>
      <button className="btn" onClick={() => apply(blocks)}>{choice ? 'Use template' : 'Start blank'}</button>
    </div>
  </dialog>;
}
