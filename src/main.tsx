import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function ensureMountNode(): HTMLElement {
  const existing = document.getElementById('intro-root');
  if (existing) return existing;
  const created = document.createElement('div');
  created.id = 'intro-root';
  document.body.appendChild(created);
  return created;
}

createRoot(ensureMountNode()).render(
  <StrictMode>
    <App />
  </StrictMode>
);
