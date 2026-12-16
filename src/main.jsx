import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  return <main className="mx-auto max-w-3xl p-8"><h1 className="text-4xl font-bold">CanvasX</h1><p className="mt-4">The portfolio builder is under development.</p></main>;
}

createRoot(document.getElementById('root')).render(<App />);
