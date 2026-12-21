import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const OUT_DIR = path.resolve(process.cwd(), 'public/docs');
const OUT_FILE = path.join(OUT_DIR, 'guia-despliegue-tactika.pdf');
fs.mkdirSync(OUT_DIR, { recursive: true });

const COLORS = {
  navy: '#0f172a',
  navySoft: '#1e293b',
  emerald: '#10b981',
  emeraldDark: '#047857',
  emeraldBg: '#ecfdf5',
  sky: '#0284c7',
  skyBg: '#f0f9ff',
  amber: '#b45309',
  amberBg: '#fffbeb',
  amberBorder: '#fcd34d',
  text: '#1e293b',
  muted: '#64748b',
  line: '#cbd5e1',
  cardBg: '#f8fafc',
  codeBg: '#0f172a',
  codeText: '#e2e8f0',
  white: '#ffffff'
};

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const MARGIN = 44;
const CONTENT_W = PAGE_W - MARGIN * 2;
const BOTTOM_LIMIT = PAGE_H - 54;

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 0, bottom: 0, left: 0, right: 0 },
  bufferPages: true,
  info: {
    Title: 'Guía de Despliegue en Línea — Táctika',
    Author: 'Táctika',
    Subject: 'Paso a paso detallado y mini tutoriales para publicar Táctika en producción'
  }
});

const stream = fs.createWriteStream(OUT_FILE);
doc.pipe(stream);

let y = 44;

function ensureSpace(needed) {
  if (y + needed > BOTTOM_LIMIT) {
    doc.addPage();
    y = 52;
  }
}

function drawCover() {
  // Full dark hero header
  doc.rect(0, 0, PAGE_W, 224).fill(COLORS.navy);
  // Subtle emerald accent bar
  doc.rect(0, 220, PAGE_W, 4).fill(COLORS.emerald);

  // Badge
  doc.roundedRect(MARGIN, 36, 162, 22, 4).fill('#064e3b');
  doc.fillColor('#6ee7b7').font('Helvetica-Bold').fontSize(8.5).text('GUÍA PRÁCTICA DE PRODUCCIÓN', MARGIN + 10, 43);

  // Main title
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(29).text('Táctika en línea', MARGIN, 70, {
    width: CONTENT_W
  });
  doc.fillColor('#cbd5e1').font('Helvetica').fontSize(12.5).text(
    'Paso a paso detallado, dónde te conviene realizar cada etapa y mini tutoriales prácticos para lanzar tu plataforma con dominio propio, base de datos y pagos reales.',
    MARGIN,
    110,
    { width: CONTENT_W - 20, lineGap: 3.5 }
  );

  // Quick metadata strip
  const metaY = 176;
  const metaItems = [
    ['Stack', 'React + Vite + Node/Express + FFmpeg'],
    ['Base de datos', 'Firebase (pizarra-tactica)'],
    ['Cobros', 'Mercado Pago (ARS) + Paddle (USD)']
  ];
  let mx = MARGIN;
  metaItems.forEach(([k, v], idx) => {
    const w = idx === 0 ? 195 : idx === 1 ? 148 : 164;
    doc.fillColor('#94a3b8').font('Helvetica-Bold').fontSize(7.5).text(k.toUpperCase(), mx, metaY);
    doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(9).text(v, mx, metaY + 11, { width: w - 8 });
    mx += w;
  });

  y = 244;

  // Quick alert explaining Hostinger shared hosting vs Node server
  drawCallout(
    'Aclaración clave antes de empezar',
    'Táctika no es una web estática común: tiene un servidor Node.js (server.ts) que maneja pagos/webhooks, sesiones en vivo por streaming (SSE), generación de audio e importación con Gemini y exportación de video con FFmpeg. Por eso el hosting compartido clásico de Hostinger (PHP/WordPress) NO sirve. Usá Hostinger para el dominio y un servidor Node (Railway o Render) — o un VPS de Hostinger si administrás Linux.',
    'amber'
  );

  y += 2;
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(13).text('Qué incluye esta guía', MARGIN, y);
  y += 20;

  const toc = [
    ['1', 'Mapa de servicios', 'Dónde conviene alojar cada parte de Táctika y por qué.'],
    ['2', 'Paso 1 · Dominio y DNS', 'Hostinger + Cloudflare DNS paso a paso.'],
    ['3', 'Paso 2 · Código en GitHub', 'Repositorio privado y cuidado de secretos (.env).'],
    ['4', 'Paso 3 · Firebase en producción', 'Plan Blaze, pizarra-tactica, dominios autorizados y API Keys.'],
    ['5', 'Paso 4 · Servidor Node.js', 'Deploy en Railway o Render (Node 22 + variables + FFmpeg).'],
    ['6', 'Paso 5 · Dominio real y HTTPS', 'Vincular CNAME/A, SSL estricto y validar /api/health.'],
    ['7', 'Paso 6 · Mercado Pago (ARS)', 'Suscripciones locales, webhook y paso a producción.'],
    ['8', 'Paso 7 · Paddle Billing (USD)', 'Checklist legal obligatorio, 4 precios, sandbox y live.'],
    ['9', 'Paso 8 · Pruebas y monitoreo', 'Checklist final en celular/PC, alertas de costo y Sentry.']
  ];

  toc.forEach(([num, title, desc]) => {
    doc.roundedRect(MARGIN, y, CONTENT_W, 25, 4).fill(COLORS.cardBg);
    doc.roundedRect(MARGIN, y, CONTENT_W, 25, 4).strokeColor('#e2e8f0').lineWidth(0.7).stroke();
    doc.roundedRect(MARGIN + 7, y + 4, 17, 17, 4).fill(COLORS.navy);
    doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(8.5).text(num, MARGIN + 7, y + 8.5, {
      width: 17,
      align: 'center'
    });
    doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(9.2).text(title, MARGIN + 32, y + 8);
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8.5).text(desc, MARGIN + 206, y + 8.5, {
      width: CONTENT_W - 216
    });
    y += 30;
  });

  y += 10;
  drawCallout(
    'Recordatorio sobre pagos reales',
    'Tu servidor ya valida firmas HMAC de Paddle y Mercado Pago y las reglas de Firestore impiden que un usuario se cambie el plan solo. Antes de cobrar en producción, recordá conectar los webhooks para que actualicen automáticamente el documento users/{uid}/billing/subscription usando Firebase Admin SDK.',
    'sky'
  );
}

