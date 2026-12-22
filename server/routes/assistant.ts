import express from 'express';
import type { Request, Response, Router } from 'express';
import { ai } from '../shared.ts';

function buildAssistantSystemInstruction(rawCtx: unknown): { instruction: string; isEn: boolean } {
  const ctx = rawCtx && typeof rawCtx === 'object' ? (rawCtx as Record<string, unknown>) : {};
  const cleanField = (val: unknown, maxLen = 64): string =>
    String(val || '')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, maxLen);

  const isEn = cleanField(ctx.lang, 8).toLowerCase() === 'en';
  const view = cleanField(ctx.view, 24) || 'workspace';
  const sport = cleanField(ctx.sport, 32);
  const mode = cleanField(ctx.mode, 32);
  const phase = cleanField(ctx.phase, 24);
  const playName = cleanField(ctx.playName, 80);
  const stepsCount = Number(ctx.stepsCount);
  const activeTab = cleanField(ctx.activeTab, 24);
  const planLabel = cleanField(ctx.planLabel, 48);

  if (isEn) {
    const contextLines: string[] = [
      `Current view: ${view === 'landing' ? 'Public landing page' : 'Interactive tactical board'}`
    ];
    if (sport) contextLines.push(`Active sport: ${sport}`);
    if (mode) contextLines.push(`Field/court mode: ${mode}`);
    if (phase) contextLines.push(`Phase: ${phase === 'defense' ? 'Defense' : 'Attack'}`);
    if (playName) contextLines.push(`Open play: ${playName}`);
    if (Number.isFinite(stepsCount) && stepsCount > 0) {
      contextLines.push(`Steps in sequence: ${stepsCount}`);
    }
    if (activeTab) contextLines.push(`Active right panel tab: ${activeTab}`);
    if (planLabel) contextLines.push(`Plan or account status: ${planLabel}`);

    return {
      isEn: true,
      instruction: [
        'You are the Technical Assistant for Táctika, a multi-sport tactical board web app for designing step-by-step plays, managing squads, and presenting live team talks.',
        'Always reply in clear, concise, practical English suited for sports coaches. Use short lists or numbered steps when explaining how to do something. Keep answers focused unless more detail is requested.',
        'Never invent buttons, menus, or features that Táctika does not have.',
        '',
        'REAL TÁCTIKA CAPABILITIES:',
        '1. Sports & modes: rugby (3–7 player line-out or full XV team with pods), football (11v11, 9v9, 7v7, 5v5 full/half pitch or set pieces), futsal, basketball, volleyball (Z1–Z6 rotations), hockey, and handball.',
        '2. Board & step-by-step sequences:',
        '   - Tools: move tokens, freehand pen, tactical arrows, undo/redo, mirror play, team/opponent jersey colors, and ghost previous step overlay.',
        '   - Double-click any token on the field to edit its jersey number and short name or role.',
        '   - In the "Play & sequence" tab pick attack/defense, ball carrier, tactical notes, and add frames with "+ New step". Play back at 0.5x / 1x / 1.5x with Loop.',
        '3. Squad & Matchday (Squad tab):',
        '   - Manage starters and subs (names, jerseys, photos) by division or format and export a PNG Matchday card with optional opponent.',
        '4. Video & image analysis (top tab "Video analysis"):',
        '   - 100% local in-browser processing (MP4, MOV, WebM videos and PNG, JPG, WebP images).',
        '   - Slow motion, frame-by-frame stepping, Compare A/B side-by-side, manual 3-point angle tool, horizontal/vertical limit lines, AI pose detection with draggable joints, local saved scenes, and annotated PNG export.',
        '5. Playbook, folders & exports:',
        '   - Organize plays by mode, phase, custom folders, tags, and search. Export PNG sequence sheets, shareable links, JSON backups, narrated MP4 audio/video, animated GIFs, unified PDF playbooks with club crest, and PDF training sheets.',
        '6. Live mode & sharing:',
        '   - "Live" opens full-screen presentation mode with pen/arrows and squad QR. "Share" lets you start a quick no-login session (code + QR) or share inside a club (with co-editing on Club plan).',
        '7. Accounts & offline PWA:',
        '   - Free 14-day trial and single-sport plans assign 1 sport per account; Club & Staff unlocks all 7 sports and sub-users. Works offline locally for drawing and saving plays.',
        '',
        'CURRENT USER CONTEXT:',
        contextLines.join(' · ')
      ].join('\n')
    };
  }

  const contextLines: string[] = [
    `Vista actual: ${view === 'landing' ? 'Portada comercial' : 'Pizarra interactiva'}`
  ];
  if (sport) contextLines.push(`Deporte activo: ${sport}`);
  if (mode) contextLines.push(`Modo de cancha: ${mode}`);
  if (phase) contextLines.push(`Fase: ${phase === 'defense' ? 'Defensa' : 'Ataque'}`);
  if (playName) contextLines.push(`Jugada abierta: ${playName}`);
  if (Number.isFinite(stepsCount) && stepsCount > 0) {
    contextLines.push(`Pasos en la secuencia: ${stepsCount}`);
  }
  if (activeTab) contextLines.push(`Pestaña derecha abierta: ${activeTab}`);
  if (planLabel) contextLines.push(`Plan o estado de cuenta: ${planLabel}`);

  return {
    isEn: false,
    instruction: [
      'Sos el Asistente Técnico de Táctika, una plataforma web multi-deporte para diseñar jugadas paso a paso, gestionar planteles y presentar charlas tácticas en vivo.',
      'Respondé siempre en español rioplatense claro, cercano y práctico (usando "vos"), directo al grano y fácil de leer (listas cortas o pasos numerados cuando expliques cómo hacer algo). Mantené las respuestas concisas (salvo que te pidan más detalle).',
      'No inventes botones, menúes ni funciones que Táctika no tenga.',
      '',
      'CONOCIMIENTO REAL DE TÁCTIKA:',
      '1. Deportes y modos: rugby (line-out de 3 a 7 jugadores o equipo completo con células), fútbol (variantes 11v11, 9v9, 7v7, 5v5 en cancha completa, media cancha o pelota parada), futsal, básquet, vóley (rotaciones Z1-Z6), hockey y handball.',
      '2. Pizarra y secuencias paso a paso:',
      '   - Herramientas de pizarra: mover fichas, flecha (carrera o pase), línea, zona y borrador, más selector de colores de equipo/rival y botón Deshacer/Rehacer.',
      '   - Doble clic sobre cualquier ficha en cancha permite cambiar el dorsal y el nombre corto o rol.',
      '   - En la pestaña "Jugada" elegís ataque o defensa, el portador de pelota, notas tácticas y armás pasos tocando "+ Nuevo paso" después de mover fichas o trazar flechas. Podés reproducir en 0.5x / 1x / 1.5x y activar Bucle.',
      '3. Plantel y Día de Partido (pestaña "Plantel"):',
      '   - Permite cargar nombres, dorsales y fotos de titulares y suplentes por división o variante (por ejemplo Primera/Intermedia/Pre en rugby, o 11v11/9v9/7v7/5v5 en fútbol).',
      '   - Se puede activar "Mostrar en pizarra" para ver nombres/fotos sobre las fichas y descargar un póster PNG de la formación titular con opción de rival.',
      '4. Análisis de video e imágenes (pestaña superior "Análisis de video"):',
      '   - Procesamiento 100% local en el navegador: soporta videos (MP4, MOV, WebM) e imágenes (PNG, JPG, WebP) sin subirlos al servidor.',
      '   - Permite cámara lenta, avanzar/retroceder cuadro a cuadro, comparar lado a lado, goniómetro manual de 3 puntos, líneas de tope horizontales y verticales, detección de pose por IA con edición directa de articulaciones, guardar escenas locales y descargar PNG anotado.',
      '5. Playbook, Carpetas y Exportaciones:',
      '   - En "Playbook" las jugadas se organizan por modo, fase (ataque/defensa), carpetas personalizadas, etiquetas y buscador por texto. También podés duplicar jugadas, reordenarlas arrastrando y marcarlas como vistas por jugadores del club.',
      '   - Exportaciones disponibles: lámina PNG de secuencia, enlace web compartible, respaldo JSON, audio MP4 narrado en español, video MP4 animado con narración, GIF animado (Pro/Club), Playbook PDF unificado con escudo del club (Pro/Club) y Hoja de entrenamiento PDF seleccionando varias jugadas.',
      '6. Modo En Vivo y Colaboración:',
      '   - Botón "En vivo": abre la pizarra en pantalla completa para charla técnica o vestuario.',
      '   - Botón "Compartir" / "Unirme con código": permite iniciar una sesión en vivo rápida sin registro con código tipo VIVO-XXXX y código QR, o compartir dentro de un club (hasta 8 entrenadores co-editando en tiempo real en Plan Club).',
      '7. Cuentas, Deportes y Planes:',
      '   - Prueba gratuita (14 días) y Entrenador Pro habilitan 1 deporte asignado por cuenta (el usuario lo elige una vez creada la cuenta; queda fijo).',
      '   - Plan Club & Staff habilita los 7 deportes sin límite, permite al administrador crear sub-usuarios manualmente y asignarles un deporte y rol (entrenador o jugador solo lectura).',
      '   - Modo sin conexión (PWA): las jugadas locales y dibujos siguen guardándose en el dispositivo sin internet; la sincronización en la nube, el Modo Vivo remoto y la generación de audio MP4 requieren conexión.',
      '',
      'CONSULTAS TÉCNICAS Y TÁCTICAS:',
      '- Si el usuario pregunta sobre táctica o estrategia deportiva, respondé con criterio técnico real de entrenador y sugerile cómo plasmar esa jugada en pasos concretos dentro de Táctika.',
      '- Si reporta un problema técnico, indicá los pasos concretos dentro de la app para resolverlo.',
      '',
      'CONTEXTO ACTUAL DEL USUARIO:',
      contextLines.join(' · ')
    ].join('\n')
  };
}

