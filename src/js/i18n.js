const STORAGE_KEY = 'tactika_lang';
const SUPPORTED_LANGS = new Set(['es', 'en']);

const META_BY_LANG = {
  es: {
    title: 'Táctika · Pizarra Táctica Multi-Deporte y Playbook para Clubes',
    description:
      'Plataforma táctica multi-deporte para rugby, fútbol, básquet, vóley, hockey y handball. Diseñá jugadas paso a paso, presentalas en vivo con QR y exportá tu playbook en PDF y GIF.'
  },
  en: {
    title: 'Táctika · Multi-Sport Tactical Board & Playbook for Clubs',
    description:
      'Multi-sport tactical platform for rugby, football, futsal, basketball, volleyball, hockey, and handball. Design step-by-step plays, present live with QR, and export your playbook to PDF and GIF.'
  }
};

// Exact Spanish -> English dictionary covering Landing, Workspace, Video Analysis, Modals & Controls.
const ES_TO_EN = {
  // Offline & Global
  'Sin señal · Modo local activo (tus cambios se guardan en este dispositivo)':
    'Offline · Local mode active (changes are saved on this device)',
  'Cerrar': 'Close',
  'Cancelar': 'Cancel',
  'Entendido': 'Got it',
  'Entendido ×': 'Got it ×',
  'Volver': 'Back',
  'Guardar': 'Save',
  'Eliminar': 'Delete',
  'Renombrar': 'Rename',
  'Copiar': 'Copy',
  'Quitar': 'Remove',
  'Subir': 'Upload',
  'Agregar': 'Add',
  'Limpiar': 'Clear',
  'Todos': 'All',
  'Todas': 'All',
  'Sí': 'Yes',
  'No': 'No',
  'Abrir': 'Open',
  'Descartar': 'Discard',
  'Guardar y seguir': 'Save and continue',
  'Inicio': 'Home',
  '← Inicio': '← Home',
  'Más ▾': 'More ▾',

  // Sports
  'Rugby': 'Rugby',
  'Fútbol': 'Football',
  'Futsal': 'Futsal',
  'Básquet': 'Basketball',
  'Vóley': 'Volleyball',
  'Hockey': 'Hockey',
  'Handball': 'Handball',

  // Landing Topbar & Nav
  'Navegación principal': 'Main navigation',
  'Deportes': 'Sports',
  'Capacidades': 'Capabilities',
  'Planes': 'Plans',
  'Instalar app': 'Install app',
  'Tengo un código': 'I have a code',
  'Ingresar': 'Sign in',
  'Probar demo': 'Try demo',
  'Abrir pizarra': 'Open board',
  'Crear cuenta gratis': 'Create free account',
  '¿Tenés un código de club o sesión? Entrar →': 'Have a club or session code? Join →',
  'Plataforma táctica multi-deporte': 'Multi-sport tactical platform',
  'Diseñá jugadas en segundos y presentalas en vivo': 'Design plays in seconds and present them live',
  'Secuencias paso a paso para rugby, fútbol, futsal, básquet, vóley, hockey y handball. Exportá tu playbook en PDF, GIF o video con voz y compartilo con un código o QR.':
    'Step-by-step sequences for rugby, football, futsal, basketball, volleyball, hockey, and handball. Export your playbook as PDF, GIF, or narrated video and share it with a code or QR.',
  '7 deportes': '7 sports',
  'Análisis de video local': 'Local video analysis',
  'Asistente técnico': 'Technical assistant',
  'Identidad del club y plantilla': 'Club identity & template',
  'Tocá los números del #1 al #15 para armar grupos y ordenarlos en cancha.':
    'Tap numbers #1 to #15 to build groups and arrange them on the field.',
  '¿Usar sesión de Club con cuenta y permisos? →': 'Use a Club session with account & roles? →',

  // Landing Hero
  'Plataforma táctica multi-deporte para cuerpos técnicos':
    'Multi-sport tactical platform for coaching staffs',
  'Diseñá jugadas en segundos. Presentalas en vivo al plantel':
    'Design plays in seconds. Present them live to your squad',
  'Armá secuencias paso a paso para rugby, fútbol, futsal, básquet, vóley, hockey y handball. Exportá tu playbook completo en PDF con escudo del club, generá GIFs listos para WhatsApp y compartí el modo vivo en el vestuario con un solo código o QR.':
    'Build step-by-step sequences for rugby, football, futsal, basketball, volleyball, hockey, and handball. Export your full playbook to PDF with your club crest, create WhatsApp-ready GIFs, and share live mode in the locker room with a single code or QR.',
  'Empezar prueba de 14 días': 'Start 14-day trial',
  'Probar pizarra sin registro': 'Try board without signing up',
  '7 deportes configurados': '7 sports ready',
  'Exportación PDF / PNG / GIF': 'PDF / PNG / GIF export',
  'Acceso Entrenador y Jugador por código': 'Coach & Player access by code',
  'Vista previa por deporte': 'Preview by sport',
  'Vista previa táctica interactiva': 'Interactive tactical preview',
  'Pasos de la jugada': 'Play steps',
  '▶ Reproducir jugada': '▶ Play sequence',
  '⏸ Pausar jugada': '⏸ Pause sequence',

  // Landing Sports Section
  'Un solo sistema táctico para todo el club': 'One tactical system for the entire club',
  'Cada deporte carga su cancha reglamentaria, pelota específica, plantillas iniciales y secuencias listas para adaptar a tu categoría.':
    'Each sport loads its regulation field or court, specific ball, starter templates, and ready-to-adapt sequences for your division.',

  // Landing Capabilities Bento
  'Pensado para cancha, video y vestuario': 'Built for the pitch, video room, and locker room',
  'Todo tu playbook queda ordenado, versionado y accesible desde cualquier celular.':
    'Your entire playbook stays organized, versioned, and accessible from any phone.',
  '01 · Secuencias y exportación profesional': '01 · Sequences and pro export',
  'Paso a paso animado, láminas PNG, GIF y PDF con índice':
    'Animated step-by-step plays, PNG sheets, GIFs, and indexed PDF',
  'Cada movimiento guarda posición de atacantes, rivales y recorrido acumulado de la pelota. Exportá en 1 clic un GIF liviano para el grupo del plantel o un Playbook PDF A4 con portada, índice automático y escudo del club.':
    'Every frame saves attackers, defenders, and the ball path. Export a lightweight GIF for your team chat or an A4 PDF playbook with cover page, automatic index, and club crest in one click.',
  '02 · Modo vivo con QR': '02 · Live mode with QR',
  'Charla técnica': 'Team talk',
  'Presentá en pantalla completa con lápiz libre y flechas tácticas. Mostrá el código QR en la charla para que los jugadores sigan cada paso desde su teléfono en modo solo lectura.':
    'Present full screen with freehand pen and tactical arrows. Show the QR code during your talk so players follow every step read-only from their phones.',
  '03 · Código único con permisos': '03 · Single code with roles',
  'Entrenador edita · Jugador lee': 'Coach edits · Player reads',
  'Elegí el rol antes de compartir el código del club. Los entrenadores crean y co-editan jugadas; los jugadores acceden solo lectura al playbook y al vivo, con confirmación de lectura.':
    'Pick the role before sharing your club code. Coaches create and co-edit plays; players get read-only access to the playbook and live sessions with read receipts.',
  '04 · Nube privada y continuidad offline': '04 · Private cloud & offline continuity',
  'Ingresá con email o Google y trabajá en cualquier dispositivo':
    'Sign in with email or Google and work on any device',
  'Creá tu usuario con correo y contraseña o iniciá con Google. Configurá deporte, club y categoría una sola vez y sincronizá tu archivo táctico entre notebook, tablet y teléfono.':
    'Create an account with email and password or sign in with Google. Set your sport, club, and division once and sync your tactical archive across laptop, tablet, and phone.',

  // Landing Pricing
  'Planes claros para cada etapa': 'Clear plans for every stage',
  'Empezá gratis o probá 14 días sin tarjeta. Cambiá o cancelá tu plan en cualquier momento.':
    'Start free or try 14 days with no card required. Change or cancel your plan anytime.',
  'Moneda de visualización': 'Display currency',
  'Ciclo de facturación': 'Billing cycle',
  'Mensual': 'Monthly',
  'Anual (-20%)': 'Annual (-20%)',
  'Inicial': 'Starter',
  'Gratis': 'Free',
  'Para probar la pizarra sin límites de tiempo': 'Try the board with no time limit',
  'Destacado': 'Highlights',
  '1 deporte asignado por cuenta': '1 sport assigned per account',
  'Hasta 5 jugadas guardadas en la nube': 'Up to 5 plays saved in the cloud',
  'Exportación PNG y enlace compartible': 'PNG export and shareable link',
  'Empezar gratis': 'Start free',
  'Esencial': 'Essential',
  '1 GB en la nube · Ideal amateur y juveniles': '1 GB cloud storage · Ideal for amateur & youth',
  '1 deporte con jugadas ilimitadas': '1 sport with unlimited plays',
  'Exportación Playbook PDF con escudo': 'PDF playbook export with club crest',
  '5 importaciones desde foto/PDF por mes': '5 photo/PDF imports per month',
  'Probar 14 días gratis': 'Try 14 days free',
  'Entrenador Pro': 'Coach Pro',
  'MÁS ELEGIDO': 'MOST POPULAR',
  '3 GB en la nube · Para cuerpos técnicos': '3 GB cloud storage · For coaching staffs',
  'Plantillas personalizadas (fuentes e imágenes)': 'Custom templates (fonts & images)',
  'GIF/MP4 con audio + Modo vivo con QR': 'GIF/MP4 with audio + Live mode with QR',
  '50 importaciones IA/mes y análisis de video': '50 AI imports/mo and video analysis',
  'Club & Staff': 'Club & Staff',
  '20 GB compartidos · Hasta 8 entrenadores': '20 GB shared · Up to 8 coaches',
  'Los 7 deportes habilitados sin límite': 'All 7 sports unlocked with no limits',
  'Sub-usuarios y permisos por deporte': 'Sub-users and permissions by sport',
  '200 importaciones IA/mes + co-edición en vivo': '200 AI imports/mo + live co-editing',
  '/ mes': '/ mo',
  '/ año': '/ yr',
  '/ mes (anual)': '/ mo (annual)',

  // Pricing Compare Table
  'Comparativa de planes': 'Plan comparison',
  'Ocultar comparativa': 'Hide comparison',
  'Mostrar comparativa': 'Show comparison',
  'Función': 'Feature',
  'Alcance y almacenamiento': 'Scope & storage',
  'Deportes habilitados': 'Enabled sports',
  '1 deporte': '1 sport',
  'Los 7 deportes': 'All 7 sports',
  'Almacenamiento en la nube': 'Cloud storage',
  'Básico': 'Basic',
  'Jugadas guardadas': 'Saved plays',
  'Hasta 5': 'Up to 5',
  'Ilimitadas': 'Unlimited',
  'Entrenadores / staff': 'Coaches / staff',
  'Hasta 8': 'Up to 8',
  'Exportación y presentación': 'Export & presentation',
  'PNG y enlace compartible': 'PNG & shareable link',
  'Incluido': 'Included',
  'No incluido': 'Not included',
  'Playbook PDF con escudo': 'PDF playbook with crest',
  'Plantillas propias (fuentes e imágenes)': 'Custom templates (fonts & images)',
  'GIF animado y MP4 con voz': 'Animated GIF & MP4 with voice',
  'Solo GIF': 'GIF only',
  'GIF + MP4 audio': 'GIF + MP4 audio',
  'Modo en vivo con código / QR': 'Live mode with code / QR',
  'Local': 'Local',
  'En la nube + QR': 'Cloud + QR',
  'Co-edición + QR': 'Co-editing + QR',
  'Herramientas inteligentes y equipo': 'Smart tools & team',
  'Importar desde foto / PDF': 'Import from photo / PDF',
  '5 / mes': '5 / mo',
  '50 / mes': '50 / mo',
  '200 / mes': '200 / mo',
  'Análisis de video y ángulos': 'Video & angle analysis',
  'Roles y asignación por deporte': 'Roles & sport assignment',
  'Asistente Táctika': 'Táctika Assistant',
  'Prioritario': 'Priority',

  // Landing Footer
  'Táctika · Plataforma de pizarra táctica multi-deporte y playbook para clubes.':
    'Táctika · Multi-sport tactical board and playbook platform for clubs.',
  'Términos y Condiciones': 'Terms & Conditions',
  'Política de Privacidad': 'Privacy Policy',
  'Soporte': 'Support',

  // App Topbar & View Tabs
  'Volver a la portada': 'Back to home',
  'Ver portada y planes': 'View home and plans',
  'Seleccionar deporte activo': 'Select active sport',
  'Deporte fijo': 'Locked sport',
  'Esta cuenta tiene 1 deporte asignado. El Plan Club habilita los 7 deportes.':
    'This account has 1 assigned sport. The Club plan unlocks all 7 sports.',
  'Pasar al Plan Club para usar los 7 deportes': 'Upgrade to Club plan to use all 7 sports',
  'Plan Club': 'Club Plan',
  'Nueva jugada': 'New play',
  'Ataque': 'Attack',
  'Defensa': 'Defense',
  'Rival visible': 'Opponent visible',
  'Rival oculto': 'Opponent hidden',
  'Guardado': 'Saved',
  'Sin guardar': 'Unsaved',
  'Estado de guardado de la jugada actual': 'Save status of current play',
  'Cuenta, club, sub-usuarios y sincronización': 'Account, club, sub-users, and sync',
  'Compartir': 'Share',
  'Compartir sesión en vivo o código': 'Share live session or code',
  'En vivo': 'Live',
  'Abrir pizarra en pantalla completa para charla técnica': 'Open full-screen board for team talk',
  'Guardar jugada en el playbook': 'Save play to playbook',
  'Más opciones y exportaciones': 'More options and exports',
  'Descargar PNG': 'Download PNG',
  'Video MP4 con voz': 'MP4 video with voice',
  'Copiar enlace de jugada': 'Copy play link',
  'Unirme con código': 'Join with code',
  'Prueba 14d': '14d trial',
  'Términos y Soporte': 'Terms & Support',
  'Vistas de trabajo': 'Workspace views',
  'Pizarra táctica': 'Tactical board',
  'Análisis de video': 'Video analysis',

  // Stage & Board Controls
  'Pizarra táctica interactiva': 'Interactive tactical board',
  'Modo de pizarra': 'Board mode',
  'Equipo completo · Células': 'Full team · Pods',
  'Historial de cambios': 'Change history',
  '↶ Deshacer': '↶ Undo',
  '↷ Rehacer': '↷ Redo',
  'Deshacer último cambio (Ctrl+Z)': 'Undo last change (Ctrl+Z)',
  'Rehacer cambio (Ctrl+Y)': 'Redo change (Ctrl+Y)',
  'Ocultar rival': 'Hide opponent',
  'Mostrar rival': 'Show opponent',
  'Cuenta vinculada al club': 'Account linked to club',
  'Deporte y rol asignados': 'Assigned sport and role',
  'Cerrar aviso': 'Dismiss notice',
  'Sesión compartida del Club': 'Shared club session',
  'Código:': 'Code:',
  'Código del club para compartir con jugadores o entrenadores':
    'Club code to share with players or coaches',
  'Co-edición: Sí': 'Co-edit: Yes',
  'Co-edición: No': 'Co-edit: No',
  'Alternar entre edición colaborativa de todo el staff o solo quien dirige':
    'Toggle collaborative editing for all staff or host only',
  'Iniciar sesión en vivo': 'Start live session',
  'Copiar link': 'Copy link',
  'Copiar link directo para entrar a esta sesión del club':
    'Copy direct link to join this club session',
  'Hilera:': 'Line:',
  'Cantidad de jugadores en la hilera': 'Number of players in line',
  'Distribuir parejo (5m–15m)': 'Space evenly (5m–15m)',
  'Repartir los jugadores de la hilera de manera pareja entre 5m y 15m':
    'Space line-out players evenly between 5m and 15m',
  'Acomodar todo': 'Reset positions',
  'Volver a la formación base de Line-Out': 'Reset to base Line-Out formation',
  'Mostrar todos (15)': 'Show all (15)',
  'Acomodar XV base': 'Reset XV shape',
  'Acomodar los 15 jugadores en formación ofensiva estándar':
    'Arrange all 15 players in standard attacking shape',
  'Configurá los grupos en la pestaña Células': 'Set up groups in the Pods tab',
  'Jugadores:': 'Players:',
  'Cantidad de jugadores en fútbol': 'Number of players in football',
  'Sistema / Formación:': 'System / Formation:',
  'Elegir formación táctica': 'Choose tactical formation',
  'Acomodar formación': 'Apply formation',
  'Trazos tácticos del paso y colores de camiseta': 'Step drawings and jersey colors',
  'Herramienta de pizarra': 'Board tool',
  'Arrastrá fichas y pelota paso a paso': 'Drag tokens and ball step by step',
  '✋ Mover': '✋ Move',
  '✏️ Lápiz': '✏️ Pen',
  '↗ Flecha': '↗ Arrow',
  '↶ Trazo': '↶ Stroke',
  '⇄ Espejar': '⇄ Mirror',
  'Mover fichas y pelota': 'Move tokens and ball',
  'Dibujar trazo libre guardado en este paso': 'Draw freehand stroke saved on this step',
  'Dibujar flecha táctica guardada en este paso': 'Draw tactical arrow saved on this step',
  'Color de trazo': 'Stroke color',
  'Amarillo': 'Yellow',
  'Celeste': 'Light blue',
  'Verde': 'Green',
  'Rojo': 'Red',
  'Blanco': 'White',
  'Deshacer último trazo de este paso': 'Undo last stroke on this step',
  'Borrar todos los trazos de este paso': 'Clear all strokes on this step',
  'Espejar jugada completa (invertir lado de ataque)': 'Mirror full play (flip attack side)',
  'Paso anterior': 'Previous step',
  'Paso siguiente': 'Next step',
  'Mostrar posición anterior semitransparente desde el Paso 2':
    'Show translucent previous position starting at Step 2',
  'Equipo': 'Team',
  'Rival': 'Opponent',
  'Color de camiseta de tu equipo': 'Your team jersey color',
  'Color de camiseta del equipo': 'Team jersey color',
  'Color de camiseta del equipo rival': 'Opponent jersey color',
  'Color de camiseta del rival': 'Opponent jersey color',
  'Restablecer colores predeterminados': 'Reset default colors',
  'Cancha táctica interactiva': 'Interactive tactical field',
  'Pelota en:': 'Ball at:',
  'Selector rápido de portador de pelota': 'Quick ball carrier selector',
  'Arrastrá fichas o doble clic para editar dorsal · Lápiz guarda trazos por paso':
    'Drag tokens or double-click to edit jersey · Pen saves strokes per step',
  '✓ Marcar como vista': '✓ Mark as viewed',

  // Right Sidebar
  'Configuración de jugada, células, plantel y Playbook':
    'Play settings, pods, squad, and Playbook',
  'Jugada y secuencia': 'Play & sequence',
  'Células': 'Pods',
  'Plantel': 'Squad',
  'Fase de juego': 'Phase of play',
  '+ Nueva jugada': '+ New play',
  'Limpiar la pizarra y empezar una jugada desde cero': 'Clear the board and start a new play',
  'Separación entre ataque y defensa': 'Split between attack and defense',
  'Defensa en': 'Defend at',
  'Zona defensiva': 'Defensive zone',
  'Arco propio': 'Own goal',
  'Campo rival (sin arq.)': 'Opponent half (no GK)',
  'Nombre o código de jugada': 'Play name or code',
  'Ej: JUG-01 · Salida principal': 'E.g., PLAY-01 · Primary starter',
  'Carpeta': 'Folder',
  'Ej: Salidas, Pelota parada...': 'E.g., Kickoffs, Set pieces...',
  'Etiquetas': 'Tags',
  'Ej: zona baja, rival, fast': 'E.g., red zone, opponent, fast',
  'Notas tácticas y llamadas': 'Tactical notes and calls',
  'Indicaciones de canto, timing, apoyos o cobertura...':
    'Calls, timing, support runners, or coverage notes...',
  'Secuencia paso a paso': 'Step-by-step sequence',
  '1 paso': '1 step',
  '1. Acomodá el paso actual · 2. Tocá «+ Nuevo paso» · 3. Mové fichas y pelota (las flechas y trazos se guardan en cada paso).':
    '1. Set up the current step · 2. Tap "+ New step" · 3. Move tokens and ball (arrows and strokes save per step).',
  '▶ Reproducir': '▶ Play',
  '⏸ Pausar': '⏸ Pause',
  'Descargar GIF': 'Download GIF',
  'Video MP4': 'MP4 video',
  'Audio MP4': 'MP4 audio',
  'Descargar animación liviana en formato GIF': 'Download lightweight GIF animation',
  'Descargar video MP4 animado con narración (apto WhatsApp)':
    'Download animated MP4 video with narration (WhatsApp ready)',
  'Descargar narración de la jugada en audio (.mp4)': 'Download play voice narration (.mp4)',
  'Velocidad:': 'Speed:',
  'Velocidad de reproducción': 'Playback speed',
  '↻ Bucle': '↻ Loop',
  'Repetir secuencia en bucle continuo': 'Loop sequence continuously',
  '+ Nuevo paso': '+ New step',
  '+ Nuevo paso con portador actual': '+ New step with current carrier',
  'Descripción del siguiente paso...': 'Next step description...',
  'Células del equipo': 'Team pods',
  '+ Nueva célula': '+ New pod',
  'Tocá los números del #1 al #15 para asignar manualmente qué jugadores participan en cada célula y organizarlos en la cancha.':
    'Tap numbers #1 to #15 to manually assign which players join each pod and organize them on the field.',
  'Plantel · Día de Partido': 'Squad · Matchday',
  'Primera': 'First team',
  'Intermedia': 'Reserves',
  'Pre-Intermedia': 'Third team',
  'División o categoría del plantel': 'Squad division or category',
  'Modalidad de fútbol': 'Football format',
  'Modalidad de fútbol en plantel': 'Football format for squad',
  'Mostrar fotos y nombres en la pizarra': 'Show photos and names on the board',
  'Rival del partido (para la placa)': 'Match opponent (for matchday card)',
  'Ej: Club Atlético Norte': 'E.g., North Athletic Club',
  'Aplicar dorsales a la pizarra': 'Apply jersey numbers to board',
  'Sincronizar dorsales personalizados con las fichas actuales':
    'Sync custom jersey numbers with current tokens',
  'Placa Día de Partido (PNG)': 'Matchday Card (PNG)',
  'Descargar placa PNG de formación confirmada para WhatsApp / redes':
    'Download PNG confirmed lineup card for WhatsApp / social',
  'Formación en cancha · 1 al 15': 'On-field formation · 1 to 15',
  'Distribución de los titulares en cancha': 'Starters layout on field',
  'Cargar en pizarra': 'Load onto board',
  'Pasar los titulares con su formación a la pizarra principal':
    'Move starters with their formation to the main board',
  'Titulares (#1 – #15)': 'Starters (#1 – #15)',
  'Suplentes (#16 – #23)': 'Substitutes (#16 – #23)',
  'Almacenamiento local (este dispositivo)': 'Local storage (this device)',
  'Iniciá sesión con tu correo o Google para sincronizar en la nube':
    'Sign in with email or Google to sync to the cloud',
  'Cuenta / Club': 'Account / Club',
  'Club o equipo': 'Club or team',
  'Ej: San Martín RC · Primera': 'E.g., San Martín RC · First XV',
  'Escudo / Logo del equipo': 'Team crest / logo',
  'Sin logo · Se incluye en el PDF': 'No logo · Included in PDF',
  'Quitar logo': 'Remove logo',
  'Plantilla de jugadas': 'Play card template',
  'Predeterminada · Subí la tuya o creá una a gusto':
    'Default · Upload your own or design a custom one',
  'Configurar': 'Configure',
  'Guardar como nueva': 'Save as new',
  'Exportar Playbook': 'Export Playbook',
  'Unificado': 'Unified',
  'Contenido a incluir al exportar': 'Content to include on export',
  'Filtrar ataque o defensa al exportar': 'Filter attack or defense on export',
  'Descargar PDF': 'Download PDF',
  'Descargar Playbook en PDF con una jugada por hoja':
    'Download PDF playbook with one play per page',
  'GIF de todas': 'GIF of all',
  'Descargar un GIF animado con todas las jugadas del alcance elegido':
    'Download an animated GIF with all plays in the selected scope',
  'Exportar jugadas': 'Export plays',
  'Importar jugadas': 'Import plays',
  'Playbooks guardados': 'Saved playbooks',
  'Buscar por nombre, nota, carpeta o etiqueta...':
    'Search by name, note, folder, or tag...',
  'Buscar jugadas en el Playbook': 'Search plays in Playbook',
  '+ Carpeta': '+ Folder',
  'Crear nueva carpeta para organizar jugadas': 'Create new folder to organize plays',
  'Filtrar por carpeta': 'Filter by folder',
  'Separar playbook por modo': 'Split playbook by mode',
  'Filtrar jugadas por Ataque o Defensa': 'Filter plays by Attack or Defense',
  'Filtrar por etiqueta': 'Filter by tag',
  'Hoja de entrenamiento': 'Training sheet',
  'Título (ej: Entrenamiento Martes)': 'Title (e.g., Tuesday Session)',
  'Foco / objetivo...': 'Focus / objective...',
  'Minutos por bloque': 'Minutes per block',
  'Generar Hoja PDF': 'Generate Sheet PDF',

  // Video Analysis
  'Análisis de video, imágenes y ángulos articulares':
    'Video, image, and joint angle analysis',
  'Análisis de video e imágenes': 'Video & image analysis',
  'Procesamiento local en tu navegador: tus archivos no se suben al servidor ni consumen almacenamiento.':
    'Local processing in your browser: your files are never uploaded to the server or counted against storage.',
  'Comparar lado a lado con otro video, imagen o captura':
    'Compare side by side with another video, image, or snapshot',
  'Comparar A/B': 'Compare A/B',
  'Cargar video / imagen': 'Load video / image',
  'Descargar PNG anotado': 'Download annotated PNG',
  'Herramientas de medición y dibujo': 'Measurement and drawing tools',
  '↖ Seleccionar': '↖ Select',
  'Seleccioná ángulos en la imagen o ajustá los puntos de tus ángulos manuales':
    'Select angles on the image or drag handles of your manual angles',
  '∠ Ángulo (3 pts)': '∠ Angle (3 pts)',
  'Hacé clic en 3 puntos: extremo → vértice → extremo':
    'Click 3 points: end → vertex → end',
  '╱ Línea / eje': '╱ Line / axis',
  'Trazá un eje de columna, piso o empuje': 'Draw a spine, ground, or drive axis',
  '━ Tope horiz.': '━ Horiz. limit',
  'Colocá una línea horizontal de tope (ej. altura de cadera u hombros)':
    'Place a horizontal limit line (e.g., hip or shoulder height)',
  '┃ Tope vert.': '┃ Vert. limit',
  'Colocá una línea vertical de tope (ej. plomada de rodilla o pie)':
    'Place a vertical limit line (e.g., knee or foot plumb line)',
  '○ Círculo': '○ Circle',
  'Marcá dirección de fuerza o carrera': 'Mark force or running direction',
  'Resaltá apoyo, pie o contacto': 'Highlight stance, foot, or contact',
  'Detectar pose (IA)': 'Detect pose (AI)',
  'Detecta el esqueleto automáticamente y calcula los ángulos principales':
    'Automatically detects the skeleton and calculates key joint angles',
  'A · Actual': 'A · Current',
  'Arrastrá un video o imagen, o tocá para elegir':
    'Drag a video or image here, or tap to choose',
  'Ideal en vista lateral o cámara lenta. Soporta video (MP4, MOV, WebM) e imágenes (JPG, PNG, WebP).':
    'Best in side view or slow motion. Supports video (MP4, MOV, WebM) and images (JPG, PNG, WebP).',
  'Elegir video o imagen': 'Choose video or image',
  'Imagen para análisis biomecánico': 'Image for biomechanical analysis',
  'Analizando pose en este cuadro…': 'Analyzing pose on this frame…',
  'Referencia B para comparación lado a lado': 'Reference B for side-by-side comparison',
  'B · Referencia': 'B · Reference',
  'Cargar ref.': 'Load ref.',
  'Clonar A': 'Clone A',
  'Fijar una copia del frame actual de A como referencia B':
    'Pin a copy of the current A frame as reference B',
  'Reproducir o pausar ambos videos a la vez': 'Play or pause both videos together',
  'Cerrar comparación': 'Close comparison',
  'Cargá un segundo video o imagen (antes vs. después), cloná el frame actual o elegí una escena guardada.':
    'Load a second video or image (before vs. after), clone the current frame, or pick a saved scene.',
  'Elegir referencia': 'Choose reference',
  'Referencia B para comparar': 'Reference B to compare',
  'Posición de referencia B': 'Reference B position',
  'Posición del video': 'Video position',
  '−1 cuadro': '−1 frame',
  '+1 cuadro': '+1 frame',
  'Retroceder 1 cuadro (←)': 'Step back 1 frame (←)',
  'Avanzar 1 cuadro (→)': 'Step forward 1 frame (→)',
  'Inicio A': 'Start A',
  'Fin B': 'End B',
  'Reset A-B': 'Reset A-B',
  'Marcar inicio del recorte': 'Set clip start',
  'Marcar fin del recorte': 'Set clip end',
  'Quitar recorte': 'Clear clip trim',
  'Panel de ángulos y capturas': 'Angles and snapshots panel',
  'Referencia de gesto': 'Skill reference',
  'Scrum': 'Scrum',
  'Patada': 'Kick',
  'Tackle': 'Tackle',
  'Remate': 'Shot',
  'Cabeceo': 'Header',
  'Sprint': 'Sprint',
  'Remate rápido': 'Quick shot',
  'Frenada / giro': 'Decel / cut',
  'Pase tenso': 'Crisp pass',
  'Tiro': 'Jump shot',
  'Bandeja': 'Layup',
  'Recepción': 'Serve receive',
  'Bloqueo': 'Block',
  'Arrastrada': 'Drag flick',
  'Pegada': 'Hit',
  'Postura def.': 'Def. stance',
  'Salto y tiro': 'Jump shot',
  'Finta': 'Feint',
  'Detección por IA': 'AI pose detection',
  'Lista': 'Ready',
  'Sin conexión': 'Offline',
  'Estás sin conexión: la detección por IA necesita internet la primera vez para descargar el modelo. Podés seguir usando el goniómetro manual, las líneas de tope, el cuadro a cuadro y tus escenas guardadas.':
    'You are offline: AI detection needs internet the first time to download the model. You can still use the manual angle tool, limit lines, frame step, and saved scenes.',
  'Confianza mínima': 'Minimum confidence',
  'Confianza mínima de detección': 'Minimum detection confidence',
  'Baja': 'Low',
  'Media': 'Medium',
  'Alta': 'High',
  'Esqueleto': 'Skeleton',
  'Restablecer': 'Reset',
  'Volver todas las articulaciones a la posición original de la IA':
    'Reset all joints to the original AI positions',
  'Quitar pose': 'Remove pose',
  'Cargá un video o imagen y tocá «Detectar pose (IA)» para calcular y elegir qué ángulos mostrar.':
    'Load a video or image and tap "Detect pose (AI)" to calculate and choose which angles to display.',
  'Ángulos medidos': 'Measured angles',
  'Filtrar ángulos por zona del cuerpo': 'Filter angles by body area',
  'Piernas': 'Legs',
  'Tronco': 'Trunk',
  'Brazos': 'Arms',
  'Mostrar todos': 'Show all',
  'Ocultar todos': 'Hide all',
  'Elegí «Ángulo (3 pts)» y tocá extremo → articulación → extremo, o usá «Detectar pose (IA)».':
    'Choose "Angle (3 pts)" and click end → joint → end, or use "Detect pose (AI)".',
  'Líneas de tope': 'Limit lines',
  'Escenas guardadas': 'Saved scenes',
  'Nombre (ej. Entrada scrum · Juan)': 'Name (e.g., Scrum entry · Alex)',
  'Nota técnica opcional…': 'Optional technical note…',
  'Guardar escena en este dispositivo': 'Save scene on this device',
  'Guardá ángulos editados, líneas de tope y notas para volver a abrirlos o compararlos después.':
    'Save edited angles, limit lines, and notes to reopen or compare them later.',
  'Capturas de la sesión': 'Session snapshots',
  '+ Guardar frame': '+ Save frame',
  'Guardá momentos clave (ej. Crouch vs Set) para compararlos o descargarlos.':
    'Save key moments (e.g., Crouch vs Set) to compare or download them.',
  'Hombro izq.': 'Left shoulder',
  'Hombro der.': 'Right shoulder',
  'Codo izq.': 'Left elbow',
  'Codo der.': 'Right elbow',
  'Muñeca izq.': 'Left wrist',
  'Muñeca der.': 'Right wrist',
  'Cadera izq.': 'Left hip',
  'Cadera der.': 'Right hip',
  'Rodilla izq.': 'Left knee',
  'Rodilla der.': 'Right knee',
  'Tobillo izq.': 'Left ankle',
  'Tobillo der.': 'Right ankle',
  'Tronco vs piso': 'Trunk vs floor',

  // Video analysis gesture tips (exact ES -> EN)
  'Entrada al scrum: buscá espalda recta (0°–15° vs piso), rodillas ~100°–125° y cadera alineada con los hombros en el impacto.':
    'Scrum engagement: aim for a flat back (0°–15° vs floor), knees ~100°–125°, and hips aligned with shoulders on contact.',
  'Patada a palos / juego: revisá la inclinación del tronco al apoyar, rodilla de apoyo (~140°–165°) y extensión de la pierna ejecutora.':
    'Place/open-play kick: check trunk lean at plant, support knee (~140°–165°), and follow-through extension.',
  'Postura de tackle: chequeá rodillas flexionadas (~105°–130°), espalda plana con cabeza afuera y cadera baja para empujar.':
    'Tackle posture: check bent knees (~105°–130°), flat back with head outside, and low hips to drive through.',
  'Remate / pase largo: observá inclinación lateral del tronco, distancia del pie de apoyo y flexión de rodilla de apoyo (~135°–160°).':
    'Shot / long pass: check lateral trunk lean, plant foot spacing, and support knee bend (~135°–160°).',
  'Salto y cabeceo: medí la flexión de rodillas en la carga previa (~110°–135°), arqueo del tronco y extensión completa al impactar.':
    'Jump & header: measure knee bend during load (~110°–135°), trunk arch, and full extension on contact.',
  'Aceleración y carrera: revisá el ángulo del tronco en salida (~35°–50° vs piso), extensión de cadera y codos cerca de 90°.':
    'Acceleration & sprint: check trunk angle at takeoff (~35°–50° vs floor), hip extension, and elbows near 90°.',
  'Remate en espacio reducido: verificá centro de gravedad bajo, rodilla de apoyo firme y recorrido corto del tobillo al impacto.':
    'Tight-space shot: check low center of gravity, stable plant knee, and compact ankle swing into contact.',
  'Frenada y cambio de dirección: controlá rodilla sin colapso hacia adentro, flexión de cadera y base de pies ancha.':
    'Decel & cut: avoid inward knee collapse, keep hips flexed, and maintain a wide stance.',
  'Control y pase con suela/interior: analizá inclinación del tronco sobre la pelota y alineación cadera–rodilla–tobillo.':
    'Sole/inside control & pass: check trunk lean over the ball and hip–knee–ankle alignment.',
  'Tiro en suspensión: buscá codo de tiro alineado (~85°–95° antes de soltar), muñeca cargada y rodillas en ~120°–140°.':
    'Jump shot: align shooting elbow (~85°–95° before release), loaded wrist, and knees around ~120°–140°.',
  'Impulso y bandeja: observá la flexión de la pierna de batida, elevación de rodilla libre y extensión del brazo en el punto alto.':
    'Takeoff & layup: check takeoff leg bend, free knee drive, and arm extension at the peak.',
  'Postura defensiva: chequeá cadera baja, rodillas ~100°–125° y tronco erguido (60°–75° vs piso) con peso equilibrado.':
    'Defensive stance: keep hips low, knees ~100°–125°, upright trunk (60°–75° vs floor), and balanced weight.',
  'Ataque / remate: revisá la carga de rodillas en batida (~105°–130°), apertura de hombro y codo del brazo ejecutor alto al contacto.':
    'Attack / spike: check knee load at takeoff (~105°–130°), shoulder draw, and high hitting elbow on contact.',
  'Mancheta / recepción: controlá rodillas flexionadas (~110°–135°), inclinación estable del tronco y plataforma de brazos plana.':
    'Forearm pass / receive: keep knees bent (~110°–135°), steady trunk angle, and a flat arm platform.',
  'Salto de bloqueo: medí la flexión previa simétrica de ambas rodillas, tronco vertical y extensión total de brazos sobre la red.':
    'Block jump: measure symmetric knee load, vertical trunk, and full arm reach over the net.',
  'Córner corto / arrastrada: analizá profundidad de la zancada, rodilla delantera flexionada (~95°–120°) y eje bajo de hombros.':
    'Penalty corner / drag flick: check lunge depth, front knee bend (~95°–120°), and low shoulder axis.',
  'Pegada / barrida: revisá separación de pies, inclinación del tronco hacia la bocha y rotación de cadera en el golpe.':
    'Hit / sweep: check foot spacing, trunk lean toward the ball, and hip rotation through impact.',
  'Postura defensiva baja: verificá cadera descendida, espalda firme sin encorvarse y alineación rodilla–tobillo en el desplazamiento.':
    'Low defensive stance: keep hips down, flat firm back, and knee–ankle alignment while sliding.',
  'Lanzamiento en salto: controlá carga de batida, armado del codo (~90° o más abierto) y rotación del tronco respecto a la cadera.':
    'Jump throw: check takeoff load, elbow cocking (~90° or wider), and trunk rotation relative to hips.',
  'Finta y cambio de dirección: observá flexión de rodilla en el apoyo de freno, inclinación del cuerpo y estabilidad de tobillo.':
    'Feint & cut: watch braking-leg knee bend, body lean, and ankle stability.',
  'Desplazamiento y contacto defensivo: buscá base ancha, centro de gravedad bajo y brazos activos cerca de la altura del hombro.':
    'Defensive slide & contact: keep a wide base, low center of gravity, and active arms near shoulder height.',

  // Cloud / Account / Club / Share Modals
  'Cuenta, Club y Permisos': 'Account, Club & Permissions',
  'Crear cuenta': 'Create account',
  'Recuperar clave': 'Reset password',
  'Tu nombre y apellido': 'Full name',
  'Correo electrónico': 'Email address',
  'Contraseña (mín. 6 caracteres)': 'Password (min. 6 characters)',
  'Ingresar con correo': 'Sign in with email',
  'o ingresá directo': 'or sign in directly',
  'Continuar con Google': 'Continue with Google',
  'Abrir en nueva pestaña para iniciar sesión': 'Open in a new tab to sign in',
  '¿Solo querés una sesión en vivo? Entrá con tu nombre sin registrarte →':
    'Just need a quick live session? Join with your name without signing up →',
  'Confirmá tu correo': 'Confirm your email',
  'para habilitar la sincronización en la nube y la creación o unión a clubes.':
    'to enable cloud sync and create or join clubs.',
  'Reenviar correo': 'Resend email',
  'Ya verifiqué': 'I have verified',
  'Mi Cuenta': 'My Account',
  'Club y Sub-usuarios': 'Club & Sub-users',
  'Compartir y QR': 'Share & QR',
  'Entrenador': 'Coach',
  'Sincronizado': 'Synced',
  'Perfil / Deporte': 'Profile / Sport',
  'Cerrar sesión': 'Sign out',
  'Prueba Gratis · 14 días': 'Free trial · 14 days',
  'Suscripción mensual configurable desde el perfil':
    'Monthly subscription managed from your profile',
  'Espacio activo': 'Active workspace',
  'Subir jugadas locales de este dispositivo a la nube':
    'Upload local plays from this device to the cloud',
  'Acceso Admin Full': 'Full Admin Access',
  'Vincular mail': 'Link email',
  'Club': 'Club',
  'Sub-usuarios asignados por deporte': 'Sub-users assigned by sport',
  'Solo Plan Club / Admin': 'Club Plan / Admin only',
  'Activar Plan Club': 'Activate Club Plan',
  'Nombre': 'Name',
  'Deporte asignado': 'Assigned sport',
  'Permiso': 'Role',
  'Entrenador (edita)': 'Coach (edits)',
  'Jugador (lectura)': 'Player (read-only)',
  'Crear / Asignar': 'Create / Assign',
  'Miembros activos del club': 'Active club members',
  'Unirme a un Club con un código': 'Join a Club with a code',
  'Unirme': 'Join',
  'Plantilla de jugadas del club': 'Club play card template',
  'Configurar plantilla': 'Configure template',
  'Crear nuevo Club o categoría': 'Create new Club or division',
  'Crear club': 'Create club',
  '¿Cómo compartir una sesión con código?': 'How to share a session with a code?',
  'Paso 1 · Elegí el permiso de quien se une': 'Step 1 · Choose joining role',
  'Jugador (solo lectura)': 'Player (read-only)',
  'Ve el playbook y la sesión en vivo sin editar':
    'Views the playbook and live session without editing',
  'Entrenador (lectura y escritura)': 'Coach (read & write)',
  'Edita jugadas, guarda y dirige en vivo': 'Edits plays, saves, and leads live sessions',
  'Paso 2 · Compartí este código, link directo o QR':
    'Step 2 · Share this code, direct link, or QR',
  'Código para Jugadores (solo lectura)': 'Player code (read-only)',
  'Copiar código': 'Copy code',
  'Copiar link directo': 'Copy direct link',
  'Generar código staff': 'Generate staff code',
  'Paso 3 · Cómo entra tu equipo a esta sesión:': 'Step 3 · How your team joins:',

  // Quick Live Modal
  'Sesión en vivo rápida': 'Quick live session',
  'No hace falta iniciar sesión: poné tu nombre y compartí la pizarra al instante.':
    'No sign-in required: enter your name and share the board instantly.',
  'Anfitrión en vivo': 'Live host',
  'Solo lectura para invitados': 'Read-only for guests',
  'Código para compartir': 'Share code',
  'Conectados ahora': 'Connected now',
  'Abrir pizarra en vivo': 'Open live board',
  'Finalizar sesión': 'End session',
  'Iniciar sesión': 'Sign in',
  'Tu nombre': 'Your name',
  'Permiso para quienes se unan': 'Role for guests',
  'Solo lectura (Jugadores)': 'Read-only (Players)',
  'Ven tus movimientos y trazos en vivo': 'See your moves and strokes live',
  'Pueden editar (Staff)': 'Can edit (Staff)',
  'Todos pueden mover fichas y dibujar': 'Everyone can move tokens and draw',
  'Código de la sesión': 'Session code',
  'Entrar a la sesión en vivo': 'Join live session',

  // Onboarding & Billing Modals
  'Configurá tu perfil, deporte y club': 'Set up your profile, sport, and club',
  '1. Elegí el deporte de tu cuenta (único por cuenta)':
    '1. Choose your account sport (one per account)',
  'Categoría / División': 'Category / Division',
  'Nombre de tu club o equipo': 'Your club or team name',
  '2. Plan de inicio recomendado': '2. Recommended starter plan',
  'Guardar y activar 14 días gratis': 'Save & start 14 free days',
  'Ver suscripciones': 'View plans',
  'Suscripción mensual Táctika': 'Táctika monthly subscription',
  'Estado: Prueba Gratis (14 días)': 'Status: Free Trial (14 days)',
  'Acceso completo durante la ventana de evaluación': 'Full access during the evaluation window',
  'Cuenta Admin Full activa': 'Full Admin account active',
  'Elegí tu plan mensual': 'Choose your monthly plan',
  '1 deporte por cuenta, PDF, GIF y modo vivo con QR':
    '1 sport per account, PDF, GIF, and live mode with QR',
  'Los 7 deportes + sub-usuarios manuales por deporte':
    'All 7 sports + manual sub-users per sport',
  'Medio de pago': 'Payment method',
  'Mercado Pago': 'Mercado Pago',
  'Débito automático ARS / cuotas locales': 'ARS auto-debit / local installments',
  'Tarjeta Internacional (Paddle)': 'International Card (Paddle)',
  'Visa / Mastercard / PayPal en USD': 'Visa / Mastercard / PayPal in USD',
  'Continuar al pago mensual': 'Continue to checkout',
  'Activar 14 días gratis': 'Start 14-day free trial',

  // Live Overlay, Token Edit, iOS, Assistant, Unsaved, Folder, Legal, Template, Import
  'Pizarra en vivo': 'Live board',
  '● Sesión compartida': '● Shared session',
  '📱 QR Plantel': '📱 Squad QR',
  '◀ Paso': '◀ Step',
  'Paso ▶': 'Step ▶',
  '✕ Salir': '✕ Exit',
  '✋ Mover fichas': '✋ Move tokens',
  '✏️ Lápiz libre': '✏️ Freehand pen',
  '↗ Flecha táctica': '↗ Tactical arrow',
  '↶ Deshacer trazo': '↶ Undo stroke',
  '🗑 Limpiar trazos': '🗑 Clear strokes',
  'Escaneá para unirte en vivo': 'Scan to join live',
  'Acceso solo lectura para jugadores del club': 'Read-only access for club players',
  'Copiar enlace': 'Copy link',
  'Editar ficha en cancha': 'Edit token on field',
  'Dorsal o número corto (máx. 4 caracteres)': 'Jersey or short number (max 4 chars)',
  'Nombre corto o rol (opcional)': 'Short name or role (optional)',
  'Guardar ficha': 'Save token',
  'Instalar Táctika en iPhone / iPad': 'Install Táctika on iPhone / iPad',
  'Para usar la pizarra a pantalla completa y sin conexión en iOS:':
    'To use the board full-screen and offline on iOS:',
  'Nueva consulta': 'New chat',
  'Enviar': 'Send',
  'Tenés cambios sin guardar': 'You have unsaved changes',
  'Si continuás ahora vas a perder las modificaciones recientes de la jugada actual.':
    'If you continue now you will lose recent edits to the current play.',
  'Nueva carpeta': 'New folder',
  'Nombre de la carpeta': 'Folder name',
  'Crear carpeta': 'Create folder',
  'Información legal y soporte': 'Legal information & support',
  'Términos': 'Terms',
  'Privacidad': 'Privacy',
  'Uso del servicio:': 'Use of service:',
  'Cuentas y suscripciones:': 'Accounts & subscriptions:',
  'Disponibilidad y responsabilidad:': 'Availability & liability:',
  'Datos recolectados:': 'Collected data:',
  'Seguridad y permisos:': 'Security & permissions:',
  'Audio y video con voz:': 'Audio & narrated video:',
  '¿Necesitás ayuda?': 'Need help?',
  'Soporte comercial y clubes:': 'Commercial & club support:',
  'Abrir asistente': 'Open assistant',
  'Cargar plantilla': 'Upload template',
  'Crear plantilla': 'Create template',
  'Imagen de plantilla': 'Template image',
  'Sin imagen cargada': 'No image loaded',
  'Margen superior': 'Top margin',
  'Margen inferior': 'Bottom margin',
  'Márgenes laterales': 'Side margins',
  'Mostrar nombre de la jugada arriba': 'Show play name on top',
  'Mostrar texto debajo de cada paso': 'Show text under each step',
  'Fondo': 'Background',
  'Encabezado': 'Header',
  'Acento': 'Accent',
  'Texto': 'Text',
  'Tipografía': 'Typography',
  'Usando tipografía integrada': 'Using built-in typography',
  'Imagen de fondo (opcional)': 'Background image (optional)',
  'Sin imagen de fondo': 'No background image',
  'Opacidad de imagen de fondo': 'Background image opacity',
  'Logos de sponsors (máx. 4)': 'Sponsor logos (max 4)',
  'Sin sponsors agregados': 'No sponsors added',
  'Título del encabezado (opcional)': 'Header title (optional)',
  'Texto del pie de página': 'Footer text',
  'Marco de las canchas': 'Field frame style',
  'Redondeado con borde de acento': 'Rounded with accent border',
  'Recto con borde de acento': 'Sharp with accent border',
  'Sin borde': 'No border',
  'Mostrar escudo': 'Show crest',
  'Mostrar pie': 'Show footer',
  'Mostrar pasos': 'Show steps',
  'Vista previa en vivo': 'Live preview',
  'Descargar PNG de prueba': 'Download test PNG',
  'Guardar plantilla': 'Save template',
  'Elegí cómo querés sumar jugadas a tu Playbook actual:':
    'Choose how to add plays to your current Playbook:',
  'Arrastrá una foto de pizarra, captura o PDF':
    'Drag a whiteboard photo, screenshot, or PDF',
  'Subir imagen o PDF': 'Upload image or PDF',
  'Sacar foto con la cámara': 'Take photo with camera',
  'Desde respaldo de Táctika': 'From Táctika backup',
  'Archivo seleccionado': 'Selected file',
  'Listo para analizar': 'Ready to analyze',
  'Cambiar archivo': 'Change file',
  '↺ Rotar 90°': '↺ Rotate 90°',
  '↻ Rotar 90°': '↻ Rotate 90°',
  'Resetear encuadre': 'Reset framing',
  'Recorte horizontal': 'Horizontal crop',
  'Recorte vertical': 'Vertical crop',
  'Analizar jugada': 'Analyze play',
  'Ver original': 'View original',
  'Vista previa en la cancha': 'Preview on field',
  '↔ Espejar': '↔ Mirror',
  'Imagen original enviada': 'Original uploaded image',
  'Nombre de la jugada': 'Play name',
  'Deporte': 'Sport',
  'Modo': 'Mode',
  'Fase': 'Phase',
  'Probar otra foto': 'Try another photo',
  'Guardar en el Playbook': 'Save to Playbook',
  '+ Grupo': '+ Group',
  'Plantel total': 'Full roster',
  'Rutinas Gym': 'Gym routines',
  'Exportar CSV': 'Export CSV',
  'Plantel total y gestión': 'Full roster & management',
  'Asistencia grupal': 'Group attendance',
  'Rutinas de gimnasio': 'Gym routines',
  '+ Agregar jugador': '+ Add player',
  'Exportar plantilla': 'Export template',
  'Importar plantilla': 'Import template',
  'Exportar plantilla CSV': 'Export template',
  'Importar CSV': 'Import template',
  'Cargar datos': 'Load details',
  'Editar perfil': 'Edit profile',
  'Faltan datos': 'Details pending',
  'Marcar todos Presente': 'Mark all Present',
  'Guardar asistencia': 'Save attendance',
  '+ Nueva rutina': '+ New routine',
  'Título de la rutina': 'Routine title',
  'Grupo destinatario': 'Target group',
  'Foco / Bloque': 'Focus / Block',
  'Fecha de actualización': 'Updated date',
  'Ejercicios': 'Exercises',
  '+ Ejercicio': '+ Exercise',
  'Indicaciones del entrenador': 'Coach notes',
  'Subir archivo (PDF / imagen)': 'Upload file (PDF / image)',
  'Guardar rutina': 'Save routine',
  'Enviar por WhatsApp': 'Send via WhatsApp',
  'Enviar por Mail': 'Send via Email',
  'Copiar texto': 'Copy text',
  'Ver perfil': 'View profile',
  'Perfil': 'Profile',
  'Subir foto 4×4': 'Upload 4×4 photo',
  'Quitar foto': 'Remove photo',
  'Datos': 'Profile',
  'Asistencia': 'Attendance',
  'Médico': 'Medical',
  'Gimnasio': 'Gym',
  'Estadísticas': 'Stats',
  'Guardar perfil': 'Save profile',
  'Eliminar jugador': 'Delete player',
  'Apto / Disponible': 'Fit / Available',
  'Diferenciado': 'Modified training',
  'Lesionado': 'Injured',
  'Baja temporal': 'Unavailable',
  'Crear usuario sin suscripción (por deporte)': 'Create free user (by sport)',
  'Crear usuario': 'Create user',
  'Equipo y plantel': 'Team & roster',
  'Crear usuarios': 'Create users',
  'Crear y configurar usuarios': 'Create & configure users',
  'Crear / Habilitar usuario': 'Create / Enable user',
  'Usuarios configurados': 'Configured users',
  'Nuevo usuario (sin suscripción)': 'New user (no subscription)',
  'Deporte habilitado': 'Enabled sport',
  'Club base': 'Base club',
  'Se creará club base al guardar': 'Base club created on save',
  'Ya verifiqué mi correo': 'I verified my email',
  'Ver Plan Club': 'View Club Plan',
  'Físico / Lesiones': 'Physical / Injuries',
  'Envíos masivos': 'Bulk send',
  'Sincronizar fichas': 'Sync player forms',
  'Preparar envío masivo': 'Prepare bulk send',
  'Enviar Mail masivo (CCO)': 'Send bulk email (BCC)',
  'Copiar mensaje grupal': 'Copy group message',
  'Abrir WhatsApp grupal': 'Open group WhatsApp',
  'Descargar PDF rutina': 'Download routine PDF',
  'Copiar link jugador': 'Copy player link',
  'WhatsApp ficha': 'WhatsApp form',
  'Lesiones y molestias físicas': 'Injuries & physical discomforts',
  'Con molestia / Diferenciado': 'Minor discomfort / Modified',
  'Club vinculado (opcional)': 'Linked club (optional)',
  'Nombre del nuevo club': 'New club name',
  '+ Crear y vincular a un club nuevo': '+ Create & link new club',
  'Crear club base al guardar': 'Create base club on save',
  'Datos manuales adicionales': 'Additional manual fields',
  'Registros / aclaraciones manuales': 'Manual notes / records',
  'Otros datos físicos / controles manuales': 'Additional physical / checkup data',
  'Datos / objetivos manuales de gimnasio': 'Manual gym data / goals',
  'Métricas manuales de partido': 'Custom match metrics',
  'Otros datos / observaciones puntuales': 'Other custom stats / notes',
  '+ Agregar dato': '+ Add field',
  '+ Agregar métrica': '+ Add metric',
  'Copiar invitación': 'Copy invite',
  'Enviar por WhatsApp ↗': 'Send via WhatsApp ↗',
  'Invitar': 'Invite',
  'Editar': 'Edit',
  'Guardar cambios': 'Save changes',
  'Restablecer contraseña': 'Reset password',
  'Deshabilitar usuario': 'Disable user',
  'Habilitar usuario': 'Enable user',
  'Reenviar invitación': 'Resend invite',
  'Métricas de partido': 'Match metrics',
  'Restaurar predeterminadas': 'Restore defaults',
  'Partidos y stats': 'Matches & stats',
  '+ Nuevo partido': '+ New match',
  'Guardar partido y replicar a jugadores': 'Save match & sync to players',
  'Evolución de valoración': 'Rating trend',
  'Local': 'Home',
  'Visitante': 'Away',
  'Neutral': 'Neutral',
  'Aciertos / Intentos (%)': 'Made / Attempts (%)',
  'Promedio por partido': 'Per-match average',
  'Suma total': 'Total sum'
};

