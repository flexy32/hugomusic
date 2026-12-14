import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { captureSpotifyRedirect, completeSpotifyLogin } from './services/spotifyAuth';

// Capture the OAuth callback before the first render so the hash route is
// restored and the authorization code is removed from the URL.
const spotifyRedirect = captureSpotifyRedirect();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (spotifyRedirect) {
  void completeSpotifyLogin(spotifyRedirect);
}

const isProd = (import.meta as ImportMeta & { env?: { PROD?: boolean } }).env?.PROD;
if ('serviceWorker' in navigator && isProd) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((registration) => {
      const notify = (worker: ServiceWorker) => {
        window.dispatchEvent(new CustomEvent('hugo-sw-update', { detail: { worker } }));
      };
      if (registration.waiting) notify(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const next = registration.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            notify(next);
          }
        });
      });
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }).catch(() => {});
  });
}