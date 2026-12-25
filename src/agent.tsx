import '@fontsource-variable/momo-trust-sans';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AgentPage } from './pages/agent/AgentPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AgentPage />
  </StrictMode>,
);