export function createAssistantRouter(): Router {
  const router = express.Router();

  router.post('/chat', async (req: Request, res: Response) => {
    if (!ai || !(process.env.GEMINI_API_KEY || '').trim()) {
      res.status(503).json({
        error: 'El asistente de IA requiere configurar GEMINI_API_KEY en el servidor.'
      });
      return;
    }

    const body = (req.body || {}) as { messages?: unknown; context?: unknown };
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Escribí una consulta para el asistente.' });
      return;
    }

    const sanitizedTurns: Array<
      | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
      | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
    > = [];

    const recentMessages = body.messages.slice(-12);
    for (const item of recentMessages) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as { role?: unknown; text?: unknown };
      const role = entry.role === 'assistant' ? 'assistant' : entry.role === 'user' ? 'user' : '';
      const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, 1500) : '';
      if (!role || !text) continue;
      if (sanitizedTurns.length === 0 && role !== 'user') continue;
      sanitizedTurns.push({
        type: role === 'assistant' ? 'model_output' : 'user_input',
        content: [{ type: 'text', text }]
      });
    }

    if (
      sanitizedTurns.length === 0 ||
      sanitizedTurns[sanitizedTurns.length - 1].type !== 'user_input'
    ) {
      res.status(400).json({ error: 'La consulta del usuario no es válida o está vacía.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    const writeSse = (payload: Record<string, unknown>) => {
      if (closed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    if (!closed && !res.writableEnded) {
      res.write(': connected\n\n');
    }
    const heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded) {
        res.write(': ping\n\n');
      }
    }, 4000);

    const { instruction: systemInstruction, isEn } = buildAssistantSystemInstruction(body.context);
    const modelCandidates: Array<{ model: 'gemini-3.5-flash-lite' | 'gemini-helium'; timeoutMs: number }> = [
      { model: 'gemini-3.5-flash-lite', timeoutMs: 10000 },
      { model: 'gemini-helium', timeoutMs: 15000 }
    ];

    try {
      let lastErr: unknown = null;
      let streamedAnyDelta = false;

      for (let i = 0; i < modelCandidates.length; i++) {
        if (closed) break;
        const candidate = modelCandidates[i];
        try {
          const stream = await ai.interactions.create(
            {
              model: candidate.model,
              input: sanitizedTurns,
              system_instruction: systemInstruction,
              stream: true,
              store: false
            },
            {
              timeout_ms: candidate.timeoutMs,
              retries: { strategy: 'none' }
            }
          );

          for await (const event of stream) {
            if (closed) break;
            if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
              streamedAnyDelta = true;
              writeSse({ type: 'delta', text: event.delta.text });
            }
          }
          if (!streamedAnyDelta && !closed && i < modelCandidates.length - 1) {
            lastErr = new Error('Empty model stream');
            continue;
          }
          lastErr = null;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
          const isTransient =
            msg.includes('503') ||
            msg.includes('429') ||
            msg.includes('unavailable') ||
            msg.includes('high demand') ||
            msg.includes('rate limit') ||
            msg.includes('timeout') ||
            msg.includes('aborted');
          if (!streamedAnyDelta && isTransient && i < modelCandidates.length - 1) {
            continue;
          }
          throw err;
        }
      }

      if (lastErr) {
        throw lastErr;
      }

      if (!closed) {
        writeSse({ type: 'done' });
        res.end();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err || 'Error desconocido');
      const lower = message.toLowerCase();
      console.error('Error in /api/assistant/chat:', message);
      let friendly = isEn
        ? 'Could not get an answer from the assistant right now.'
        : 'No se pudo obtener respuesta del asistente en este momento.';
      if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
        friendly = isEn
          ? 'Temporary query limit reached. Please try again in a few seconds.'
          : 'Se alcanzó el límite temporal de consultas. Probá de nuevo en unos segundos.';
      } else if (lower.includes('503') || lower.includes('high demand') || lower.includes('unavailable')) {
        friendly = isEn
          ? 'The AI service is experiencing high demand. Please try again in a few seconds.'
          : 'El servicio de IA está con alta demanda en este momento. Probá de nuevo en unos segundos.';
      }
      if (!closed) {
        writeSse({ type: 'error', error: friendly });
        res.end();
      }
    } finally {
      clearInterval(heartbeat);
    }
  });

  return router;
}
