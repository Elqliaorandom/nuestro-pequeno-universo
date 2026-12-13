# Nuestro pequeño universo ♡

Una página web estática en pixel art: un paisaje nocturno con un sauce tallado, un buzón con cartas, música, sonidos del bosque, una cabaña en la que se puede entrar y un minijuego. Es HTML, CSS y JavaScript puro, sin servidor propio ni dependencias.

> **`scripts/config.js` y `cartas.json` son personales.** El ZIP no los trae para no pisar los tuyos. Si es una instalación nueva, créalos copiando los ejemplos:
> - `scripts/config.ejemplo.js` → `scripts/config.js`
> - `cartas.ejemplo.json` → `cartas.json`
>
> En GitHub Pages todo lo que subes queda accesible para quien tenga el enlace, incluidas las cartas y las canciones. La página pide a los buscadores que no la indexen, pero no tiene contraseña.

## Verla en tu computador

Necesita un servidor local (al abrir `index.html` con doble clic no carga). En la carpeta del proyecto:

```
python3 -m http.server
```

En Windows puede ser `py -m http.server`. Luego abre <http://localhost:8000>. La extensión *Live Server* de VS Code también sirve.

## Publicarla en GitHub Pages

1. Crea un repositorio en GitHub y sube **todo el contenido** de esta carpeta, con `index.html` en la raíz. Incluye `scripts/config.js`, `cartas.json` y tus canciones.
2. En el repositorio: **Settings → Pages**.
3. En *Build and deployment*, elige **Deploy from a branch**, rama **main**, carpeta **/ (root)** y guarda.
4. Espera un par de minutos. La dirección aparece en esa misma página: `https://tu-usuario.github.io/tu-repositorio/`.

Para actualizarla, haz commit y push. Si cambias algún archivo `.js` o `.css`, sube el número `?v=4` de su línea en `index.html` (por ejemplo a `?v=5`) para que el navegador no use la versión guardada.

## Agregar canciones

1. Copia el archivo en `assets/audio/music/`. Debe ser un **MP3 de verdad**: cambiarle la extensión a un M4A no funciona.
2. Agrégalo en `scripts/config.js`:

```js
playlist: [
  { titulo: 'Nuestra canción', artista: 'Artista', archivo: 'nuestra-cancion.mp3' },
],
```

`archivo` debe ser idéntico al nombre real, con mayúsculas y tildes: GitHub Pages las distingue aunque Windows no. Si una canción falla, el panel explica el motivo. No uses Git LFS, porque GitHub Pages no lo sirve.

Si completas `spotifyUrl` con el enlace de una playlist, el panel muestra solo esa playlist.

## Escribir cartas

Agrega un bloque a `cartas.json`, separado por una coma:

```json
{
  "id": "nuestro-aniversario",
  "titulo": "Feliz aniversario",
  "fecha": "2027-02-14",
  "mensaje": "Primera línea.\n\nOtro párrafo.",
  "firma": "Con amor, Christofeer ♡"
}
```

- `id`: único, y no lo cambies después (así se recuerda que ya la leyó).
- `fecha`: año-mes-día. Las más nuevas van primero. Una fecha futura no oculta la carta.
- `mensaje`: usa `\n` para saltar de línea y `\"` para escribir comillas.
- `firma`: opcional. Si falta, se usa `firmaPredeterminada`.
- `"primera": true`: es la carta que ella ve la primera vez. También se puede indicar con `cartaDeBienvenida` en `config.js`.

El buzón abre la de bienvenida la primera vez y después siempre la más reciente. Para volver a probarlo como si fueras ella, usa una ventana de incógnito.

## Sorpresas: días especiales, conejo, pesca y luciérnagas

Los textos y fechas están en `scripts/sorpresas.js` (si lo rompes, hay una copia en `scripts/sorpresas.ejemplo.js`).

**Días especiales.** Cada línea de `dias` tiene `desde`, `hasta` (mes-día), `efectos` y `mensaje`. Los efectos son `fuegos`, `nieve`, `corazones` y `guirnalda`, y se pueden combinar. Vienen el aniversario (10 de diciembre), Navidad, Año Nuevo y San Valentín, y una línea lista para su cumpleaños.

Para verlos **antes de la fecha**, agrega `?dia=12-10` al final de la dirección, por ejemplo `http://localhost:8000/?dia=12-10`. En ese modo el conejo no guarda nada.

La página usa la fecha del celular o computador de quien la abre.

**Chuleta con sorpresas:**
- **Conejo:** se esconde cada día en uno de 11 lugares; de vez en cuando mueve las orejas. Al encontrarlo deja un regalito (`regalos`).
- **Pesca:** se toca el estanque. Tocar el agua para lanzar, esperar a que se hunda, tocar, y luego tocar varias veces para recoger. Hay 10 peces, una bota y botellas con mensajes (`botellas`).
- **Luciérnagas:** se atrapan tocándolas cuando brillan. Con 20 se llena el frasco de la repisa de la cabaña; tocarlo lleno las suelta por la sala.
- **Fuegos artificiales:** los días que hay, tocar el cielo lanza uno más.

