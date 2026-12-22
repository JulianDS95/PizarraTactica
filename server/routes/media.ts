import { spawn } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import type { Request, Response, Router } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  FFMPEG_BIN,
  audioAi,
  checkImportMediaRateLimit,
  detectMediaMime,
  mediaImportAi,
  verifyFirebaseBearerToken
} from '../shared.ts';

const ALLOWED_TTS_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

interface IncomingVideoFrame {
  dataUrl: string;
  durationSec: number;
}

function wrapPcmAsWavIfNeeded(
  buf: Buffer,
  mimeType?: string,
  sampleRate = 24000,
  channels = 1
): Buffer {
  if (buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return buf;
  }
  const mt = String(mimeType || '').toLowerCase();
  if (mt && !mt.includes('l16') && !mt.includes('pcm')) {
    return buf;
  }
  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + buf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(buf.length, 40);
  return Buffer.concat([header, buf]);
}

function sanitizeAudioFilename(raw: unknown): string {
  const cleaned = String(raw || 'jugada-tactika')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${cleaned || 'jugada-tactika'}-audio.mp4`;
}

function sanitizeVideoFilename(raw: unknown): string {
  const cleaned = String(raw || 'jugada-tactika')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${cleaned || 'jugada-tactika'}-video.mp4`;
}

async function transcodeWavToMp4(wavBuffer: Buffer): Promise<Buffer> {
  const tmpOutPath = path.join(os.tmpdir(), `tactika-audio-${crypto.randomUUID()}.mp4`);
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(
        FFMPEG_BIN,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-f',
          'wav',
          '-i',
          'pipe:0',
          '-vn',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-ac',
          '1',
          '-ar',
          '24000',
          '-movflags',
          '+faststart',
          '-f',
          'mp4',
          '-y',
          tmpOutPath
        ],
        { stdio: ['pipe', 'ignore', 'pipe'] }
      );

      let stderrText = '';
      child.stderr.on('data', (chunk: Buffer) => {
        if (stderrText.length < 2000) {
          stderrText += chunk.toString('utf8');
        }
      });

      child.on('error', (err) => reject(err));
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}: ${stderrText.trim() || 'unknown error'}`));
      });

      child.stdin.on('error', () => {
        // handled by close/error event
      });
      child.stdin.end(wavBuffer);
    });

    return await fs.promises.readFile(tmpOutPath);
  } finally {
    await fs.promises.unlink(tmpOutPath).catch(() => {});
  }
}

function runFfmpegArgs(args: string[]): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(FFMPEG_BIN, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderrText = '';
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderrText.length < 3000) {
        stderrText += chunk.toString('utf8');
      }
    });
    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}: ${stderrText.trim() || 'unknown error'}`));
    });
  });
}

async function synthesizeSpeechWav(script: string, voice: string, lang: 'es' | 'en' = 'es'): Promise<Buffer | null> {
  if (!audioAi || !(process.env.GEMINI_API_KEY || '').trim()) {
    return null;
  }
  const cappedScript = script.trim().slice(0, 2800);
  if (!cappedScript) return null;
  const selectedVoice = ALLOWED_TTS_VOICES.has(voice) ? voice : 'Charon';
  const isEn = lang === 'en';
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: cappedScript,
        annotations: [
          {
            type: 'speech_metadata',
            style: isEn
              ? 'Clear, articulate English sports coach explaining tactical play steps at steady pace'
              : 'Clear, articulate Spanish sports coach explaining tactical play steps at steady pace'
          }
        ]
      }
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: isEn ? 'en-US' : 'es-419',
          voice: selectedVoice
        }
      ]
    },
    store: false
  });
  const audio = interaction.output_audio;
  if (!audio?.data) return null;
  const rawBuffer = Buffer.from(audio.data, 'base64');
  return wrapPcmAsWavIfNeeded(
    rawBuffer,
    audio.mime_type,
    audio.sample_rate || 24000,
    audio.channels || 1
  );
}

