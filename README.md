# Pizarra Táctica de Rugby · Line-Out y Equipo Completo

Aplicación web autocontenida en un único archivo (`index.html`) para diseñar, animar, guardar y compartir jugadas de rugby tanto en **Line-Out** como en **Equipo completo por Células**. Funciona en computadora y pantalla táctil (mouse y touch).

---

## Cómo compartir la aplicación

Tenés dos formas principales de compartirla:

1. **Por enlace web:** Compartiendo la URL pública de la aplicación publicada (por ejemplo, el enlace compartido de AI Studio o cualquier hosting estático como GitHub Pages, Netlify o Vercel).
2. **Enviando el archivo `index.html`:** Como toda la aplicación está escrita dentro de un único archivo `index.html` autocontenido, podés enviarlo por WhatsApp, correo o Drive; la otra persona solo tiene que descargarlo y abrirlo en su navegador (Chrome, Edge, Safari o Firefox), incluso sin conexión a internet.

### Cómo compartir jugadas ya armadas
- **Imagen estática (PNG):** Tocá **Descargar PNG** arriba a la derecha para bajar una lámina limpia del paso actual (sin controles ni guías de edición).
- **Secuencia animada (GIF):** En la barra de secuencia, tocá **Descargar GIF** para generar un GIF liviano con toda la jugada en movimiento, listo para enviar por WhatsApp o redes.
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

## Playbook local (`localStorage`)

- **Guardar jugada:** Guarda los cambios en la jugada activa dentro del navegador.
- **Guardar como nueva:** Duplica la jugada actual como una nueva entrada en el Playbook.
- **Cargar / Borrar:** Desde la pestaña **Playbook**, podés cargar cualquier jugada guardada (cambiando automáticamente al modo Line-Out o Equipo completo según corresponda) o borrarla.