function addSectionHeader(kicker, title) {
  ensureSpace(58);
  y += 6;
  doc.fillColor(COLORS.emeraldDark).font('Helvetica-Bold').fontSize(8.5).text(kicker.toUpperCase(), MARGIN, y);
  y += 12;
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(16).text(title, MARGIN, y, {
    width: CONTENT_W
  });
  y += doc.heightOfString(title, { width: CONTENT_W }) + 6;
  doc.moveTo(MARGIN, y).lineTo(MARGIN + CONTENT_W, y).strokeColor(COLORS.emerald).lineWidth(1.5).stroke();
  y += 12;
}

function drawCallout(title, body, tone = 'emerald') {
  const palette =
    tone === 'amber'
      ? { bg: COLORS.amberBg, bar: '#d97706', title: COLORS.amber, border: COLORS.amberBorder }
      : tone === 'sky'
        ? { bg: COLORS.skyBg, bar: COLORS.sky, title: '#0369a1', border: '#bae6fd' }
        : { bg: COLORS.emeraldBg, bar: COLORS.emerald, title: COLORS.emeraldDark, border: '#a7f3d0' };

  doc.font('Helvetica').fontSize(9);
  const bodyH = doc.heightOfString(body, { width: CONTENT_W - 28, lineGap: 2.2 });
  const boxH = 26 + bodyH + 10;
  ensureSpace(boxH + 8);

  doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 5).fill(palette.bg);
  doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 5).strokeColor(palette.border).lineWidth(0.75).stroke();
  doc.rect(MARGIN, y, 4, boxH).fill(palette.bar);

  doc.fillColor(palette.title).font('Helvetica-Bold').fontSize(9.5).text(title, MARGIN + 14, y + 9, {
    width: CONTENT_W - 26
  });
  doc.fillColor(COLORS.text).font('Helvetica').fontSize(9).text(body, MARGIN + 14, y + 23, {
    width: CONTENT_W - 26,
    lineGap: 2.2
  });
  y += boxH + 10;
}

