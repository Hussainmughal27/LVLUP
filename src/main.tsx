import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { applyTheme, getTheme } from './utils/theme';
import { showWallpaperLayer } from './utils/wallpaper';

const theme = getTheme();
applyTheme(theme);
if (theme.wallpaper === 'custom') {
  void showWallpaperLayer(true).then((ok) => {
    // The photo is gone (data cleared): fall back to no wallpaper
    if (!ok) applyTheme({ ...theme, wallpaper: 'none' });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Fade the launch splash out once the first screen has painted.
const splash = document.getElementById('splash');
if (splash) {
  requestAnimationFrame(() =>
    setTimeout(() => {
      splash.classList.add('hide');
      setTimeout(() => splash.remove(), 400);
    }, 250)
  );
}
