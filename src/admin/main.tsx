import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { configureHttpClient } from '../api/http';
import { adminHttp } from './adminApi';
import { AdminApp } from './AdminApp';
import './admin.css';

// Admin pages call the shared API helpers (api/spaces.ts): route them through the admin client
// (admin token only) before the first render.
configureHttpClient(adminHttp);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>
);