function drawParagraph(text, opts = {}) {
  const fontSize = opts.fontSize || 9.5;
  const color = opts.color || COLORS.text;
  const font = opts.bold ? 'Helvetica-Bold' : 'Helvetica';
  doc.font(font).fontSize(fontSize);
  const h = doc.heightOfString(text, { width: CONTENT_W, lineGap: 2.5 });
  ensureSpace(h + 6);
  doc.fillColor(color).text(text, MARGIN, y, { width: CONTENT_W, lineGap: 2.5 });
  y += h + (opts.gapAfter ?? 8);
}

function drawCodeBox(title, lines) {
  const text = lines.join('\n');
  doc.font('Courier').fontSize(8.2);
  const textH = doc.heightOfString(text, { width: CONTENT_W - 24, lineGap: 2.2 });
  const boxH = (title ? 20 : 8) + textH + 12;
  ensureSpace(boxH + 8);

  doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 5).fill(COLORS.codeBg);
  let ty = y + 8;
  if (title) {
    doc.fillColor('#94a3b8').font('Helvetica-Bold').fontSize(7.5).text(title.toUpperCase(), MARGIN + 12, ty);
    ty += 12;
  }
  doc.fillColor(COLORS.codeText).font('Courier').fontSize(8.2).text(text, MARGIN + 12, ty, {
    width: CONTENT_W - 24,
    lineGap: 2.2
  });
  y += boxH + 10;
}

function drawMiniTutorial(title, steps) {
  doc.font('Helvetica').fontSize(8.9);
  const innerW = CONTENT_W - 48;
  let totalH = 28;
  const heights = steps.map((s) => {
    const h = doc.heightOfString(s, { width: innerW, lineGap: 2 });
    totalH += Math.max(15, h) + 5;
    return Math.max(15, h);
  });
  totalH += 8;

  ensureSpace(totalH + 8);
  doc.roundedRect(MARGIN, y, CONTENT_W, totalH, 6).fill(COLORS.cardBg);
  doc.roundedRect(MARGIN, y, CONTENT_W, totalH, 6).strokeColor('#cbd5e1').lineWidth(0.75).stroke();

  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(9.2).text(`MINI TUTORIAL · ${title}`, MARGIN + 12, y + 9, {
    width: CONTENT_W - 24
  });
  let sy = y + 26;
  steps.forEach((step, idx) => {
    doc.circle(MARGIN + 19, sy + 5.5, 6.5).fill(COLORS.emerald);
    doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(7.5).text(String(idx + 1), MARGIN + 12.5, sy + 2.5, {
      width: 13,
      align: 'center'
    });
    doc.fillColor(COLORS.text).font('Helvetica').fontSize(8.9).text(step, MARGIN + 32, sy, {
      width: innerW,
      lineGap: 2
    });
    sy += heights[idx] + 5;
  });
  y += totalH + 10;
}

function drawTable(headers, rows, colWidths) {
  const padX = 7;
  const padY = 6;
  const headerH = 22;

  function renderHeader() {
    doc.rect(MARGIN, y, CONTENT_W, headerH).fill(COLORS.navy);
    let cx = MARGIN;
    headers.forEach((h, i) => {
      doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(8.2).text(h, cx + padX, y + 7, {
        width: colWidths[i] - padX * 2
      });
      cx += colWidths[i];
    });
    y += headerH;
  }

  ensureSpace(headerH + 40);
  renderHeader();

  rows.forEach((row, rIdx) => {
    doc.font('Helvetica').fontSize(8.1);
    let maxH = 14;
    row.forEach((cell, i) => {
      const f = i === 0 ? 'Helvetica-Bold' : 'Helvetica';
      doc.font(f).fontSize(8.1);
      const h = doc.heightOfString(cell, { width: colWidths[i] - padX * 2, lineGap: 1.6 });
      if (h > maxH) maxH = h;
    });
    const rowH = maxH + padY * 2;
    if (y + rowH > BOTTOM_LIMIT) {
      doc.addPage();
      y = 52;
      renderHeader();
    }
    doc.rect(MARGIN, y, CONTENT_W, rowH).fill(rIdx % 2 === 0 ? COLORS.white : COLORS.cardBg);
    doc.rect(MARGIN, y, CONTENT_W, rowH).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

    let cx = MARGIN;
    row.forEach((cell, i) => {
      doc.font(i === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.1);
      doc.fillColor(i === 0 ? COLORS.navy : COLORS.text).text(cell, cx + padX, y + padY, {
        width: colWidths[i] - padX * 2,
        lineGap: 1.6
      });
      cx += colWidths[i];
    });
    y += rowH;
  });
  y += 10;
}