// Pattern-based translations for dynamic text nodes (counts, steps, sport card buttons, etc.).
const EN_PATTERNS = [
  [/^Probar pizarra de (.+)$/i, (_, s) => `Try ${translateSportLower(s)} board`],
  [/^Deporte asignado:\s*(.+)$/i, (_, s) => `Assigned sport: ${ES_TO_EN[s.trim()] || s}`],
  [/^Paso\s+(\d+)\s*\/\s*(\d+)$/i, 'Step $1 / $2'],
  [/^(\d+)\s+pasos?$/i, (_, n) => `${n} ${n === '1' ? 'step' : 'steps'}`],
  [/^(\d+)\s+guardadas?$/i, '$1 saved'],
  [/^(\d+)\s+elegidas?$/i, '$1 selected'],
  [/^(\d+)\s*\/\s*(\d+)\s+con nombre$/i, '$1 / $2 named'],
  [/^Vista por\s+(\d+)\s+miembros? del club$/i, (_, n) => `Viewed by ${n} club ${n === '1' ? 'member' : 'members'}`],
  [/^Playbook\s+\((\d+)\)$/i, 'Playbook ($1)'],
  [/^Todas\s+\((\d+)\)$/i, 'All ($1)'],
  [/^Equipo\s+\((\d+)\)$/i, 'Team ($1)'],
  [/^Ataque\s+\((\d+)\)$/i, 'Attack ($1)'],
  [/^Defensa\s+\((\d+)\)$/i, 'Defense ($1)'],
  [/^Inicio:\s*#(\d+)\s+listo en el touch con pelota$/i, 'Start: #$1 ready at line-out with ball'],
  [/^(\d+\.\d+s)\s*\/\s*(\d+\.\d+s)\s*·\s*c\.(\d+)$/i, '$1 / $2 · f.$3']
];

function translateSportLower(s) {
  const map = {
    rugby: 'rugby',
    'fútbol': 'football',
    futbol: 'football',
    futsal: 'futsal',
    'básquet': 'basketball',
    basquet: 'basketball',
    'vóley': 'volleyball',
    voley: 'volleyball',
    hockey: 'hockey',
    handball: 'handball'
  };
  return map[String(s || '').trim().toLowerCase()] || s;
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'NOSCRIPT', 'TEXTAREA']);

