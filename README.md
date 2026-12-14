# Pizarra Táctica de Rugby · Line-Out y Equipo Completo

Aplicación web autocontenida en un único archivo (`index.html`) para diseñar, animar, guardar y compartir jugadas de rugby tanto en **Line-Out** como en **Equipo completo por Células**. Funciona en computadora y pantalla táctil (mouse y touch).

---

## Cómo publicar en GitHub Pages y compartir el link

El proyecto está listo para funcionar en **GitHub Pages** sin configuración adicional (incluye `.nojekyll`, rutas relativas en Vite, workflow automático `.github/workflows/deploy-pages.yml` y un `index.html` autocontenido en la raíz):

### Opción rápida (sin usar consola, directo desde GitHub)
1. Creá un repositorio nuevo (público) en GitHub, por ejemplo `pizarra-rugby`.
2. Subí los archivos del proyecto (o al menos `index.html` y `.nojekyll`) a la rama `main`.
3. En el repositorio, entrá a **Settings → Pages**.
4. En **Build and deployment → Source**, elegí **Deploy from a branch**, seleccioná la rama **`main`** y la carpeta **`/ (root)`**, y tocá **Save**.
5. En 1–2 minutos GitHub te va a mostrar el enlace público:
   `https://TU-USUARIO.github.io/pizarra-rugby/`

### Opción automática con GitHub Actions
Si subís todo el repositorio completo a GitHub, también podés elegir **Source: GitHub Actions** en **Settings → Pages**; el archivo `.github/workflows/deploy-pages.yml` compila y publica la web automáticamente cada vez que actualices la rama `main`.

### Otras formas de compartir
- **Enlace directo a una jugada:** Tocá **Copiar enlace** arriba a la derecha (o **Link** al lado de cualquier jugada guardada en el Playbook). Eso copia una URL con la jugada incluida (`#play=...`); cualquier persona que abra ese link en la web verá la jugada cargada al instante sin necesidad de servidor ni base de datos.
- **Archivo único offline (`index.html`):** Podés enviar `index.html` por WhatsApp o mail para que lo abran directo en cualquier navegador.
- **Lámina de secuencia (PNG):** Tocá **Descargar PNG** arriba a la derecha (o el botón **PNG** al lado de cualquier jugada guardada en el Playbook) para descargar una imagen limpia con todos los pasos de la secuencia, flechas de carrera y recorrido de la pelota.
- **Secuencia animada (GIF):** Tocá **Descargar GIF** en la barra de secuencia (o el botón **GIF** junto a cualquier jugada del Playbook con 2 o más pasos) para generar un GIF liviano listo para enviar por WhatsApp o redes.
- **Playbook editable (JSON):** En la pestaña **Playbook**, tocá **Exportar JSON** para enviar el archivo `.json` a otro entrenador o jugador; esa persona lo carga con **Importar JSON** y puede editar todas las jugadas en su propia pizarra.

---

## Modos de pizarra

En la parte superior de la cancha podés alternar entre dos modos:

### 1. Modo Line-Out
- **Cancha reglamentaria:** Muestra zona de touch, línea de touch, líneas de `5 m`, `15 m`, referencia de `25 m` y dirección de ataque.
- **Hilera ajustable (`3` a `7`):** Acomoda automáticamente la cantidad de jugadores en la hilera de tu equipo (fichas azules) y del equipo rival (fichas rojas fijas).
- **Distribuir parejo (`5m–15m`):** Reparte de manera equidistante a los jugadores de la hilera entre las líneas de 5 m y 15 m, respetando el orden horizontal en el que los hayas ubicado.
- **Acomodar todo:** Restablece la formación base completa (incluido `#2` lanzador, `#9` medio scrum y `#10` apertura).
- **Mostrar / Ocultar rival:** Oculta o muestra las fichas rojas tanto en la pizarra interactiva como en las imágenes PNG y GIF exportadas.
- **Guías de alineación horizontal:** Al arrastrar una ficha azul cerca de la línea base o de la fila de otro compañero, se alinea automáticamente con una guía visual.