function drawChecklist(items) {
  items.forEach((item) => {
    doc.font('Helvetica').fontSize(9);
    const h = Math.max(15, doc.heightOfString(item, { width: CONTENT_W - 26, lineGap: 2 }));
    ensureSpace(h + 6);
    doc.roundedRect(MARGIN + 2, y + 1.5, 10, 10, 2).strokeColor(COLORS.emeraldDark).lineWidth(1).stroke();
    doc.fillColor(COLORS.text).font('Helvetica').fontSize(9).text(item, MARGIN + 19, y, {
      width: CONTENT_W - 24,
      lineGap: 2
    });
    y += h + 6;
  });
  y += 6;
}

function drawStepBadge(stepNum, label) {
  ensureSpace(44);
  y += 4;
  doc.roundedRect(MARGIN, y, 56, 18, 4).fill(COLORS.navy);
  doc.fillColor('#6ee7b7').font('Helvetica-Bold').fontSize(8).text(`PASO ${stepNum}`, MARGIN, y + 5, {
    width: 56,
    align: 'center'
  });
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(13).text(label, MARGIN + 64, y + 2, {
    width: CONTENT_W - 64
  });
  y += 26;
}

// ======================= PAGE 1: COVER =======================
drawCover();

// ======================= PAGE 2: MAPA + PASOS 1-2 =======================
doc.addPage();
y = 52;

addSectionHeader('Sección 1 · Arquitectura', 'Mapa de servicios: dónde te conviene cada cosa');
drawParagraph(
  'Elegir el proveedor correcto para cada pieza te ahorra problemas técnicos, certificados rotos y costos sorpresa. Esta combinación está pensada específicamente para el stack actual de Táctika:'
);

drawTable(
  ['Pieza', 'Servicio recomendado', 'Por qué te conviene'],
  [
    ['Dominio', 'Hostinger', 'Buen precio, panel en español y facturación accesible. Comprás tactika.com o tactika.app.'],
    ['DNS y seguridad', 'Cloudflare (plan gratis)', 'Propagación rápida, protección básica DDoS, SSL/TLS automático y mejor caché para archivos estáticos.'],
    ['Código fuente', 'GitHub (repo privado)', 'Historial seguro de cambios y despliegue automático cada vez que subís una versión nueva.'],
    ['Servidor Node.js\n(App + API + FFmpeg)', 'Railway o Render\n(alt.: Hostinger VPS)', 'En minutos tenés HTTPS, variables de entorno, Node 22 y FFmpeg funcionando sin mantener Linux/Nginx a mano.'],
    ['Base de datos\ny Login', 'Firebase (plan Blaze)', 'Ya tenés la base nombrada pizarra-tactica y Google Sign-In integrados. Poner alerta de presupuesto mensual.'],
    ['Videos en la nube\n(futuro 1–3 GB)', 'Cloudflare R2', '10 GB gratis/mes y $0 de costo por descarga (egress) cuando los jugadores reproducen los videos.'],
    ['Cobros locales\n(ARS)', 'Mercado Pago', 'Familiar para entrenadores y clubes en Argentina. Suscripción recurrente con débito automático.'],
    ['Cobros globales\n(USD)', 'Paddle Billing', 'Merchant of Record: te resuelve impuestos internacionales (IVA/VAT), facturación y contracargos.'],
    ['IA en servidor\n(audio/importación)', 'Gemini API\n(Google AI Studio)', 'Se llama solo desde el servidor usando GEMINI_API_KEY; la clave nunca se expone en el navegador.'],
    ['Errores en vivo', 'Sentry (plan gratis)', 'La app ya incluye el gancho silencioso: solo pegás VITE_SENTRY_DSN para recibir alertas de fallas reales.']
  ],
  [105, 130, 272]
);

addSectionHeader('Sección 2 · Paso a paso', 'Pasos 1 a 8 con mini tutoriales');

