// Lightweight zero-UI runtime error monitor for production diagnostics.
// Stores the last 20 errors safely in memory and optionally forwards payloads
// to Sentry only when VITE_SENTRY_DSN is configured at build time.

const MAX_BUFFERED_ERRORS = 20;
const errorBuffer = [];

function parseSentryEndpoint(dsn) {
  try {
    const url = new URL(dsn);
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, '').split('/')[0];
    if (!publicKey || !projectId) return null;
    return {
      envelopeUrl: `${url.protocol}//${url.host}/api/${projectId}/store/`,
      authHeader: `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=tactika-web/1.0`
    };
  } catch {
    return null;
  }
}

function recordError(kind, message, stack = '') {
  const entry = {
    kind,
    message: String(message || 'Error desconocido').slice(0, 400),
    stack: String(stack || '').slice(0, 1600),
    ts: new Date().toISOString(),
    url: typeof window !== 'undefined' ? window.location.pathname : ''
  };
  errorBuffer.push(entry);
  if (errorBuffer.length > MAX_BUFFERED_ERRORS) errorBuffer.shift();
  return entry;
}

export function initErrorMonitor() {
  if (typeof window === 'undefined' || window.__tactikaErrorMonitorReady) return;
  window.__tactikaErrorMonitorReady = true;

  const dsn = (import.meta.env?.VITE_SENTRY_DSN || '').trim();
  const sentry = dsn ? parseSentryEndpoint(dsn) : null;

  const sendToSentry = (entry) => {
    if (!sentry || !navigator.onLine) return;
    const payload = JSON.stringify({
      platform: 'javascript',
      level: 'error',
      timestamp: entry.ts,
      message: `[${entry.kind}] ${entry.message}`,
      tags: { app: 'tactika', path: entry.url },
      extra: entry.stack ? { stack: entry.stack } : undefined
    });
    fetch(`${sentry.envelopeUrl}?sentry_key=${encodeURIComponent(new URL(dsn).username)}&sentry_version=7`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  };

  window.addEventListener('error', (event) => {
    const msg = event?.error?.message || event?.message || '';
    // Ignore benign cross-origin script noise and ResizeObserver loop notices
    if (!msg || /ResizeObserver loop/i.test(msg)) return;
    const entry = recordError('runtime', msg, event?.error?.stack || '');
    sendToSentry(entry);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    const msg = reason instanceof Error ? reason.message : String(reason || '');
    if (!msg || /AbortError/i.test(msg)) return;
    const entry = recordError('promise', msg, reason instanceof Error ? reason.stack : '');
    sendToSentry(entry);
  });
}

export function getRecentErrors() {
  return errorBuffer.slice();
}
