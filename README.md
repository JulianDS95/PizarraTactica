# Pizarra Táctica de Rugby · Line-Out y Equipo Completo

Aplicación web autocontenida en un único archivo (`index.html`) para diseñar, animar, guardar y compartir jugadas de rugby tanto en **Line-Out** como en **Equipo completo por Células**. Funciona en computadora y pantalla táctil (mouse y touch).

---

## Cómo publicar en GitHub Pages y compartir el link

El proyecto está listo para funcionar en **GitHub Pages** sin configuración adicional (incluye `.nojekyll`, rutas relativas en Vite, workflow automático `.github/workflows/deploy-pages.yml` y un `index.html` autocontenido en la raíz):

### Opción rápida (sin usar consola, directo desde GitHub)
1. Creá un repositorio nuevo (público) en GitHub, por ejemplo `pizarra-rugby`.
2. Subí los archivos del proyecto (`index.html`, `.nojekyll` y `firebase-applet-config.json` si querés usar sincronización en la nube) a la rama `main`.
3. En el repositorio, entrá a **Settings → Pages**.
4. En **Build and deployment → Source**, elegí **Deploy from a branch**, seleccioná la rama **`main`** y la carpeta **`/ (root)`**, y tocá **Save**.
5. En 1–2 minutos GitHub te va a mostrar el enlace público:
   `https://TU-USUARIO.github.io/pizarra-rugby/`

### Opción automática con GitHub Actions
Si subís todo el repositorio completo a GitHub, también podés elegir **Source: GitHub Actions** en **Settings → Pages**; el archivo `.github/workflows/deploy-pages.yml` compila y publica la web automáticamente cada vez que actualices la rama `main`.

### Otras formas de compartir
- **Sesión compartida en vivo bajo el mismo Club (2 o más personas en tiempo real):** Tocá **Compartir sesión** en la barra superior (o **Nube / Club** dentro de la pestaña **Playbook**) para iniciar sesión con Google, crear o activar un **Club**, iniciar una **sesión en vivo** y copiar el enlace directo (`#club=...&live=1`). Cualquier compañero del staff que abra ese link entra automáticamente al mismo club con permiso de **Entrenador** (edición compartida), ve quién está conectado en la barra superior y trabaja en vivo sobre las fichas, pasos y trazos del **Modo vivo** (con opción de alternar entre **Co-edición: Sí** o **Solo anfitrión**).
- **Invitaciones diferenciadas (Staff vs. Plantel):** Dentro de **Nube / Club** tenés dos códigos y links separados: uno para **Staff / Co-entrenadores** (con permiso de edición y co-edición en vivo) y otro para **Plantel / Jugadores** (acceso en vivo y al Playbook del club en modo solo lectura). El creador del club también puede cambiar roles o quitar miembros en cualquier momento.
- **Enlace directo a una jugada:** Tocá **Copiar enlace** arriba a la derecha (o **Link** al lado de cualquier jugada guardada en el Playbook). Eso copia una URL con la jugada incluida (`#play=...`); cualquier persona que abra ese link en la web verá la jugada cargada al instante sin necesidad de servidor ni base de datos.
- **Archivo único offline (`index.html`):** Podés enviar `index.html` por WhatsApp o mail para que lo abran directo en cualquier navegador con guardado local.
- **Lámina de secuencia (PNG):** Tocá **Descargar PNG** arriba a la derecha (o el botón **PNG** al lado de cualquier jugada guardada en el Playbook) para descargar una imagen limpia con todos los pasos de la secuencia, flechas de carrera y recorrido de la pelota.
- **Secuencia animada (GIF):** Tocá **Descargar GIF** en la barra de secuencia (o el botón **GIF** junto a cualquier jugada del Playbook con 2 o más pasos) para generar un GIF liviano listo para enviar por WhatsApp o redes.
- **Playbook editable (JSON):** En la pestaña **Playbook**, tocá **Exportar JSON** para enviar el archivo `.json` a otro entrenador o jugador; esa persona lo carga con **Importar JSON** y puede editar todas las jugadas en su propia pizarra.

---

## Modos de pizarra

En la parte superior de la cancha podés alternar entre dos modos, y dentro de cada jugada elegir la fase **Ataque** o **Defensa**:

### 1. Modo Line-Out
- **Cancha reglamentaria:** Muestra zona de touch, línea de touch, líneas de `5 m`, `15 m`, referencia de `25 m` y dirección de **Ataque** o **Defensa**.
- **Hilera ajustable (`3` a `7`):** Acomoda automáticamente la cantidad de jugadores en la hilera de tu equipo (fichas azules) y del equipo rival (fichas rojas móviles).
- **Distribuir parejo (`5m–15m`):** Reparte de manera equidistante a los jugadores de la hilera entre las líneas de 5 m y 15 m, respetando el orden horizontal en el que los hayas ubicado.
- **Acomodar todo:** Restablece la formación base completa (incluido `#2` lanzador, `#9` medio scrum y `#10` apertura).
- **Rivales móviles por paso y Mostrar / Ocultar rival:** Arrastrá las fichas rojas en cualquier paso para simular marcas o deslizamientos defensivos (con flechas rosadas de trayectoria e interpolación en reproducción y GIF), u ocultalas tanto en pantalla como en PNG, GIF y PDF.
- **Guías de alineación horizontal:** Al arrastrar una ficha cerca de la línea base o de la fila de otro compañero, se alinea automáticamente con una guía visual.

