import { registerSW } from 'virtual:pwa-register';

export function initPwaControls({ showToast }) {
  const offlineBanner = document.getElementById('offlineStatusBanner');
  const btnInstallLanding = document.getElementById('btnInstallAppLanding');
  const btnInstallTopbar = document.getElementById('btnInstallAppTopbar');
  const iosInstallModal = document.getElementById('iosInstallModal');
  const btnCloseIosInstallModal = document.getElementById('btnCloseIosInstallModal');
  const btnAckIosInstall = document.getElementById('btnAckIosInstall');

  let deferredPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIosSafari() {
    const ua = String(window.navigator.userAgent || '').toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    return isIos && isSafari;
  }

  function syncOfflineBanner() {
    if (!offlineBanner) return;
    const isOffline = window.navigator && window.navigator.onLine === false;
    offlineBanner.classList.toggle('is-hidden', !isOffline);
  }

  function updateInstallButtonsVisibility() {
    const standalone = isStandaloneMode();
    const canOffer = !standalone && (Boolean(deferredPrompt) || isIosSafari());
    if (btnInstallLanding) {
      btnInstallLanding.classList.toggle('is-hidden', !canOffer);
    }
    if (btnInstallTopbar) {
      btnInstallTopbar.classList.toggle('is-hidden', !canOffer);
    }
  }

  function openIosModal() {
    if (iosInstallModal) {
      iosInstallModal.classList.add('open');
    }
  }

  function closeIosModal() {
    if (iosInstallModal) {
      iosInstallModal.classList.remove('open');
    }
  }

  async function triggerInstall() {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        updateInstallButtonsVisibility();
        if (choice && choice.outcome === 'accepted' && showToast) {
          showToast('Táctika instalada en tu dispositivo');
        }
      } catch {
        deferredPrompt = null;
        updateInstallButtonsVisibility();
      }
      return;
    }

    if (isIosSafari()) {
      openIosModal();
      return;
    }

    if (showToast) {
      showToast('Podés instalar Táctika desde el menú de tu navegador');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    updateInstallButtonsVisibility();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    updateInstallButtonsVisibility();
    if (showToast) {
      showToast('App instalada · Ya podés abrirla sin conexión');
    }
  });

  window.addEventListener('online', () => {
    syncOfflineBanner();
    if (showToast) {
      showToast('Conexión restablecida');
    }
  });

  window.addEventListener('offline', () => {
    syncOfflineBanner();
    if (showToast) {
      showToast('Sin señal · Modo local activo');
    }
  });

  if (btnInstallLanding) {
    btnInstallLanding.addEventListener('click', triggerInstall);
  }
  if (btnInstallTopbar) {
    btnInstallTopbar.addEventListener('click', triggerInstall);
  }
  if (btnCloseIosInstallModal) {
    btnCloseIosInstallModal.addEventListener('click', closeIosModal);
  }
  if (btnAckIosInstall) {
    btnAckIosInstall.addEventListener('click', closeIosModal);
  }
  if (iosInstallModal) {
    iosInstallModal.addEventListener('click', (e) => {
      if (e.target === iosInstallModal) {
        closeIosModal();
      }
    });
  }

  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        if (showToast) {
          showToast('Pizarra lista para trabajar sin conexión en cancha');
        }
      },
      onNeedRefresh() {
        // autoUpdate handles activation seamlessly
      }
    });
  } catch {
    // ignore SW registration failure in unsupported embedded contexts
  }

  syncOfflineBanner();
  updateInstallButtonsVisibility();
}