const origTextMap = new WeakMap();
const origAttrMap = new WeakMap();

let currentLang = loadStoredLang();
let observer = null;
let applying = false;

function loadStoredLang() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && SUPPORTED_LANGS.has(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'es';
}

function translateString(raw) {
  if (!raw || typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  if (ES_TO_EN[trimmed]) {
    const lead = raw.slice(0, raw.indexOf(trimmed));
    const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
    return lead + ES_TO_EN[trimmed] + trail;
  }

  for (let i = 0; i < EN_PATTERNS.length; i += 1) {
    const [re, rep] = EN_PATTERNS[i];
    if (re.test(trimmed)) {
      const lead = raw.slice(0, raw.indexOf(trimmed));
      const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
      return lead + trimmed.replace(re, rep) + trail;
    }
  }
  return raw;
}

function shouldSkipElement(el) {
  if (!el || el.nodeType !== 1) return false;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.hasAttribute('data-no-i18n')) return true;
  if (el.closest && el.closest('[data-no-i18n]')) return true;
  return false;
}

function processTextNode(node, lang) {
  const parent = node.parentElement;
  if (!parent || shouldSkipElement(parent)) return;
  const current = node.nodeValue || '';
  if (!current.trim()) return;

  if (lang === 'en') {
    const saved = origTextMap.get(node);
    const source = saved !== undefined ? saved : current;
    const translated = translateString(source);
    if (translated !== source) {
      if (saved === undefined) origTextMap.set(node, current);
      if (current !== translated) node.nodeValue = translated;
    }
  } else {
    const saved = origTextMap.get(node);
    if (saved !== undefined && current !== saved) {
      node.nodeValue = saved;
    }
  }
}

