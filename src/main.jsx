import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import { api } from './api.js';
import { Landing } from './Landing.jsx';
import { Auth } from './Auth.jsx';
import { Dashboard } from './Dashboard.jsx';
import './style.css';

const path = location.pathname.replace(/\/$/, '') || '/';
const projectId = path.match(/^\/projects\/([a-f0-9]{24})$/i)?.[1];
const privatePage = path === '/dashboard' || projectId;

function App() {
  const [user, setUser] = useState();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api('/me').then(account => {
      if (['/login', '/register'].includes(path)) location.replace('/dashboard');
      else setUser(account);
    }).catch(error => {
      if (error.status !== 401) setFailed(true);
      else if (privatePage) location.replace('/login?next=' + encodeURIComponent(path));
      else setUser(null);
    });
    function restore(event) {
      if (event.persisted) location.reload();
    }
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);
  if (path === '/') return <Landing user={user}/>;
  if (failed) return <main className="center"><p role="alert">Couldn’t connect to CanvasX.</p>
    <button className="btn" onClick={() => location.reload()}>Try again</button></main>;
  if (user === undefined) return <main className="center" role="status">Loading CanvasX…</main>;
  if (privatePage) return <Dashboard user={user} setUser={setUser} projectId={projectId}/>;
  if (['/login', '/register'].includes(path)) return <Auth register={path === '/register'}/>;
  return <main className="center"><h1>Page not found</h1><a className="btn" href="/">Go home</a></main>;
}

createRoot(document.getElementById('root')).render(<App />);