### 2. Modo Equipo completo · Células
- **Cancha completa (Ataque y Defensa):** Incluye ingoal / línea de try, `22 m`, `10 m`, `50 m`, touchlines y referencias de `5 m` y `15 m`.
- **Configuración manual de Células (pestaña `Células`):**
  - Creá nuevas células con **+ Nueva célula** o editá las existentes.
  - Cambiá el nombre, elegí el color identificatorio y ocultá o mostrá cada célula individualmente.
  - Tocá los números del **#1 al #15** para asignar o quitar manualmente qué jugadores participan en cada célula.
  - Usá **Agrupar pod** para acomodar automáticamente a los integrantes de esa célula en formación de ataque sobre la cancha.
  - Alterná entre **Mostrar todos (15)** o **Solo en células** desde la barra superior de la cancha.

---

## Modo Pizarra en Vivo (Charla técnica)

Tocá **Modo vivo** en la barra superior para abrir la cancha en pantalla completa sin distracciones:
- **Dibujo libre y flechas tácticas:** Usá **Lápiz libre** o **Flecha táctica** en 4 colores de alto contraste, con botones **Deshacer trazo** y **Limpiar trazos**.
- **Mover fichas en vivo:** Cambiá a **Mover fichas** para reubicar jugadores o pelota directamente durante la charla sin borrar tus trazos.
- **Control de secuencia:** Avanzá o retrocedé pasos (también con teclas `←` / `→` y `Esc` para salir) o tocá **Reproducir**.

---

## Portador de la pelota

En la barra inferior de la cancha (**Pelota en:**) podés elegir:
- **Libre:** Desacopla la pelota para arrastrarla manualmente a cualquier punto de la cancha.
- **Número de jugador (`#1`–`#15`):** Acopla la pelota al jugador elegido; al arrastrar al jugador, la pelota se mueve con él.

---

## Cómo armar una secuencia paso a paso

Cada jugada se construye como una línea de tiempo de momentos:

1. **Configurá el Paso 1 (Inicio):** Acomodá los jugadores (propios y rivales) en su posición inicial y seleccioná quién tiene la pelota.
2. **Agregá o duplicá momentos:** Escribí una breve descripción (opcional) y tocá **+ Nuevo paso** (o **+ Nuevo paso con portador actual**), o duplicá cualquier paso existente con **⧉**.
3. **Mové las fichas y la pelota:** Arrastrá a los jugadores propios y rivales hacia donde corren o marcan en ese momento y cambiá el portador de la pelota si hay pase o lanzamiento.
   - Las **flechas amarillas** muestran el desplazamiento de cada jugador propio respecto al paso anterior.
   - Las **flechas rosadas** muestran el desplazamiento de las fichas rivales respecto al paso anterior.
   - Las **flechas celestes punteadas** muestran el recorrido de la pelota y **se mantienen acumuladas** a lo largo de toda la secuencia para ver por dónde pasó el juego.
4. **Deshacer / Rehacer:** Usá los botones **↶ Deshacer** / **↷ Rehacer** sobre la cancha o los atajos `Ctrl/Cmd+Z` y `Ctrl/Cmd+Y`.
5. **Revisá o animá la jugada:** Usá **◀ / ▶** para recorrer paso por paso, tocá cualquier paso en la lista para editarlo, reordenalos con **↑ / ↓**, o tocá **▶ Reproducir** para ver la animación fluida en pantalla.

---

## Playbooks locales (`localStorage`) y en la nube

- **Club y logo del equipo:** Podés cargar el nombre de tu club y subir su **escudo o logo** en la pestaña **Playbook** para incluirlos en la portada y encabezado del PDF (y sincronizarlos en tu cuenta o Club).
- **Playbooks separados y diferenciados:** Las jugadas de **Line-Out** y las de **Equipo completo (Células)** se organizan en pestañas separadas, y cada jugada se etiqueta e identifica como **Ataque** o **Defensa** (con filtros rápidos en la lista de Playbook y al exportar).
- **Nueva jugada desde cero:** Al tocar **Nueva jugada** (o **+ Nueva de cero** en el editor), se limpia la jugada activa y se inicia una pizarra limpia de 1 paso manteniendo el modo y la fase (**Ataque** o **Defensa**) elegidos.
- **Dónde se guardan las jugadas y cómo verlas en otro dispositivo:** Sin cuenta iniciada, las jugadas y el logo se guardan en el navegador (`localStorage`). Si iniciás sesión con Google desde **Nube / Club**, tu Playbook se sincroniza automáticamente en Firestore entre todos tus dispositivos (y podés subir tus jugadas locales existentes en un clic). También podés usar **Exportar JSON** / **Importar JSON** o **Copiar enlace** en cualquier momento.
- **Guardar / Ordenar:** Guardá jugadas nuevas o duplicadas, y reordenalas arrastrando desde el ícono de agarre (**⋮⋮**) o usando las flechas **↑ / ↓** (el mismo orden se usa al exportar el PDF, incluso cuando filtrás por Ataque o Defensa).
- **Descargar Playbook PDF / GIF de todas:** Elegí **Line-Out**, **Equipo** o **Unificado**, filtrá por **Todas**, **Ataque** o **Defensa**, y descargá el **PDF** (con portada, logo, índice y **cada jugada comenzando en una hoja nueva**) o un **GIF animado con todas las jugadas** en secuencia.
- **Cargar / Borrar / Compartir:** Desde **Playbook**, podés cargar cualquier jugada, descargarla individualmente en **PNG** o **GIF**, copiar su **Link** web o borrarla.
- **Diseño adaptativo (PC, tablet y celular):** La barra de portador de pelota se desliza horizontalmente en pantallas chicas, las tarjetas y controles tienen zonas táctiles ampliadas y el arrastre de fichas sobre la cancha amplía el radio de toque con un halo visual para ubicarlas con precisión con el dedo.