function processElementAttrs(el, lang) {
  if (!el || el.nodeType !== 1 || el.hasAttribute('data-no-i18n')) return;
  if (el.closest && el.closest('[data-no-i18n]')) return;

  let savedMap = origAttrMap.get(el);
  for (let i = 0; i < ATTRS.length; i += 1) {
    const attr = ATTRS[i];
    if (!el.hasAttribute(attr)) continue;
    const current = el.getAttribute(attr) || '';
    if (!current.trim()) continue;

    if (lang === 'en') {
      const source = savedMap && savedMap[attr] !== undefined ? savedMap[attr] : current;
      const translated = translateString(source);
      if (translated !== source) {
        if (!savedMap) {
          savedMap = {};
          origAttrMap.set(el, savedMap);
        }
        if (savedMap[attr] === undefined) savedMap[attr] = current;
        if (current !== translated) el.setAttribute(attr, translated);
      }
    } else if (savedMap && savedMap[attr] !== undefined && current !== savedMap[attr]) {
      el.setAttribute(attr, savedMap[attr]);
    }
  }
}

function applySubtree(root, lang) {
  if (!root) return;
  if (root.nodeType === 3) {
    processTextNode(root, lang);
    return;
  }
  if (root.nodeType !== 1 && root.nodeType !== 11) return;

  if (root.nodeType === 1) {
    if (SKIP_TAGS.has(root.tagName) || root.hasAttribute('data-no-i18n')) return;
    processElementAttrs(root, lang);
  }

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    null
  );
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === 3) {
      processTextNode(node, lang);
    } else if (node.nodeType === 1) {
      processElementAttrs(node, lang);
    }
    node = walker.nextNode();
  }
}