drawStepBadge(1, 'Comprar el dominio y delegar DNS a Cloudflare');
drawParagraph(
  'Podés comprar el dominio en Hostinger (por ejemplo tactika.com.ar o tactika.app) y administrar el DNS en Cloudflare gratis para tener HTTPS limpio y velocidad estable desde cualquier país.'
);
drawMiniTutorial('Hostinger › Cloudflare DNS', [
  'En Hostinger comprá tu dominio (ej. tactika.app). Si vas a vender también fuera de Argentina, .app o .com suelen generar más confianza.',
  'Creá una cuenta gratuita en dash.cloudflare.com › botón «Add a site» › escribí tu dominio › elegí el plan Free.',
  'Cloudflare te va a mostrar 2 servidores DNS (nameservers), por ejemplo anna.ns.cloudflare.com y bob.ns.cloudflare.com.',
  'Volvé a Hostinger › Dominios › tu dominio › DNS / Nameservers › «Cambiar nameservers» › pegá los 2 de Cloudflare y guardá.',
  'En Cloudflare esperá la confirmación («Active», suele tardar entre 15 minutos y 2 horas). En SSL/TLS dejá seleccionado «Full (strict)» cuando ya conectes el servidor.'
]);

drawStepBadge(2, 'Subir el código a un repositorio privado en GitHub');
drawParagraph(
  'El despliegue automático sale directo desde GitHub. Regla de oro: nunca subas tu archivo .env ni claves privadas de Firebase Admin o pasarelas de pago.'
);
drawMiniTutorial('Preparar y subir el repositorio', [
  'Entrá a github.com › «New repository» › nombre ej. tactika-app › marcá «Private» › crealo vacío.',
  'Verificá que .gitignore incluya: node_modules, dist, .env, .env.local y .quick-sessions-cache.json.',
  'Subí los archivos del proyecto (incluidos server.ts, la carpeta server/, src/, js/, index.html, public/, package.json, vite.config.ts, firestore.rules y firebase-applet-config.json).',
  'Confirmá en la web de GitHub que NO aparezca ningún archivo .env ni claves secretas.'
]);
drawCodeBox('Comandos de ejemplo (en la carpeta del proyecto)', [
  'git init',
  'git add .',
  'git status   # verificá que NO esté .env',
  'git commit -m "Version inicial Táctika"',
  'git branch -M main',
  'git remote add origin https://github.com/TU-USUARIO/tactika-app.git',
  'git push -u origin main'
]);

// ======================= PASO 3: FIREBASE =======================
drawStepBadge(3, 'Preparar Firebase para producción (tu propio proyecto)');
drawParagraph(
  'La app usa la base nombrada pizarra-tactica (NO la base default). Además, cuando cambiás de dominio tenés que autorizarlo en Firebase Authentication o el inicio de sesión con Google va a fallar.'
);
drawMiniTutorial('Checklist de consola de Firebase (console.firebase.google.com)', [
  'Confirmá que el proyecto esté a tu nombre y activá el plan Blaze (pago por uso). Apenas lo actives, entrá a Uso y facturación › «Establecer alerta de presupuesto» (ej. USD 10 o USD 20/mes).',
  'En Firestore Database verificá que exista la base llamada exactamente «pizarra-tactica» (si creás un proyecto nuevo, elegí región southamerica-east1 São Paulo para menor latencia desde Argentina).',
  'Publicá y revisá tus reglas de seguridad (firestore.rules). Probá siempre que un usuario común NO pueda editar el plan de otro ni su propia suscripción.',
  'Andá a Authentication › Sign-in method y verificá que «Google» (y correo/contraseña si lo usás) estén habilitados.',
  'Andá a Authentication › Settings › Authorized domains › «Add domain» y agregá tu dominio real (ej. tactika.app y www.tactika.app). Sin esto, Google Login muestra auth/unauthorized-domain.',
  'En Configuración del proyecto › Cuentas de servicio, cuando vayas a automatizar los webhooks de pago, generá tu clave de Admin SDK y guardala SOLO en las variables de entorno del servidor.',
  'Opcional recomendado: en Google Cloud Console › Credenciales › tu Web API Key, restringila por «Referrers HTTP» permitiendo únicamente https://tudominio.com/* y https://www.tudominio.com/*.'
]);

