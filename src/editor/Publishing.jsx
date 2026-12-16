import { useEffect, useMemo, useRef, useState } from 'react';
import { Accessibility, ArrowLeft, Download, Eye, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { api } from '../api.js';
import { checkPortfolio } from './accessibility.js';
import { portfolioHTML, downloadHTML } from './export.jsx';

const sizes = [['Desktop', 1280, Monitor], ['Tablet', 768, Tablet], ['Mobile', 390, Smartphone]];

function Modal({ name, close, children, className }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} className={className} aria-label={name} onCancel={close}>{children}</dialog>;
}

export function Publishing({ project, blocks, revision, canExport, select, recorded, disabled }) {
  const [mode, setMode] = useState('');
  const [width, setWidth] = useState(1280);
  const [preview, setPreview] = useState(null);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState(null);
  const issues = useMemo(() => checkPortfolio(blocks), [blocks]);
  const close = () => { setMode(''); setPreview(null); setNotice(null); };

  useEffect(() => {
    if (mode !== 'preview') return;
    let active = true;
    portfolioHTML(project.name, blocks)
      .then(html => { if (active) setPreview(html); })
      .catch(err => { if (active) setNotice({ error: true, text: err.message }); });
    return () => { active = false; };
  }, [mode, project.name, blocks]);

  async function publish() {
    setWorking(true);
    setNotice(null);
    let downloaded = false;
    try {
      const html = preview || await portfolioHTML(project.name, blocks);
      downloadHTML(project.name, html);
      downloaded = true;
      const record = await api('/projects/' + project._id + '/exports', 'POST', { revision, format: 'html' });
      recorded(record);
      setNotice({ text: 'HTML download started. Your export is in project history.' });
    } catch (err) {
      setNotice({ error: true, text: downloaded ? 'Download started, but history could not be saved. ' + err.message : err.message });
    } finally {
      setWorking(false);
    }
  }

  const download = <button className="btn" disabled={disabled || working || !canExport || !blocks.length}
    title={!canExport ? 'Wait for your changes to save' : 'Download one self-contained HTML file'} onClick={publish}>
    <Download/>{working ? 'Preparing…' : 'Export HTML'}
  </button>;
  const message = notice && <div className="publish-message" role={notice.error ? 'alert' : 'status'}>
    {notice.text}<button aria-label="Dismiss message" onClick={() => setNotice(null)}><X/></button>
  </div>;
  return <>
    <button className="row" aria-label="Accessibility checks" title="Accessibility checks" disabled={disabled}
      onClick={() => setMode('checks')}><Accessibility/>{issues.length}</button>
    <button className="row" disabled={disabled || !blocks.length} onClick={() => setMode('preview')}><Eye/> Preview</button>
    {download}
    {!mode && message}
    {mode === 'checks' && <Modal className="panel checks" name="Accessibility checks" close={close}>
      <div className="bar"><h2>Accessibility checks</h2><button aria-label="Close" onClick={close}><X/></button></div>
      <p>{issues.length ? 'Select a warning to edit its section.' : 'No issues found in the basic checks for image descriptions, contrast and headings.'}</p>
      {issues.map((issue, index) => <button key={index} className="warning" onClick={() => {
        close();
        select(issue.id);
        requestAnimationFrame(() => {
          const section = document.querySelector('.canvas-block.active');
          section?.focus();
          section?.scrollIntoView({ block: 'center' });
        });
      }}>
        {issue.section && <strong>Section {issue.section} · </strong>}{issue.message}
      </button>)}
    </Modal>}
    {mode === 'preview' && <Modal className="preview-window" name="Portfolio preview" close={close}>
      <div className="preview-bar">
        <button className="row" onClick={close}><ArrowLeft/> Edit</button>
        <div className="devices">
          {sizes.map(([name, pixels, Icon]) => <button key={name} aria-label={name} title={name + ' · ' + pixels + 'px'}
            onClick={() => setWidth(pixels)} aria-pressed={pixels === width}><Icon/><span>{name}</span></button>)}
        </div>
        {download}
      </div>
      {message}
      <div className="preview-stage">
        {preview ? <iframe title="Portfolio" style={{ width }} sandbox="allow-popups allow-popups-to-escape-sandbox"
          srcDoc={preview}/> : !notice && <p role="status">Preparing preview…</p>}
      </div>
    </Modal>}
  </>;
}