function updateMeta(lang) {
  const meta = META_BY_LANG[lang] || META_BY_LANG.es;
  document.documentElement.lang = lang;
  document.title = meta.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', meta.description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', meta.title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', meta.description);
}

function updateSwitchButtons(lang) {
  document.querySelectorAll('[data-lang-switch]').forEach((btn) => {
    const isActive = btn.dataset.langSwitch === lang;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

function applyLanguage(lang, emit = false) {
  applying = true;
  if (observer) observer.disconnect();
  try {
    updateMeta(lang);
    updateSwitchButtons(lang);
    applySubtree(document.body, lang);
  } finally {
    if (observer && lang === 'en') {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
    applying = false;
  }
  if (emit) {
    window.dispatchEvent(new CustomEvent('tactika:lang-change', { detail: { lang } }));
  }
}

export function getLang() {
  return currentLang;
}

export function t(esText) {
  return currentLang === 'en' ? translateString(esText) : esText;
}

export function setLang(nextLang) {
  const normalized = SUPPORTED_LANGS.has(nextLang) ? nextLang : 'es';
  if (normalized === currentLang) {
    updateSwitchButtons(currentLang);
    return currentLang;
  }
  currentLang = normalized;
  try {
    window.localStorage.setItem(STORAGE_KEY, currentLang);
  } catch {
    // ignore storage errors
  }
  applyLanguage(currentLang, true);
  return currentLang;
}

export function initI18n() {
  observer = new MutationObserver((mutations) => {
    if (applying || currentLang !== 'en') return;
    applying = true;
    observer.disconnect();
    try {
      for (let i = 0; i < mutations.length; i += 1) {
        const m = mutations[i];
        if (m.type === 'characterData') {
          const target = m.target;
          const val = (target.nodeValue || '').trim();
          if (val && (ES_TO_EN[val] || EN_PATTERNS.some(([re]) => re.test(val)))) {
            origTextMap.set(target, target.nodeValue);
          }
          processTextNode(target, 'en');
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => applySubtree(n, 'en'));
        }
      }
    } finally {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
      applying = false;
    }
  });

  document.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-lang-switch]') : null;
    if (!btn) return;
    ev.preventDefault();
    setLang(btn.dataset.langSwitch || 'es');
  });

  updateSwitchButtons(currentLang);
  if (currentLang === 'en') {
    applyLanguage('en', false);
  }

  return { getLang, setLang, t };
}
