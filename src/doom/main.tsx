import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import DoomApp from './DoomApp';
import { profileData } from '../data/profileData';
import './DoomApp.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DoomApp profile={profileData} />
  </StrictMode>,
);