// ======================= PASO 4: SERVIDOR NODE.JS =======================
drawStepBadge(4, 'Desplegar el servidor Node.js (Frontend + API + FFmpeg)');
drawParagraph(
  'La opción más rápida y con menos mantenimiento es Railway o Render (servicio Web Service). Ambos leen tu repositorio privado de GitHub, instalan dependencias, compilan Vite y levantan Express con HTTPS.'
);
drawMiniTutorial('Despliegue en Railway o Render', [
  'Creá cuenta en railway.app (o render.com) e iniciá sesión con tu cuenta de GitHub.',
  'Creá un proyecto nuevo › «Deploy from GitHub repo» › elegí tu repositorio privado tactika-app.',
  'Fijá la versión de Node en 22 (en package.json o variable de entorno del servicio).',
  'Configurá Build Command, Start Command y Healthcheck usando los valores exactos de abajo.',
  'Cargá todas las variables de entorno (ver tabla de abajo). Empezá con Mercado Pago y Paddle en modo pruebas/sandbox.',
  'Al terminar el primer deploy, abrí https://tu-url-temporal/api/health: debe devolver ok: true y mostrar mercadopagoConfigured / paddleConfigured.',
  'Probá exportar un video corto desde la pizarra para verificar que ffmpeg-static corre correctamente en Linux.'
]);
drawCodeBox('Configuración de Build y Arranque', [
  'Build Command:   npm install && npm run build',
  'Start Command:   npx tsx server.ts',
  'Healthcheck:     /api/health',
  'NODE_ENV:        production'
]);

drawParagraph('Variables de entorno a cargar en Railway / Render (nunca en GitHub):', { bold: true, gapAfter: 5 });
drawTable(
  ['Variable', 'Valor de ejemplo / dónde sale', 'Obligatoria'],
  [
    ['NODE_ENV', 'production', 'Sí'],
    ['PUBLIC_APP_URL', 'https://tudominio.com (sin barra final)', 'Sí'],
    ['FIREBASE_WEB_API_KEY', 'firebase-applet-config.json › apiKey', 'Sí'],
    ['GEMINI_API_KEY', 'Google AI Studio › API Keys (audio e importación IA)', 'Para IA'],
    ['MERCADOPAGO_ACCESS_TOKEN', 'Mercado Pago Developers (TEST-... o APP_USR-...)', 'Para ARS'],
    ['MERCADOPAGO_WEBHOOK_SECRET', 'Clave secreta del webhook en Mercado Pago', 'Para ARS'],
    ['PADDLE_ENV', 'sandbox (pruebas) o production (real)', 'Para USD'],
    ['PADDLE_API_KEY', 'Paddle › Developer tools › Authentication', 'Para USD'],
    ['PADDLE_WEBHOOK_SECRET', 'Paddle › Notifications › Secret key', 'Para USD'],
    ['PADDLE_PRICE_PRO_MONTHLY', 'ID pri_... del plan Pro mensual en Paddle', 'Para USD'],
    ['PADDLE_PRICE_PRO_ANNUAL', 'ID pri_... del plan Pro anual en Paddle', 'Para USD'],
    ['PADDLE_PRICE_CLUB_MONTHLY', 'ID pri_... del plan Club mensual en Paddle', 'Para USD'],
    ['PADDLE_PRICE_CLUB_ANNUAL', 'ID pri_... del plan Club anual en Paddle', 'Para USD'],
    ['VITE_SENTRY_DSN', 'DSN público de Sentry (opcional, se lee al compilar)', 'Opcional']
  ],
  [168, 267, 72]
);

drawCallout(
  'Alternativa económica: VPS de Hostinger',
  'Si preferís tener todo en Hostinger y te sentís cómodo con Linux, un VPS KVM 1 o KVM 2 alcanza sobrado para arrancar. Instalá Coolify (gratis, open-source) sobre Ubuntu: te da una interfaz tipo Railway para conectar GitHub, manejar SSL automático y cargar variables de entorno sin configurar Nginx a mano.',
  'emerald'
);

