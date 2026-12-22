import { getLang } from './i18n.js';

export function createAssistantHelper(deps) {
  const { getContext, showToast } = deps;

  const backdrop = document.getElementById('assistantBackdrop');
  const drawer = document.getElementById('assistantDrawer');
  const btnClose = document.getElementById('btnCloseAssistant');
  const btnReset = document.getElementById('btnResetAssistant');
  const contextLabel = document.getElementById('assistantContextLine');
  const messagesEl = document.getElementById('assistantMessages');
  const quickPromptsEl = document.getElementById('assistantQuickPrompts');
  const form = document.getElementById('assistantForm');
  const input = document.getElementById('assistantInput');
  const btnSend = document.getElementById('btnSendAssistant');

  if (!backdrop || !drawer || !messagesEl || !form || !input || !btnSend) {
    return {
      open: function () {},
      close: function () {},
      refreshContext: function () {}
    };
  }

  const QUICK_PROMPTS_BY_LANG = {
    es: [
      '¿Cómo armo una jugada paso a paso?',
      '¿Cómo cargo titulares y descargo la formación?',
      'Sugerime una variante táctica para mi deporte actual',
      '¿Cómo presento en vivo o descargo en audio y PDF?'
    ],
    en: [
      'How do I build a play step by step?',
      'How do I set starters and export the lineup card?',
      'Suggest a tactical variation for my current sport',
      'How do I present live or export audio and PDF?'
    ]
  };

  const history = [];
  let isStreaming = false;
  let activeAbortController = null;

  function isEn() {
    return getLang() === 'en';
  }

  function updateContextLine() {
    if (!contextLabel || typeof getContext !== 'function') return;
    const ctx = getContext() || {};
    const en = isEn();
    if (ctx.view === 'landing') {
      contextLabel.textContent = en
        ? 'Home · Questions about plans, sports, and general usage'
        : 'Portada · Consultas sobre planes, deportes y uso general';
      return;
    }
    const parts = [];
    if (ctx.sportLabel) parts.push(ctx.sportLabel);
    if (ctx.modeLabel) parts.push(ctx.modeLabel);
    if (ctx.phaseLabel) parts.push(en ? (ctx.phase === 'defense' ? 'Defense' : 'Attack') : ctx.phaseLabel);
    if (ctx.playName) parts.push(ctx.playName);
    contextLabel.textContent =
      parts.length > 0 ? parts.join(' · ') : en ? 'Interactive board' : 'Pizarra interactiva';
  }

  function appendInlineSegments(parent, text) {
    const str = String(text || '');
    const regex = /\*\*([^*]+)\*\*/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(str.slice(lastIndex, match.index)));
      }
      const strong = document.createElement('strong');
      strong.textContent = match[1];
      parent.appendChild(strong);
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < str.length) {
      parent.appendChild(document.createTextNode(str.slice(lastIndex)));
    }
  }

  function renderFormattedMessage(container, text) {
    container.innerHTML = '';
    const raw = String(text || '').replace(/\r/g, '');
    if (!raw.trim()) {
      const thinking = document.createElement('span');
      thinking.className = 'assistant-typing';
      thinking.textContent = isEn() ? 'Writing answer...' : 'Escribiendo respuesta...';
      container.appendChild(thinking);
      return;
    }

    const lines = raw.split('\n');
    let activeList = null;
    let activeListType = '';

    function flushList() {
      if (activeList) {
        container.appendChild(activeList);
        activeList = null;
        activeListType = '';
      }
    }

    lines.forEach(function (line) {
      const trimmed = line.trim();
      if (!trimmed) {
        flushList();
        return;
      }

      const ulMatch = /^[-*•]\s+(.*)$/.exec(trimmed);
      const olMatch = /^\d+[.)]\s+(.*)$/.exec(trimmed);

      if (ulMatch) {
        if (activeListType !== 'ul') {
          flushList();
          activeList = document.createElement('ul');
          activeList.className = 'assistant-list';
          activeListType = 'ul';
        }
        const li = document.createElement('li');
        appendInlineSegments(li, ulMatch[1]);
        activeList.appendChild(li);
        return;
      }

      if (olMatch) {
        if (activeListType !== 'ol') {
          flushList();
          activeList = document.createElement('ol');
          activeList.className = 'assistant-list is-ordered';
          activeListType = 'ol';
        }
        const li = document.createElement('li');
        appendInlineSegments(li, olMatch[1]);
        activeList.appendChild(li);
        return;
      }

      flushList();

      const headingMatch = /^#{1,3}\s+(.*)$/.exec(trimmed);
      if (headingMatch) {
        const h = document.createElement('div');
        h.className = 'assistant-msg-heading';
        appendInlineSegments(h, headingMatch[1]);
        container.appendChild(h);
        return;
      }

      const p = document.createElement('p');
      p.className = 'assistant-msg-para';
      appendInlineSegments(p, trimmed);
      container.appendChild(p);
    });

    flushList();
  }

  function renderQuickPrompts() {
    if (!quickPromptsEl) return;
    quickPromptsEl.innerHTML = '';
    const show = history.length === 0;
    quickPromptsEl.classList.toggle('is-hidden', !show);
    if (!show) return;

    const prompts = isEn() ? QUICK_PROMPTS_BY_LANG.en : QUICK_PROMPTS_BY_LANG.es;
    prompts.forEach(function (promptText) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'assistant-quick-btn';
      btn.textContent = promptText;
      btn.addEventListener('click', function () {
        if (isStreaming) return;
        sendQuestion(promptText);
      });
      quickPromptsEl.appendChild(btn);
    });
  }

  function renderEmptyIntro() {
    messagesEl.innerHTML = '';
    const intro = document.createElement('div');
    intro.className = 'assistant-welcome';

    const title = document.createElement('div');
    title.className = 'assistant-welcome-title';
    title.textContent = isEn() ? 'How can I help you?' : '¿En qué te puedo ayudar?';

    intro.appendChild(title);
    messagesEl.appendChild(intro);
  }

  function appendMessageBubble(role, text, isError) {
    const welcome = messagesEl.querySelector('.assistant-welcome');
    if (welcome) welcome.remove();

    const row = document.createElement('div');
    row.className = 'assistant-msg-row ' + (role === 'user' ? 'is-user' : 'is-assistant');

    const bubble = document.createElement('div');
    bubble.className =
      'assistant-bubble ' +
      (role === 'user' ? 'is-user' : 'is-assistant') +
      (isError ? ' is-error' : '');

    if (role === 'user') {
      bubble.textContent = text;
    } else {
      renderFormattedMessage(bubble, text);
    }

    row.appendChild(bubble);
    messagesEl.appendChild(row);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
  }

  function setBusyState(busy) {
    isStreaming = busy;
    btnSend.disabled = busy;
    btnSend.textContent = busy ? 'Respondiendo...' : 'Enviar';
    if (btnReset) btnReset.disabled = false;
  }

  async function sendQuestion(rawText) {
    const text = String(rawText || '').trim();
    if (!text || isStreaming) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (typeof showToast === 'function') {
        showToast('Necesitás conexión a internet para consultar al asistente');
      }
      return;
    }

    input.value = '';
    input.style.height = '';
    history.push({ role: 'user', text: text });
    renderQuickPrompts();
    appendMessageBubble('user', text, false);

    const assistantEntry = { role: 'assistant', text: '' };
    history.push(assistantEntry);
    const assistantBubble = appendMessageBubble('assistant', '', false);

    setBusyState(true);
    activeAbortController = new AbortController();
    let didTimeout = false;
    let idleTimer = null;

    function resetIdleTimer() {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(function () {
        didTimeout = true;
        if (activeAbortController) activeAbortController.abort();
      }, 22000);
    }

    function clearIdleTimer() {
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
    }

    function processSseEvent(rawEvent) {
      const lines = rawEvent.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line.startsWith('data:')) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;
        try {
          const payload = JSON.parse(jsonStr);
          if (payload.type === 'delta' && typeof payload.text === 'string') {
            assistantEntry.text += payload.text;
            renderFormattedMessage(assistantBubble, assistantEntry.text);
            messagesEl.scrollTop = messagesEl.scrollHeight;
          } else if (payload.type === 'error' && typeof payload.error === 'string') {
            streamError = payload.error;
          }
        } catch {
          // ignore malformed chunk
        }
      }
    }

    let streamError = '';

    try {
      resetIdleTimer();
      const ctx = typeof getContext === 'function' ? getContext() : {};
      const resp = await fetch('/api/assistant/chat', {
        method: 'POST',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        signal: activeAbortController.signal,
        body: JSON.stringify({
          messages: history.slice(0, -1),
          context: {
            lang: getLang(),
            view: ctx.view || 'workspace',
            sport: ctx.sportLabel || ctx.sport || '',
            mode: ctx.modeLabel || ctx.mode || '',
            phase: ctx.phase || '',
            playName: ctx.playName || '',
            stepsCount: ctx.stepsCount || 0,
            activeTab: ctx.activeTab || '',
            planLabel: ctx.planLabel || ''
          }
        })
      });

      if (!resp.ok) {
        clearIdleTimer();
        let errMsg = isEn()
          ? resp.status === 404
            ? 'The AI assistant requires the active Táctika server and is unavailable in a static copy.'
            : 'Could not connect to the assistant right now.'
          : resp.status === 404
            ? 'El asistente de IA requiere el servidor activo de Táctika y no está disponible en una copia estática.'
            : 'No se pudo conectar con el asistente en este momento.';
        try {
          const errJson = await resp.json();
          if (errJson && typeof errJson.error === 'string' && errJson.error.trim()) {
            errMsg = errJson.error.trim();
          }
        } catch {
          // keep fallback message
        }
        history.pop();
        assistantBubble.classList.add('is-error');
        assistantBubble.textContent = errMsg;
        return;
      }

      if (!resp.body || typeof resp.body.getReader !== 'function') {
        clearIdleTimer();
        history.pop();
        assistantBubble.classList.add('is-error');
        assistantBubble.textContent = 'El navegador no soporta lectura en tiempo real de la respuesta.';
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        resetIdleTimer();
        buffer += decoder.decode(chunk.value, { stream: true });

        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() || '';
        for (let i = 0; i < parts.length; i++) {
          processSseEvent(parts[i]);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        processSseEvent(buffer);
      }

      clearIdleTimer();

      if (streamError) {
        if (!assistantEntry.text.trim()) {
          history.pop();
          assistantBubble.classList.add('is-error');
          assistantBubble.textContent = streamError;
        } else {
          const warn = document.createElement('p');
          warn.className = 'assistant-msg-para';
          warn.textContent = streamError;
          assistantBubble.appendChild(warn);
        }
      } else if (!assistantEntry.text.trim()) {
        history.pop();
        assistantBubble.classList.add('is-error');
        assistantBubble.textContent = 'No recibimos respuesta del asistente. Intentá reformular tu consulta.';
      }
    } catch (err) {
      clearIdleTimer();
      if (didTimeout) {
        if (!assistantEntry.text.trim()) {
          history.pop();
          assistantBubble.classList.add('is-error');
          assistantBubble.textContent = 'El asistente tardó demasiado en responder. Probá enviar la consulta de nuevo.';
        } else {
          const warn = document.createElement('p');
          warn.className = 'assistant-msg-para';
          warn.textContent = 'La conexión se interrumpió antes de terminar. Podés volver a consultar.';
          assistantBubble.appendChild(warn);
        }
        return;
      }
      if (err && err.name === 'AbortError') {
        return;
      }
      history.pop();
      assistantBubble.classList.add('is-error');
      assistantBubble.textContent = 'Error de conexión al consultar al asistente.';
    } finally {
      clearIdleTimer();
      activeAbortController = null;
      setBusyState(false);
    }
  }

  function resetConversation() {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    setBusyState(false);
    history.length = 0;
    renderEmptyIntro();
    renderQuickPrompts();
    input.focus();
  }

  function open(prefillPrompt) {
    updateContextLine();
    if (history.length === 0) {
      renderEmptyIntro();
      renderQuickPrompts();
    }
    backdrop.classList.add('open');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    if (typeof prefillPrompt === 'string' && prefillPrompt.trim()) {
      input.value = prefillPrompt.trim();
    }
    setTimeout(function () {
      input.focus();
    }, 40);
  }

  function close() {
    backdrop.classList.remove('open');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    sendQuestion(input.value);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input.value);
    }
  });

  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(120, input.scrollHeight) + 'px';
  });

  if (btnClose) {
    btnClose.addEventListener('click', close);
  }
  backdrop.addEventListener('click', close);
  if (btnReset) {
    btnReset.addEventListener('click', resetConversation);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      close();
    }
  });

  window.addEventListener('tactika:lang-change', function () {
    updateContextLine();
    if (history.length === 0) {
      renderEmptyIntro();
      renderQuickPrompts();
    }
  });

  renderEmptyIntro();
  renderQuickPrompts();

  return {
    open,
    close,
    refreshContext: updateContextLine
  };
}