## Cambiar los apodos del sauce

1. Edita `apodos` en `scripts/config.js`.
2. Regenera el arte:

```
pip install pillow numpy opencv-python
python3 tools/generate_assets.py
```

Tarda cerca de medio minuto. También actualiza el corazón que se ve desde la ventana de la cabaña. La primera vez dibuja `tools/source/scene-art.png`, que no viene en el ZIP para no pisar la tuya.

## Usar otra imagen principal

1. Guárdala como `tools/source/scene-art.png`.
2. Ajusta `assets/data/scene.json`, que dice dónde está cada cosa en píxeles de la imagen:
   - `ancho` y `alto`: el tamaño de la imagen (por ejemplo 2048 y 768).
   - `luna`, `corazon`, `chimenea`, `cabana`, `buzon`, `sauce`, `agua` (3 cajas), `estanque`, `flores` y `cieloHasta`. Las cajas son `[izquierda, arriba, derecha, abajo]`.
   - `botonesPorBorrar`: cajas de botones dibujados en la imagen, para taparlos con pasto vecino. Ejemplo: `[[760, 690, 1290, 760]]`.
   - `textoOriginal`: la caja del texto que trae el corazón, para borrarlo antes de tallar, o `null`.
   - `huella`: cámbiala a `null`. Es un seguro que detiene el proceso si la imagen y las coordenadas no corresponden.
3. Ejecuta `python3 tools/generate_assets.py`.

Para volver al paisaje del proyecto: `python3 tools/generate_assets.py --paisaje-nuevo`. Guarda una copia de tu imagen antes.

## Cambiar el personaje del juego

Reemplaza `tools/source/personaje.jpg` por otra imagen con **fondo blanco** y contorno oscuro, y ejecuta `python3 tools/generate_assets.py`.

## Controles

| Dónde | Teclado y mouse | Táctil |
|---|---|---|
| Paisaje | arrastrar, rueda o ← → | arrastrar |
| Elementos | clic, o Tab y Enter | tocar |
| Barra inferior | `H` la oculta o muestra | pestaña sobre la barra |
| Cerrar o salir | `Esc` | botón ✕ o Salir |
| Saltar la entrada | Enter o clic | tocar |
| Salto al cielo | ← → o A y D | mitad izquierda o derecha |

No hay carteles que indiquen qué se puede tocar: la idea es descubrirlo. **Chuleta con sorpresas:** en el paisaje, el corazón del sauce, el buzón y la cabaña. Dentro de la cabaña se puede tocar la tele, el fuego, la pareja, los dos gatos y las tres lámparas. El sonido del fuego está en el altavoz de arriba a la derecha.

## Si algo falla

**Se queda en «Encendiendo las estrellas…» o aparece un aviso**

1. Ábrela con un servidor (`python3 -m http.server`), no con doble clic.
2. Recarga sin caché: **Ctrl+F5** (en Mac, Cmd+Shift+R).
3. Comprueba que `scripts/config.js` existe y no tiene errores. Lo típico es una coma o comilla que falta; el aviso indica la línea.
4. Si copiaste una versión nueva encima, reemplaza también `index.html`.

**No suena nada al entrar.** Es a propósito: los navegadores bloquean el audio hasta que alguien toca algo, y aquí todo empieza apagado.

**Desde el celular con Live Server.** El celular y el computador deben estar en la misma red wifi, y se abre con la IP del computador (por ejemplo `http://192.168.1.20:5500`). Si ves una versión antigua, ábrela en una pestaña de incógnito.

**En vertical, la sala de la cabaña es más ancha que la pantalla.** Se recorre arrastrando con el dedo; la tele está a la derecha.

**En iPhone** no aparece «Pantalla completa» si el navegador no la permite. El volumen de la música se controla con los botones del teléfono.

**Cartas o récord.** Las cartas leídas, el récord, la pesca, los regalitos, el frasco, las lámparas y los volúmenes se guardan en cada navegador. Si ella cambia de teléfono, vuelve a ver la bienvenida.

## Archivos

```
index.html  styles.css  script.js      página, estilos y arranque
cartas.json                            tus cartas
scripts/config.js                      todo lo personalizable
scripts/sorpresas.js                   días especiales, regalitos y mensajes
scripts/  scene  audio  letters  interior  game  critters  events  fishing
assets/   imágenes, datos, fuentes y tus canciones
tools/    generadores del arte (no hacen falta para ver la página)
```

Fuentes: Pixelify Sans, Caveat y Jersey 10 (licencia SIL OFL, en `assets/fonts/`).