// ======================= PASO 5: DOMINIO REAL =======================
drawStepBadge(5, 'Conectar tu dominio real y activar HTTPS');
drawMiniTutorial('Unir dominio + servidor', [
  'En Railway/Render abrí tu servicio › Settings › Custom Domains › agregá tactika.app (y www.tactika.app si querés redirigir).',
  'Copiá el valor CNAME (o IP A) que te entrega el panel del servidor.',
  'En Cloudflare › DNS › Records, creá el registro CNAME correspondiente. Al inicio podés dejar la nube en gris (DNS only) para validar rápido el certificado, y luego pasarla a naranja (Proxied) con SSL en Full (strict).',
  'Cuando https://tactika.app cargue con candado verde/seguro, actualizá PUBLIC_APP_URL a https://tactika.app y re-desplegá.',
  'Confirmá que https://tactika.app esté cargado en Firebase › Authentication › Settings › Authorized domains.'
]);

// ======================= PASO 6: MERCADO PAGO =======================
drawStepBadge(6, 'Configurar Mercado Pago (Argentina / ARS)');
drawParagraph(
  'Mercado Pago se encarga de los cobros locales y débitos recurrentes mensuales o anuales en pesos argentinos.'
);
drawMiniTutorial('Panel de Desarrolladores (mercadopago.com.ar/developers)', [
  'Iniciá sesión con la cuenta comercial/fiscal de Mercado Pago con la que vas a cobrar.',
  'Andá a «Tus integraciones» › «Crear aplicación» › elegí «Suscripciones / Checkout Pro».',
  'Primero usá las Credenciales de prueba (TEST-...) para probar sin cobrar dinero real. Pegá el token en MERCADOPAGO_ACCESS_TOKEN.',
  'Andá a «Webhooks» › «Configurar notificaciones» y cargá la URL exacta de abajo en modo pruebas y luego en producción.',
  'Activá los eventos: Pagos (payment) y Suscripciones (subscription_preapproval).',
  'Copiá la clave secreta que te muestra Mercado Pago y pegala en MERCADOPAGO_WEBHOOK_SECRET.',
  'Cuando las pruebas funcionen bien, reemplazá el token por las Credenciales de producción (APP_USR-...).'
]);
drawCodeBox('URL del Webhook de Mercado Pago', [
  'https://tudominio.com/api/billing/webhook/mercadopago'
]);

// ======================= PASO 7: PADDLE =======================
drawStepBadge(7, 'Configurar Paddle Billing (Internacional / USD)');
drawParagraph(
  'Paddle actúa como Merchant of Record: le cobra a entrenadores y clubes de cualquier país en dólares/moneda local, calcula impuestos globales y te transfiere el neto.'
);
drawCallout(
  'Requisito obligatorio para que Paddle te apruebe',
  'Antes de solicitar la cuenta Live, tu web pública (https://tudominio.com) debe mostrar enlaces visibles a: (1) Términos y condiciones, (2) Política de privacidad, (3) Política de reembolsos y (4) un email real de soporte (ej. soporte@tudominio.com). También deben coincidir los precios que mostrás en la web con los cargados en Paddle.',
  'amber'
);
drawMiniTutorial('Sandbox primero, Live después (sandbox-vendors.paddle.com)', [
  'Creá tu cuenta en Paddle Sandbox para probar todo sin riesgo.',
  'En Catalog › Products, creá «Táctika Entrenador Pro» y «Táctika Club & Staff».',
  'Dentro de cada producto creá dos precios recurrentes (mensual y anual). Copiá los 4 IDs (empiezan con pri_...) en PADDLE_PRICE_PRO_MONTHLY, PADDLE_PRICE_PRO_ANNUAL, PADDLE_PRICE_CLUB_MONTHLY y PADDLE_PRICE_CLUB_ANNUAL.',
  'En Developer tools › Authentication, generá una API Key y pegala en PADDLE_API_KEY (dejando PADDLE_ENV=sandbox).',
  'En Developer tools › Notifications › «New destination», pegá la URL del webhook de abajo y suscribite a: transaction.completed, subscription.activated, subscription.updated, subscription.canceled y subscription.past_due.',
  'Copiá el Webhook Secret generado en PADDLE_WEBHOOK_SECRET.',
  'Probá una compra completa con tarjeta de prueba de Paddle. Cuando Paddle apruebe tu dominio y negocio en vendors.paddle.com, repetí el alta de los 4 precios en Live y cambiá PADDLE_ENV=production.'
]);
drawCodeBox('URL del Webhook de Paddle', [
  'https://tudominio.com/api/billing/webhook/paddle'
]);

