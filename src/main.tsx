import '@fontsource-variable/momo-trust-sans';
import '@fontsource/momo-signature/400.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PricingPage } from './pages/pricing/PricingPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PricingPage />
  </StrictMode>,
);
