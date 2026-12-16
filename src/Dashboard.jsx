import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, FileText, LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
const Editor = lazy(() => import('./editor/Editor.jsx').then(module => ({ default: module.Editor })));
import { Brand } from './Brand.jsx';
import { api } from './api.js';

const date = value => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const pathFor = project => '/projects/' + project._id;
const labels = { create: 'New project', rename: 'Rename project', delete: 'Delete project', profile: 'Edit profile' };

function EditDialog({ action, project, user, close, saved }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { ref.current.showModal(); }, []);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      let result;
      if (action === 'profile') result = await api('/me', 'PATCH', fields);
      if (action === 'create') result = await api('/projects', 'POST', fields);
      if (action === 'rename') result = await api(pathFor(project), 'PATCH', { ...fields, revision: project.revision });
      if (action === 'delete') await api(pathFor(project), 'DELETE');
      saved(action, result);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <dialog className="panel" ref={ref} aria-labelledby="dialog-title"
    onCancel={event => busy ? event.preventDefault() : close()}>
    <form className="stack" onSubmit={submit}>
      <div className="bar"><h2 id="dialog-title">{labels[action]}</h2>
        <button type="button" aria-label="Close" disabled={busy} onClick={close}><X/></button></div>
      {action === 'delete' ? <p>Delete “{project.name}” and its export history? This cannot be undone.</p>
        : action === 'profile' ? <>
          <label>Display name<input name="displayName" defaultValue={user.displayName} required maxLength={100} pattern=".*\S.*"/></label>
          <label>Bio<textarea name="bio" rows={4} maxLength={2000} defaultValue={user.bio}/></label>
        </> : <label>Project name<input name="name" defaultValue={project?.name} required maxLength={100} pattern=".*\S.*" placeholder="My academic portfolio"/></label>}
      {error && <p role="alert">{error}</p>}
      <div className="row justify-end">
        <button type="button" className="btn secondary" disabled={busy} onClick={close}>Cancel</button>
        <button disabled={busy} className={action === 'delete' ? 'btn danger' : 'btn'}>
          {busy ? 'Please wait…' : action === 'delete' ? 'Delete project' : action === 'create' ? 'Create project' : 'Save changes'}
        </button>
      </div>
    </form>
  </dialog>;
}

function ProjectCard({ project, edit, recent }) {
  const types = project.preview ?? project.document.blocks.slice(0, 4).map(block => block.type);
  return <article className="panel project">
    <a href={pathFor(project)} className="thumbnail" aria-label={'Open ' + project.name}>
      <div><strong>{project.name}</strong>{types.length ? types.map((name, index) =>
        <small key={index}>{name}</small>) : <small>Blank portfolio</small>}</div>
    </a>
    <div className="p-5 stack">
      <div className="bar"><h3><a href={pathFor(project)}>{project.name}</a></h3>
        <div className="row">
          <button aria-label={'Rename ' + project.name} onClick={() => edit('rename', project)}><Pencil/></button>
          <button aria-label={'Delete ' + project.name} onClick={() => edit('delete', project)}><Trash2/></button>
        </div>
      </div>
      <small>Edited {date(project.updatedAt)}<br/>Created {date(project.createdAt)}</small>
      <a className="link row" href={pathFor(project)}>{recent ? 'Continue editing' : 'Open project'} <ArrowRight/></a>
    </div>
  </article>;
}

function History({ projects, exports }) {
  const names = new Map(projects.map(item => [item._id, item.name]));
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  async function download(id) {
    setError('');
    setPending(id);
    try {
      const { portfolioHTML, downloadHTML } = await import('./editor/export.jsx');
      const snapshot = await api('/exports/' + id + '/snapshot');
      downloadHTML(snapshot.name, await portfolioHTML(snapshot.name, snapshot.document.blocks));
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(null);
    }
  }
  return <section className="panel p-6 stack">
    <h2>Export history</h2>
    {error && <p role="alert">{error}</p>}
    {!exports.length && <p>When you export a portfolio, its history will appear here.</p>}
    {exports.map(item => <div key={item._id} className="bar history">
      <strong>{names.get(item.project) || 'Deleted project'}</strong>
      <span>{item.format.toUpperCase()} · Revision {item.revision}</span><small>{date(item.createdAt)}</small>
      {item.downloadable && <button className="link row" disabled={!!pending} onClick={() => download(item._id)}>
        <Download/>{pending === item._id ? 'Preparing…' : 'Download HTML'}
      </button>}
    </div>)}
  </section>;
}

export function Dashboard({ user, setUser, projectId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  const edit = (action, project) => setDialog({ action, project });
  useEffect(() => {
    const controller = new AbortController();
    const get = path => api(path, 'GET', undefined, controller.signal);
    const path = projectId ? '/projects/' + projectId : '';
    Promise.all([get(path || '/projects'), get(path + '/exports')])
      .then(([items, exports]) => setData({ projects: projectId ? [items] : items, exports }))
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [projectId, attempt]);

  function saved(action, result) {
    setDialog(null);
    if (action === 'profile') {
      setUser(result);
      setNotice('Profile saved.');
    } else {
      setNotice({ create: 'Project created.', rename: 'Project renamed.', delete: 'Project deleted.' }[action]);
      setData(null);
      setAttempt(value => value + 1);
    }
  }
  async function logout() {
    try {
      await api('/auth/logout', 'POST');
      location.replace('/');
    } catch (err) { setError(err.message); }
  }
  const current = data?.projects[0];
  if (projectId && current && !error) return <>
    <Suspense fallback={<p role="status">Loading editor…</p>}>
      <Editor project={current} rename={revision => edit('rename', { ...current, revision })}
        recorded={record => setData(previous => ({ ...previous, exports: [record, ...previous.exports] }))}>
        <History {...data}/>
      </Editor>
    </Suspense>
    {dialog && <EditDialog {...dialog} user={user} close={() => setDialog(null)} saved={saved}/>}
  </>;
  return <div className="workspace">
    <header className="wrap bar"><Brand/><div className="row">
      <a href="/dashboard">Dashboard</a>
      <button className="row" onClick={logout}><LogOut/> Log out</button>
    </div></header>
    <main className="wrap stack">
      {notice && <p role="status">{notice}</p>}
      {error ? <div className="panel p-6 stack"><p role="alert">{error}</p>
        <button className="link" onClick={() => location.reload()}>Reload</button></div>
        : !data ? <p role="status">Loading your workspace…</p>
        : <>
            <section className="profile bar panel">
              <div><h1>{user.displayName}</h1><p>{user.email}</p><p className="whitespace-pre-line">{user.bio}</p>
                <button className="link row mt-3" onClick={() => edit('profile')}><Pencil/> Edit profile</button>
              </div>
              <div className="row stats">
                <span><FileText/> Projects <strong>{data.projects.length}</strong></span>
                <span><Download/> Exports <strong>{data.exports.length}</strong></span>
              </div>
            </section>
            <div className="bar"><h2>My projects</h2><button className="btn" onClick={() => edit('create')}><Plus/> New project</button></div>
            {!current ? <section className="panel text-center p-10">
              <h3>No projects yet</h3><p>Choose New project to start your first portfolio.</p>
            </section> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.projects.map((project, index) => <ProjectCard key={project._id} project={project} edit={edit} recent={index === 0}/>)}
            </div>}
          <History {...data}/>
        </>}
    </main>
    {dialog && <EditDialog {...dialog} user={user} close={() => setDialog(null)} saved={saved}/>}
  </div>;
}