// ======================= PASO 8: CHECKLIST FINAL =======================
drawStepBadge(8, 'Pruebas reales y monitoreo antes de difundir');
drawParagraph(
  'Ejecutá estas verificaciones desde un celular real (no solo desde la PC) antes de mandar el link a los primeros clubes:'
);
drawChecklist([
  'Abrir https://tudominio.com/api/health y confirmar ok: true y proveedores configurados.',
  'Iniciar sesión con Google desde Android y desde iPhone (Safari) sin error de dominio autorizado.',
  'Crear o editar una jugada, cerrar la pestaña, abrirla desde otro dispositivo y confirmar sincronización en pizarra-tactica.',
  'Instalar Táctika como PWA en el celular, activar modo avión y comprobar que la pizarra local abre sin conexión.',
  'En Análisis de video: cargar un video corto y una foto, usar cámara lenta y cuadro a cuadro, detectar pose, mover una articulación, tirar un tope, guardar una escena y probar Comparar A/B.',
  'Confirmar que si estás offline en Análisis de video aparece el aviso claro y el modo manual sigue funcionando.',
  'Abrir Charla técnica rápida desde una PC (Wi-Fi) y un celular (4G) para validar que el streaming en vivo (SSE) atraviesa Cloudflare/HTTPS.',
  'Generar y descargar una Placa Día de Partido (PNG) incluyendo el rival del partido.',
  'Probar pagos sandbox en Paddle y Mercado Pago (y luego una compra real mínima) confirmando webhook y activación.',
  'Activar alertas de presupuesto en Google Cloud (Firebase + Gemini API) y opcionalmente pegar VITE_SENTRY_DSN.'
]);

addSectionHeader('Sección 3 · Plan de acción', 'Orden práctico recomendado para esta semana');
drawTable(
  ['Etapa', 'Qué resolver', 'Resultado'],
  [
    ['Bloque 1\n(Preparación)', 'Comprar dominio en Hostinger, delegar DNS a Cloudflare y subir el código a GitHub privado.', 'Dominio y código listos para desplegar.'],
    ['Bloque 2\n(App en línea)', 'Conectar GitHub en Railway/Render, cargar variables básicas, vincular dominio HTTPS y autorizarlo en Firebase.', 'Táctika online, instalable como PWA y con login funcionando.'],
    ['Bloque 3\n(Cobros reales)', 'Publicar páginas legales, conectar webhooks a Firebase Admin SDK, probar Mercado Pago + Paddle en sandbox y pasar a Live.', 'Listo para recibir suscripciones de clubes y entrenadores.']
  ],
  [92, 265, 150]
);

// Add running header & footer safely without triggering auto pagination
const range = doc.bufferedPageRange();
for (let i = 0; i < range.count; i++) {
  doc.switchToPage(range.start + i);
  if (i > 0) {
    doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(7.5).text(
      'TÁCTIKA · GUÍA DE DESPLIEGUE EN LÍNEA',
      MARGIN,
      24,
      { lineBreak: false }
    );
    doc.moveTo(MARGIN, 36).lineTo(MARGIN + CONTENT_W, 36).strokeColor('#e2e8f0').lineWidth(0.7).stroke();
  }
  doc.moveTo(MARGIN, PAGE_H - 36).lineTo(MARGIN + CONTENT_W, PAGE_H - 36).strokeColor('#e2e8f0').lineWidth(0.6).stroke();
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7.8).text(
    'Documentación operativa · Dominio, Firebase, Railway/Render, Mercado Pago y Paddle',
    MARGIN,
    PAGE_H - 27,
    { lineBreak: false }
  );
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(7.8).text(
    `Página ${i + 1} de ${range.count}`,
    PAGE_W - MARGIN - 90,
    PAGE_H - 27,
    { width: 90, align: 'right', lineBreak: false }
  );
}

doc.end();

stream.on('finish', () => {
  const stats = fs.statSync(OUT_FILE);
  console.log(`Generated ${OUT_FILE} (${stats.size} bytes, ${range.count} pages)`);
});
