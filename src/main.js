import './styles/app.css';
import { initErrorMonitor } from './js/error-monitor.js';
import { initApp } from './js/app.js';
import { initPwaControls } from './js/pwa-controls.js';
import { bootFirebaseBridge } from './js/firebase-bridge.js';
import { initVideoAnalysis } from './js/video-analysis.js';

initErrorMonitor();
const appApi = initApp();
initPwaControls({ showToast: appApi && appApi.showToast });
initVideoAnalysis({
  showToast: appApi && appApi.showToast,
  getClubName: appApi && appApi.getClubName,
  getActiveSport: appApi && appApi.getActiveSport
});
bootFirebaseBridge();
