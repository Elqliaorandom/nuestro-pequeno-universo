/* ==========================================================================
   NUESTRO PEQUEÑO UNIVERSO ♡ — configuración central
   Todo lo que quieras cambiar con frecuencia está en este archivo.
   ========================================================================== */
window.CONFIG = {
  /* ---- Pareja y textos ------------------------------------------------- */
  // OJO: los nombres del tronco están "grabados" en el PNG del sauce.
  // Si los cambias aquí, ejecuta:  python3 tools/generate_assets.py
  // para volver a tallarlos (lee estos mismos valores).
  pareja: {
    nombre1: "kistofeer",
    nombre2: "Antoñia",
  },
  tituloPagina: "Nuestro pequeño universo ♡",
  mensajePrincipal: "Un pequeño mundo que es solo nuestro.",
  firmaPredeterminada: "Con amor, Christofeer ♡",
  segundosMensajePrincipal: 9, // cuánto tiempo se ve el mensaje al entrar (0 = siempre oculto)

  /* ---- Música ----------------------------------------------------------
     Copia tus MP3 a assets/audio/music/ y agrégalos aquí. Ejemplo:
       { titulo: "Nuestra canción", artista: "…", archivo: "assets/audio/music/cancion-1.mp3" }
     Mientras la lista esté vacía, el reproductor te lo avisa con cariño. */
  playlist: [{ titulo: "cancion-1", artista: "", archivo: "assets/audio/music/cancion-1.mp3"} // { titulo: "Nuestra canción", artista: "", archivo: "assets/audio/music/cancion-1.mp3" },
    // { titulo: "Una canción especial", artista: "", archivo: "assets/audio/music/cancion-2.mp3" },
  ],

  /* Spotify (opcional). Pega aquí el enlace de tu playlist, por ejemplo:
       "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
     Se muestra con el reproductor OFICIAL de Spotify (en una pestaña aparte). Spotify no permite
     controlarlo desde la página: tiene sus propios botones y su propio volumen. */
  spotifyUrl: "",   
  // pega aquí el enlace de tu playlist: https://open.spotify.com/playlist/XXXX

  /* ---- Sonidos de la naturaleza ----------------------------------------
     Por defecto se SINTETIZAN con Web Audio (no hay archivos, nada que descargar).
     Si prefieres grabaciones reales, pon la ruta de un MP3/OGG en `archivo` (se repite en bucle). */
  ambiente: [
    { id: "rio", nombre: "Río", nivel: 0.9, archivo: null },
    { id: "agua", nombre: "Agua", nivel: 0.7, archivo: null },
    { id: "viento", nombre: "Viento", nivel: 0.75, archivo: null },
    { id: "grillos", nombre: "Grillos", nivel: 0.8, archivo: null },
    { id: "noche", nombre: "Noche", nivel: 0.7, archivo: null },
  ],

  /* ---- Volúmenes iniciales (0 a 1). Se recuerdan en el navegador. ---- */
  volumen: { musica: 0.7, naturaleza: 0.55 },

  /* ---- Iluminación y detalles visuales -------------------------------- */
  visual: {
    resplandorFlores: 1.0,     // 0 = sin brillo, 1 = normal, 1.5 = intenso
    luciernagas: 36,           // cantidad
    estrellasTitilantes: 110,
    velocidadViento: 1.0,
    fotogramasPorSegundo: 24,
    colorMensajeCarta: "#3b2a2a",
    luzCalida: "#ffe18a",
    luzLuna: "#e7e6ff",
  },
};
