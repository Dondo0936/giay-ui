import '@fontsource-variable/momo-trust-sans';
import '@fontsource-variable/google-sans-code';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CoderPage } from './pages/coder/CoderPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CoderPage />
  </StrictMode>,
);
