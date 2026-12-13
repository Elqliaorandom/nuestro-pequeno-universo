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
  playlist: [
    { titulo: "SOBRENATURAL", artista: "Ramma, Tadu Vázquez", archivo: "01-ramma-tadu-vazquez-sobrenatural.mp3" },
    { titulo: "CLASE ALTA", artista: "Ema, Gvtz, Evan Bitz, AiDK", archivo: "02-ema-gvtz-evan-bitz-aidk-clase-alta.mp3" },
    { titulo: "CONTIGO", artista: "MARCOS YTZ, The B Brothers, AiDK", archivo: "03-marcos-ytz-the-b-brothers-aidk-contigo.mp3" },
    { titulo: "EIVISSA", artista: "Mora, Danny Ocean", archivo: "04-mora-danny-ocean-eivissa.mp3" },
    { titulo: "M.A.I", artista: "Milo j", archivo: "05-milo-j-m-a-i.mp3" },
    { titulo: "FLORES", artista: "LATIN MAFIA", archivo: "06-latin-mafia-flores.mp3" },
    { titulo: "La Verdadera", artista: "Ema, Evan Bitz", archivo: "07-ema-evan-bitz-la-verdadera.mp3" },
    { titulo: "Desde Mis Ojos (Remix)", artista: "Chris Lebron, Jay Wheeler, Sech", archivo: "08-chris-lebron-jay-wheeler-sech-desde-mis-ojos-remix.mp3" },
    { titulo: "Weeknd3", artista: "legallyrxx", archivo: "09-legallyrxx-weeknd3.mp3" },
    { titulo: "Tus Vueltas", artista: "Milo j", archivo: "10-milo-j-tus-vueltas.mp3" },
    { titulo: "Ella", artista: "Chystemc", archivo: "11-chystemc-ella.mp3" },
    { titulo: "Agua Marfil", artista: "Usted Señalemelo", archivo: "12-usted-senalemelo-agua-marfil.mp3" },
    { titulo: "La Innombrable", artista: "Julius Popper", archivo: "13-julius-popper-la-innombrable.mp3" },
    { titulo: "Tarot", artista: "Bad Bunny, JHAYCO", archivo: "14-bad-bunny-jhayco-tarot.mp3" },
    { titulo: "Queen", artista: "Magic City Hippies", archivo: "15-magic-city-hippies-queen.mp3" },
    { titulo: "Tienes el Don", artista: "Rels B", archivo: "16-rels-b-tienes-el-don.mp3" },
    { titulo: "Para Ti", artista: "Nitro MC", archivo: "17-nitro-mc-para-ti.mp3" },
    { titulo: "Poesía de la Oscuridad", artista: "C.R.O", archivo: "18-c-r-o-poesia-de-la-oscuridad.mp3" },
    { titulo: "Mi Suerte", artista: "Morat", archivo: "19-morat-mi-suerte.mp3" },
    { titulo: "Huke", artista: "Julius Popper", archivo: "20-julius-popper-huke.mp3" },
    { titulo: "Ama De Mi Sol", artista: "Milo j", archivo: "21-milo-j-ama-de-mi-sol.mp3" },
    { titulo: "FAN DE TUS BATALLAS", artista: "YSY A, Evlay", archivo: "22-ysy-a-evlay-fan-de-tus-batallas.mp3" },
    { titulo: "a mi lado", artista: "Ramma", archivo: "23-ramma-a-mi-lado.mp3" },
    { titulo: "todalanoche", artista: "Ramma", archivo: "24-ramma-todalanoche.mp3" },
    { titulo: "CARENCIAS DE CORDURA", artista: "Milo j, Yami Safdie", archivo: "25-milo-j-yami-safdie-carencias-de-cordura.mp3" },
    { titulo: "LA MIRADA", artista: "Bhavi, LOUTA", archivo: "26-bhavi-louta-la-mirada.mp3" },
    { titulo: "TU MANTA", artista: "Milo j", archivo: "27-milo-j-tu-manta.mp3" },
    { titulo: "TUS OJOS", artista: "Pema", archivo: "28-pema-tus-ojos.mp3" },
    { titulo: "Tu Mirar", artista: "Big Loyal", archivo: "29-big-loyal-tu-mirar.mp3" },
    { titulo: "sigo dando vueltas", artista: "Young Kisz, Thiof", archivo: "30-young-kisz-thiof-sigo-dando-vueltas.mp3" },
    { titulo: "Tesoro", artista: "Sosa 66s", archivo: "31-sosa-66s-tesoro.mp3" },
    { titulo: "Princesa", artista: "Sosa 66s", archivo: "32-sosa-66s-princesa.mp3" },
    { titulo: "Eres", artista: "Café Tacvba", archivo: "34-cafe-tacvba-eres.mp3" },
    { titulo: "DESEO PERDER (INTERLUDIO)", artista: "Milo j", archivo: "35-milo-j-deseo-perder-interludio.mp3" },
    { titulo: "Me Gustas Natural", artista: "Eladio Carrion, Rels B", archivo: "36-eladio-carrion-rels-b-me-gustas-natural.mp3" },
    { titulo: "Bienvenida", artista: "Mati RJ, T4LO", archivo: "37-mati-rj-t4lo-bienvenida.mp3" },
    { titulo: "Morocha", artista: "Milo j", archivo: "38-milo-j-morocha.mp3" },
    { titulo: "Reina Pepiada", artista: "Alvaro Diaz", archivo: "40-alvaro-diaz-reina-pepiada.mp3" },
    { titulo: "OJALA", artista: "Milo j, Bhavi", archivo: "41-milo-j-bhavi-ojala.mp3" },
    { titulo: "Chica Acuario", artista: "Axel Fiks, Goyo Degano", archivo: "42-axel-fiks-goyo-degano-chica-acuario.mp3" },
    { titulo: "por ser como sos", artista: "T4CHO", archivo: "43-t4cho-por-ser-como-sos.mp3" },
    { titulo: "Cuando Tus Ojos Me Ven", artista: "uni", archivo: "44-uni-cuando-tus-ojos-me-ven.mp3" },
    { titulo: "Bemaste", artista: "Tiago PZK", archivo: "45-tiago-pzk-bemaste.mp3" },
    { titulo: "Baby Blue", artista: "Kevin Kaarl", archivo: "46-kevin-kaarl-baby-blue.mp3" },
    { titulo: "Something About You", artista: "Eyedress, Dent May", archivo: "47-eyedress-dent-may-something-about-you.mp3" },
    { titulo: "nomás tú", artista: "El David", archivo: "48-el-david-nomas-tu.mp3" },
    { titulo: "Enculado", artista: "Yukun, Nsqk", archivo: "49-yukun-nsqk-enculado-feat-nsqk.mp3" },
    { titulo: "WELTiTA", artista: "Bad Bunny, Chuwi", archivo: "50-bad-bunny-chuwi-weltita.mp3" },
    { titulo: "Mira Niñita", artista: "Los Jaivas", archivo: "01-los-jaivas-mira-ninita-2020-remasterizado.mp3" },
    { titulo: "Mi Verdad", artista: "Maná, Shakira", archivo: "02-mana-shakira-mi-verdad-feat-shakira.mp3" },
    { titulo: "Persona Favorita", artista: "Jesse Baez, LATIN MAFIA", archivo: "03-jesse-baez-latin-mafia-persona-favorita.mp3" },
    { titulo: "YOKO", artista: "Alvaro Diaz", archivo: "04-alvaro-diaz-yoko.mp3" },
    { titulo: "Conocerla", artista: "Mati RJ, MAEL 5511, SATURNO", archivo: "05-mati-rj-mael-5511-saturno-conocerla.mp3" },
    { titulo: "Cristina", artista: "Sebastian Yatra", archivo: "06-sebastian-yatra-cristina.mp3" },
    { titulo: "Fantasía", artista: "Sebastian Yatra", archivo: "07-sebastian-yatra-fantasia.mp3" },
    { titulo: "LA TITULAR", artista: "Mati RJ, Sosa 66s, SATURNO", archivo: "08-mati-rj-sosa-66s-saturno-la-titular.mp3" },
    { titulo: "Beso que me haga volar", artista: "Klens, Garabato Beats", archivo: "09-klens-garabato-beats-beso-que-me-haga-volar.mp3" },
    { titulo: "Hasta la Muerte", artista: "Eslabon Armado", archivo: "cancion-1.mp3" },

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