### 2. Modo Equipo completo · Células
- **Cancha completa de ataque:** Incluye ingoal / línea de try, `22 m`, `10 m`, `50 m`, touchlines y referencias de `5 m` y `15 m`.
- **Configuración manual de Células (pestaña `Células`):**
  - Creá nuevas células con **+ Nueva célula** o editá las existentes.
  - Cambiá el nombre, elegí el color identificatorio y ocultá o mostrá cada célula individualmente.
  - Tocá los números del **#1 al #15** para asignar o quitar manualmente qué jugadores participan en cada célula.
  - Usá **Agrupar pod** para acomodar automáticamente a los integrantes de esa célula en formación de ataque sobre la cancha.
  - Alterná entre **Mostrar todos (15)** o **Solo en células** desde la barra superior de la cancha.

---

## Portador de la pelota

En la barra inferior de la cancha (**Pelota en:**) podés elegir:
- **Libre:** Desacopla la pelota para arrastrarla manualmente a cualquier punto de la cancha.
- **Número de jugador (`#1`–`#15`):** Acopla la pelota al jugador elegido; al arrastrar al jugador, la pelota se mueve con él.

---

## Cómo armar una secuencia paso a paso

Cada jugada se construye como una línea de tiempo de momentos:

1. **Configurá el Paso 1 (Inicio):** Acomodá los jugadores en su posición inicial y seleccioná quién tiene la pelota.
2. **Agregá el siguiente momento:** Escribí una breve descripción (opcional) y tocá **+ Nuevo paso** (o **+ Nuevo paso con portador actual**).
3. **Mové las fichas y la pelota:** Arrastrá a los jugadores hacia donde corren o saltan en ese momento y cambiá el portador de la pelota si hay pase o lanzamiento.
   - Las **flechas amarillas** muestran el desplazamiento de cada jugador respecto al paso anterior.
   - Las **flechas celestes punteadas** muestran el recorrido de la pelota y **se mantienen acumuladas** a lo largo de toda la secuencia para ver por dónde pasó el juego.
4. **Revisá o animá la jugada:** Usá **◀ / ▶** para recorrer paso por paso, tocá cualquier paso en la lista para editarlo, reordenalos con **↑ / ↓**, o tocá **▶ Reproducir** para ver la animación fluida en pantalla.

---

## Playbooks locales (`localStorage`)

- **Club y logo del equipo:** Podés cargar el nombre de tu club y subir su **escudo o logo** en la pestaña **Playbook** para incluirlos en la portada y encabezado del PDF.
- **Playbooks separados:** Las jugadas de **Line-Out** y las de **Equipo completo (Células)** se guardan y ordenan por separado en sus propias pestañas dentro de **Playbook**.
- **Dónde se guardan las jugadas:** Todas las jugadas creadas, su orden, el nombre del club y el logo se guardan localmente en la memoria del navegador (`localStorage`) de ese dispositivo, sin necesidad de cuenta ni internet. Para respaldar o llevar tus jugadas a otro dispositivo, usá **Exportar JSON**.
- **Guardar / Ordenar:** Guardá jugadas nuevas o duplicadas, y reordenalas arrastrando desde el ícono de agarre (**⋮⋮**) o usando las flechas **↑ / ↓** (el mismo orden se usa al exportar el PDF).
- **Descargar Playbook PDF:** Elegí si querés exportar **Line-Out**, **Equipo** o **Unificado** (ambos en un mismo documento con secciones separadas, portada con logo, índice con números de página, aclaraciones e imágenes paso a paso).
- **Cargar / Borrar / Compartir:** Desde **Playbook**, podés cargar cualquier jugada, descargarla en **PNG** o **GIF**, copiar su **Link** web o borrarla.
