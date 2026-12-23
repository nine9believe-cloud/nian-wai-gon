import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { unlockAudio } from './lib/audio';
import { boot } from './lib/store';
import './styles.css';

unlockAudio();
boot();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