async function transcodeFramesToMp4(
  frames: IncomingVideoFrame[],
  wavBuffer: Buffer | null
): Promise<Buffer> {
  const workDir = path.join(os.tmpdir(), `tactika-video-${crypto.randomUUID()}`);
  await fs.promises.mkdir(workDir, { recursive: true });
  const listPath = path.join(workDir, 'frames.ffconcat');
  const outPath = path.join(workDir, 'out.mp4');
  const audioPath = path.join(workDir, 'voice.wav');

  try {
    const manifestLines: string[] = ['ffconcat version 1.0'];
    let lastFramePath = '';
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const commaIdx = f.dataUrl.indexOf(',');
      const b64 = commaIdx >= 0 ? f.dataUrl.slice(commaIdx + 1) : f.dataUrl;
      const ext = f.dataUrl.startsWith('data:image/png') ? 'png' : 'jpg';
      const framePath = path.join(workDir, `f_${String(i).padStart(4, '0')}.${ext}`);
      await fs.promises.writeFile(framePath, Buffer.from(b64, 'base64'));
      lastFramePath = framePath;
      const dur = Math.max(0.05, Math.min(8, Number(f.durationSec) || 0.25));
      manifestLines.push(`file '${framePath.replace(/'/g, "'\\''")}'`);
      manifestLines.push(`duration ${dur.toFixed(3)}`);
    }
    if (lastFramePath) {
      manifestLines.push(`file '${lastFramePath.replace(/'/g, "'\\''")}'`);
    }
    await fs.promises.writeFile(listPath, manifestLines.join('\n') + '\n', 'utf8');

    const args: string[] = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listPath
    ];

    if (wavBuffer && wavBuffer.length > 0) {
      await fs.promises.writeFile(audioPath, wavBuffer);
      args.push('-i', audioPath);
    }

    args.push(
      '-vf',
      'pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '26',
      '-r',
      '24',
      '-pix_fmt',
      'yuv420p'
    );

    if (wavBuffer && wavBuffer.length > 0) {
      args.push('-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-ar', '24000');
    } else {
      args.push('-an');
    }

    args.push('-movflags', '+faststart', '-y', outPath);

    await runFfmpegArgs(args);
    return await fs.promises.readFile(outPath);
  } finally {
    await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

export function createMediaRouter(): Router {
  const router = express.Router();

  router.post('/audio', async (req: Request, res: Response) => {
    if (!audioAi || !(process.env.GEMINI_API_KEY || '').trim()) {
      res.status(503).json({
        error: 'La generación de audio requiere configurar GEMINI_API_KEY en el servidor.'
      });
      return;
    }

    const body = (req.body || {}) as { script?: unknown; title?: unknown; voice?: unknown; lang?: unknown };
    const isEn = String(body.lang || '').toLowerCase() === 'en';
    const script = typeof body.script === 'string' ? body.script.trim() : '';
    if (!script) {
      res.status(400).json({
        error: isEn
          ? 'This play does not have enough content to narrate.'
          : 'La jugada no tiene contenido suficiente para narrar.'
      });
      return;
    }
    const cappedScript = script.slice(0, 2800);
    const requestedVoice = typeof body.voice === 'string' ? body.voice.trim() : '';
    const selectedVoice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';
    const filename = sanitizeAudioFilename(body.title);

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cappedScript,
            annotations: [
              {
                type: 'speech_metadata',
                style: isEn
                  ? 'Clear, articulate English sports coach explaining tactical play steps at steady pace'
                  : 'Clear, articulate Spanish sports coach explaining tactical play steps at steady pace'
              }
            ]
          }
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: isEn ? 'en-US' : 'es-419',
              voice: selectedVoice
            }
          ]
        },
        store: false
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No se recibió audio generado para esta jugada.' });
        return;
      }

      const rawBuffer = Buffer.from(audio.data, 'base64');
      const wavBuffer = wrapPcmAsWavIfNeeded(
        rawBuffer,
        audio.mime_type,
        audio.sample_rate || 24000,
        audio.channels || 1
      );
      const mp4Buffer = await transcodeWavToMp4(wavBuffer);

      res.setHeader('Content-Type', 'audio/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(mp4Buffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err || 'Error desconocido');
      const lower = message.toLowerCase();
      console.error('Error generating play audio:', message);
      if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
        res.status(429).json({
          error: 'Se alcanzó el límite temporal de generación de audio. Probá de nuevo en unos segundos.'
        });
        return;
      }
      res.status(502).json({ error: 'No se pudo generar el audio de la jugada en este momento.' });
    }
  });

  router.post('/video', express.json({ limit: '25mb' }), async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      title?: unknown;
      script?: unknown;
      voice?: unknown;
      lang?: unknown;
      includeAudio?: unknown;
      frames?: unknown;
    };
    const isEn = String(body.lang || '').toLowerCase() === 'en';

    const rawFrames = Array.isArray(body.frames) ? body.frames : [];
    const frames: IncomingVideoFrame[] = [];
    for (const item of rawFrames.slice(0, 140)) {
      if (!item || typeof item !== 'object') continue;
      const f = item as { dataUrl?: unknown; durationSec?: unknown };
      const dataUrl = typeof f.dataUrl === 'string' ? f.dataUrl : '';
      if (!dataUrl.startsWith('data:image/jpeg;base64,') && !dataUrl.startsWith('data:image/png;base64,')) {
        continue;
      }
      if (dataUrl.length > 450000) continue;
      const dur = Number(f.durationSec);
      frames.push({
        dataUrl,
        durationSec: Number.isFinite(dur) ? Math.max(0.05, Math.min(8, dur)) : 0.25
      });
    }

    if (frames.length < 2) {
      res.status(400).json({
        error: isEn
          ? 'At least 2 valid frames are required to build the video.'
          : 'Se necesitan al menos 2 cuadros válidos para armar el video.'
      });
      return;
    }

    const includeAudio = body.includeAudio !== false;
    const script = typeof body.script === 'string' ? body.script.trim() : '';
    const requestedVoice = typeof body.voice === 'string' ? body.voice.trim() : '';
    const filename = sanitizeVideoFilename(body.title);

    try {
      let wavBuffer: Buffer | null = null;
      if (includeAudio && script && audioAi && (process.env.GEMINI_API_KEY || '').trim()) {
        try {
          wavBuffer = await synthesizeSpeechWav(script, requestedVoice, isEn ? 'en' : 'es');
        } catch (ttsErr: unknown) {
          const msg = ttsErr instanceof Error ? ttsErr.message : String(ttsErr || '');
          console.warn('TTS omitted from video due to error:', msg);
          wavBuffer = null;
        }
      }

      const mp4Buffer = await transcodeFramesToMp4(frames, wavBuffer);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Video-Has-Audio', wavBuffer ? '1' : '0');
      res.setHeader('Cache-Control', 'no-store');
      res.send(mp4Buffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err || 'Error desconocido');
      console.error('Error generating play video:', message);
      res.status(502).json({ error: 'No se pudo generar el video MP4 en este momento.' });
    }
  });

  router.post(
    '/import-media',
    express.json({ limit: '16mb' }),
    async (req: Request, res: Response) => {
      if (!mediaImportAi || !(process.env.GEMINI_API_KEY || '').trim()) {
        res.status(503).json({
          error:
            'No se pudo analizar el archivo porque el servicio de análisis no está configurado en el servidor.'
        });
        return;
      }

      let rateKey = `ip:${String(req.ip || req.socket.remoteAddress || 'unknown')}`;
      if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
        const verified = await verifyFirebaseBearerToken(req.headers.authorization);
        if (verified && verified.uid) {
          rateKey = `uid:${verified.uid}`;
        }
      }
      const rate = checkImportMediaRateLimit(rateKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: `Hiciste varios análisis seguidos. Esperá ${rate.retryAfterSec} segundos y volvé a intentar.`
        });
        return;
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const rawData = typeof body.data === 'string' ? body.data.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const fallbackSport =
        typeof body.sport === 'string' ? body.sport.trim().toLowerCase() : 'football';
      const fallbackMode =
        typeof body.mode === 'string' ? body.mode.trim().toLowerCase() : 'full';
      const fallbackPhase = body.phase === 'defense' ? 'defense' : 'attack';
      const fallbackDefenseZone = body.defenseZone === 'rival' ? 'rival' : 'own';
      const fileName =
        typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 120) : '';

      const ALLOWED_MIMES = new Set([
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'application/pdf'
      ]);
      if (!rawData || !ALLOWED_MIMES.has(rawMime)) {
        res.status(400).json({
          error: 'Formato no soportado. Subí una imagen (PNG, JPG, WEBP) o un PDF.'
        });
        return;
      }
      const base64Data = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
      const rawBuffer = Buffer.from(base64Data, 'base64');
      if (rawBuffer.length < 100 || rawBuffer.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'El archivo debe pesar menos de 10 MB y no estar vacío.' });
        return;
      }
      const detectedMime = detectMediaMime(rawBuffer);
      if (!detectedMime) {
        res.status(400).json({
          error:
            'El archivo parece dañado o no es realmente una imagen PNG/JPG/WEBP ni un PDF válido.'
        });
        return;
      }
      const cleanMime = detectedMime;

      const ALLOWED_SPORTS = new Set([
        'rugby',
        'football',
        'futsal',
        'basketball',
        'volleyball',
        'hockey',
        'handball'
      ]);
      const sportHint = ALLOWED_SPORTS.has(fallbackSport) ? fallbackSport : 'football';
      const contentType: 'document' | 'image' = cleanMime === 'application/pdf' ? 'document' : 'image';

      const playSchema = {
        type: 'object',
        properties: {
          confidence: {
            type: 'string',
            description: 'alta, media o baja según la nitidez de la cancha y jugadores.'
          },
          warnings: {
            type: 'array',
            items: { type: 'string' },
            description: 'Advertencias cortas en español rioplatense si algo no se leyó claro (opcional).'
          },
          plays: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                sport: { type: 'string' },
                mode: { type: 'string' },
                phase: { type: 'string' },
                defenseZone: { type: 'string' },
                notes: { type: 'string' },
                ballCarrierNum: {
                  type: 'string',
                  description:
                    'Dorsal del jugador azul que tiene la pelota en el inicio, o vacío si está libre.'
                },
                bluePlayers: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      num: { type: 'string' },
                      role: { type: 'string' },
                      x: { type: 'number' },
                      y: { type: 'number' }
                    },
                    required: ['num', 'x', 'y']
                  }
                },
                redPlayers: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      num: { type: 'string' },
                      role: { type: 'string' },
                      x: { type: 'number' },
                      y: { type: 'number' }
                    },
                    required: ['num', 'x', 'y']
                  }
                },
                ball: {
                  type: 'object',
                  properties: {
                    x: { type: 'number' },
                    y: { type: 'number' }
                  },
                  required: ['x', 'y']
                },
                steps: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      text: { type: 'string' },
                      ballCarrierNum: { type: 'string' },
                      bluePlayers: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            num: { type: 'string' },
                            role: { type: 'string' },
                            x: { type: 'number' },
                            y: { type: 'number' }
                          },
                          required: ['num', 'x', 'y']
                        }
                      },
                      redPlayers: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            num: { type: 'string' },
                            role: { type: 'string' },
                            x: { type: 'number' },
                            y: { type: 'number' }
                          },
                          required: ['num', 'x', 'y']
                        }
                      },
                      ball: {
                        type: 'object',
                        properties: {
                          x: { type: 'number' },
                          y: { type: 'number' }
                        },
                        required: ['x', 'y']
                      }
                    },
                    required: ['text']
                  }
                }
              },
              required: ['name', 'bluePlayers']
            }
          }
        },
        required: ['plays']
      };

      const promptText = [
        'Sos un analista táctico deportivo experto. Analizá esta imagen o PDF de una jugada o pizarra táctica y devolvé los datos estructurados para replicarla en una pizarra interactiva de 1000x620 píxeles.',
        'Contexto actual de la pizarra (usalo como valor por defecto si el archivo no indica otra cosa):',
        `- Deporte actual: ${sportHint}`,
        `- Modo actual: ${fallbackMode} ("full" = cancha completa horizontal con arcos a izquierda y derecha; "half" = media cancha vertical con el arco arriba; en rugby: "lineout" o "team")`,
        `- Fase actual: ${fallbackPhase} ("attack" o "defense")`,
        `- Zona defensiva (fútbol/futsal/hockey): ${fallbackDefenseZone} ("own" = arco propio con arquero propio; "rival" = campo rival/presión alta sin arquero propio)`,
        fileName ? `- Nombre de archivo: ${fileName}` : '',
        'Reglas estrictas para precisión:',
        '- El tablero mide 1000 de ancho (x de 60 a 940) por 620 de alto (y de 50 a 580). Respetá la geometría relativa exacta respecto a las líneas de área, mitad de cancha, arco y bandas.',
        '- Ubicá al equipo principal en bluePlayers y a los rivales visibles en redPlayers. No dupliques dorsales dentro del mismo equipo. Usá dorsales cortos ("1", "GK", "10", "9", etc.).',
        '- En modo "half" (media cancha vertical), el arco está ARRIBA (y cerca de 65..105). Si la foto está en cancha completa horizontal, el equipo azul defiende a la izquierda o ataca hacia la derecha según lo visible.',
        '- Si el archivo muestra flechas de carrera o varios cuadros/momentos de una misma jugada, devolvé hasta 6 pasos en "steps", manteniendo el MISMO dorsal ("num") para cada jugador en todos los pasos así las flechas animan bien.',
        '- Si la pelota arranca o termina en un jugador azul concreto, indicá su dorsal en "ballCarrierNum".',
        '- Si el archivo muestra varias jugadas distintas (por ejemplo varias páginas de un PDF o varios diagramas separados), devolvé hasta 5 jugadas en "plays".',
        '- Si en defensa en campo rival no se ve el arquero propio, no lo inventes.',
        '- Indicá "confidence" ("alta", "media" o "baja") y en "warnings" anotá brevemente si algún dorsal, flecha o lado no se distingue bien.'
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const interaction = await mediaImportAi.interactions.create({
          model: 'gemini-helium',
          store: false,
          generation_config: { thinking_level: 'low' },
          input: [
            {
              type: contentType,
              mime_type: cleanMime,
              data: base64Data
            },
            {
              type: 'text',
              text: promptText
            }
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: playSchema
          }
        });

        const rawText = String(interaction.output_text || '').trim();
        if (!rawText) {
          res.status(502).json({
            error:
              'No se pudo interpretar el contenido del archivo. Probá con una imagen más nítida o mejor recortada.'
          });
          return;
        }

        const parsed = JSON.parse(rawText);
        const rawPlays = Array.isArray(parsed && parsed.plays) ? parsed.plays.slice(0, 5) : [];
        const rawConf = String(parsed && parsed.confidence ? parsed.confidence : '').toLowerCase();
        const confidence: 'alta' | 'media' | 'baja' =
          rawConf === 'alta' || rawConf === 'baja' ? rawConf : 'media';
        const warnings = Array.isArray(parsed && parsed.warnings)
          ? parsed.warnings
              .map((w: unknown) => String(w || '').trim().slice(0, 140))
              .filter(Boolean)
              .slice(0, 4)
          : [];

        const clampX = (n: unknown) => {
          const v = Number(n);
          if (!Number.isFinite(v)) return 500;
          return Math.round(Math.max(55, Math.min(945, v)));
        };
        const clampY = (n: unknown) => {
          const v = Number(n);
          if (!Number.isFinite(v)) return 310;
          return Math.round(Math.max(48, Math.min(585, v)));
        };

        const normPlayers = (
          arr: unknown,
          prefix: string,
          existingNumToId?: Map<string, string>
        ) => {
          if (!Array.isArray(arr)) return [];
          const seenNums = new Set<string>();
          const out: Array<{ id: string; num: string; role: string; x: number; y: number }> = [];
          let nextIdx = existingNumToId ? existingNumToId.size + 1 : 1;
          for (let i = 0; i < Math.min(arr.length, 15); i++) {
            const p = arr[i] as Record<string, unknown>;
            let num =
              String(p && p.num !== undefined ? p.num : i + 1)
                .trim()
                .slice(0, 4) || String(i + 1);
            if (seenNums.has(num.toLowerCase())) {
              let fallbackNum = i + 1;
              while (seenNums.has(String(fallbackNum))) fallbackNum += 1;
              num = String(fallbackNum);
            }
            seenNums.add(num.toLowerCase());
            const role = String(p && p.role ? p.role : '')
              .trim()
              .slice(0, 22);
            const numKey = num.toLowerCase();
            let id = existingNumToId?.get(numKey);
            if (!id) {
              id = `${prefix}${existingNumToId ? nextIdx++ : out.length + 1}`;
              if (existingNumToId) existingNumToId.set(numKey, id);
            }
            out.push({
              id,
              num,
              role,
              x: clampX(p && p.x),
              y: clampY(p && p.y)
            });
          }
          return out;
        };

        const resolveBall = (
          rawBall: Record<string, unknown> | undefined,
          rawCarrierNum: unknown,
          bluePlayers: Array<{ id: string; num: string; x: number; y: number }>
        ) => {
          const bx = clampX(rawBall ? rawBall.x : 500);
          const by = clampY(rawBall ? rawBall.y : 310);
          const carrierStr = String(rawCarrierNum || '')
            .trim()
            .toLowerCase();
          if (carrierStr) {
            const byNum = bluePlayers.find((p) => p.num.toLowerCase() === carrierStr);
            if (byNum) {
              return { mode: 'player', playerId: byNum.id, x: byNum.x, y: byNum.y };
            }
          }
          let closest: { id: string; x: number; y: number; dist: number } | null = null;
          for (const p of bluePlayers) {
            const d = Math.hypot(p.x - bx, p.y - by);
            if (d <= 26 && (!closest || d < closest.dist)) {
              closest = { id: p.id, x: p.x, y: p.y, dist: d };
            }
          }
          if (closest) {
            return { mode: 'player', playerId: closest.id, x: closest.x, y: closest.y };
          }
          return { mode: 'free', playerId: null, x: bx, y: by };
        };

        const sanitizedPlays = rawPlays
          .map((pl: Record<string, unknown>, pIdx: number) => {
            const sportVal = String(pl && pl.sport ? pl.sport : sportHint).toLowerCase();
            const sport = ALLOWED_SPORTS.has(sportVal) ? sportVal : sportHint;
            const rawMode = String(pl && pl.mode ? pl.mode : fallbackMode).toLowerCase();
            const mode =
              sport === 'rugby'
                ? rawMode === 'team'
                  ? 'team'
                  : 'lineout'
                : rawMode === 'half'
                  ? 'half'
                  : 'full';
            const phase =
              pl && pl.phase === 'defense'
                ? 'defense'
                : pl && pl.phase === 'attack'
                  ? 'attack'
                  : fallbackPhase;
            const defenseZone = pl && pl.defenseZone === 'rival' ? 'rival' : 'own';

            const blueIdMap = new Map<string, string>();
            const redIdMap = new Map<string, string>();
            const bluePlayers = normPlayers(pl && pl.bluePlayers, '', blueIdMap);
            const redPlayers = normPlayers(pl && pl.redPlayers, 'r', redIdMap);
            if (bluePlayers.length === 0) return null;

            const baseBall = resolveBall(
              pl?.ball as Record<string, unknown> | undefined,
              pl?.ballCarrierNum,
              bluePlayers
            );
            const rawSteps = pl && Array.isArray(pl.steps) ? pl.steps.slice(0, 6) : [];
            const steps =
              rawSteps.length > 0
                ? rawSteps.map((stItem: Record<string, unknown>, sIdx: number) => {
                    const sBlue = normPlayers(stItem && stItem.bluePlayers, '', blueIdMap);
                    const sRed = normPlayers(stItem && stItem.redPlayers, 'r', redIdMap);
                    const finalBlue =
                      sBlue.length > 0 ? sBlue : bluePlayers.map((p) => ({ ...p }));
                    const finalRed = sRed.length > 0 ? sRed : redPlayers.map((p) => ({ ...p }));
                    const sBall =
                      stItem && (stItem.ball || stItem.ballCarrierNum)
                        ? resolveBall(
                            (stItem.ball as Record<string, unknown> | undefined) || baseBall,
                            stItem.ballCarrierNum,
                            finalBlue
                          )
                        : { ...baseBall };
                    return {
                      id: `imp_s_${Date.now()}_${pIdx}_${sIdx}`,
                      text: String(stItem && stItem.text ? stItem.text : `Paso ${sIdx + 1}`)
                        .trim()
                        .slice(0, 140),
                      bluePlayers: finalBlue,
                      redPlayers: finalRed,
                      ball: sBall,
                      strokes: []
                    };
                  })
                : [
                    {
                      id: `imp_s_${Date.now()}_${pIdx}_0`,
                      text: 'Posición replicada desde archivo',
                      bluePlayers,
                      redPlayers,
                      ball: baseBall,
                      strokes: []
                    }
                  ];

            return {
              sport,
              mode,
              phase,
              defenseZone,
              name: String(pl && pl.name ? pl.name : `Jugada importada ${pIdx + 1}`)
                .trim()
                .slice(0, 80),
              notes: String(pl && pl.notes ? pl.notes : '')
                .trim()
                .slice(0, 600),
              lineCount: Math.min(22, Math.max(1, bluePlayers.length)),
              showRival: redPlayers.length > 0,
              bluePlayers: steps[0].bluePlayers,
              redPlayers: steps[0].redPlayers,
              ball: steps[0].ball,
              steps
            };
          })
          .filter(Boolean);

        if (sanitizedPlays.length === 0) {
          res.status(422).json({
            error:
              'No se identificaron jugadores claros en el archivo. Probá recortar más la cancha o usar una foto más nítida.'
          });
          return;
        }

        res.json({
          plays: sanitizedPlays,
          meta: {
            confidence,
            warnings,
            mimeType: cleanMime
          }
        });
      } catch (err: unknown) {
        const errObj = err as { status?: number; message?: string };
        const status = Number(errObj && errObj.status) || 500;
        const msg = String(errObj && errObj.message ? errObj.message : 'Error analizando el archivo');
        console.error('Error in /api/plays/import-media:', msg);
        if (status === 429) {
          res.status(429).json({
            error: 'Se alcanzó el límite temporal de análisis. Esperá unos segundos y reintentá.'
          });
          return;
        }
        if (/timeout|timed out|abort/i.test(msg)) {
          res.status(504).json({
            error:
              'El análisis tardó demasiado. Si es un PDF pesado, probá subir solo la página o una captura.'
          });
          return;
        }
        res.status(502).json({
          error: 'No se pudo procesar el archivo. Verificá que sea legible y volvé a intentar.'
        });
      }
    }
  );

  return router;
}
