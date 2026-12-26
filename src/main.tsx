import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {PWA_UPDATE_EVENT, setPendingPwaReload} from './pwa/PwaUpdateBanner';
import {recordPwaVisit} from './pwa/usePWAInstall';

recordPwaVisit();
if (import.meta.env.PROD) {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      setPendingPwaReload(() => updateSW(true));
      window.dispatchEvent(new Event(PWA_UPDATE_EVENT));
    },
  });
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const reg of regs) {
      void reg.unregister();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
