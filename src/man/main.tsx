import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ManApp from './ManApp';
import { profileData } from '../data/profileData';
import './ManApp.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ManApp profile={profileData} />
  </StrictMode>,
);
