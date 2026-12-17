import './styles/app.css';
import { initApp } from './js/app.js';
import { initPwaControls } from './js/pwa-controls.js';
import { bootFirebaseBridge } from './js/firebase-bridge.js';

const appApi = initApp();
initPwaControls({ showToast: appApi && appApi.showToast });
bootFirebaseBridge();
