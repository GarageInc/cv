import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import WindowsApp from './WindowsApp';
import { profileData } from '../data/profileData';
import './WindowsApp.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WindowsApp profile={profileData} />
  </StrictMode>,
);
