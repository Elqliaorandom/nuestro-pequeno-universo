/* ============================================================
   NUESTRO PEQUEÑO UNIVERSO ♡ — todo lo personal vive aquí.
   Edita los textos entre comillas. Cuida las comas y las comillas:
   si falta una, la página lo avisará en la pantalla de carga.
   ============================================================ */
window.CONFIG = {
  // Nosotros
  pareja: { nombre1: 'Christofeer', nombre2: 'Antonia' },

  // Lo que está tallado en el sauce. Si lo cambias, ejecuta:
  //   python3 tools/generate_assets.py
  apodos: { apodo1: 'Kistofer', apodo2: 'Antoñia' },

  // Textos
  tituloPagina: 'Nuestro pequeño universo ♡',
  mensajePrincipal: 'Un pequeño mundo que es solo nuestro.',
  segundosMensajePrincipal: 9,
  firmaPredeterminada: 'Con amor, Christofeer ♡',
  cartaDeBienvenida: 'bienvenida',            // id de la carta que ella ve primero

  // Canciones: copia el .mp3 en assets/audio/music/ y agrega una línea.
  // "archivo" debe coincidir EXACTO con el nombre (mayúsculas y tildes incluidas).
  playlist: [
    // { titulo: 'Nuestra canción', artista: 'Artista', archivo: 'nuestra-cancion.mp3' },
  ],
  // Si pones aquí un enlace de playlist de Spotify, reemplaza al reproductor local.
  spotifyUrl: '',

  // Sonidos del bosque (se crean en el navegador, no necesitan archivos).
  // nivel: 0 a 1. "archivo" es opcional: un audio propio en assets/audio/ para reemplazarlo.
  ambiente: [
    { id: 'viento', nombre: 'Viento', nivel: 0.5, archivo: '' },
    { id: 'grillos', nombre: 'Grillos', nivel: 0.35, archivo: '' },
    { id: 'agua', nombre: 'Agua', nivel: 0.45, archivo: '' },
    { id: 'lluvia', nombre: 'Lluvia suave', nivel: 0, archivo: '' },
    { id: 'gotas', nombre: 'Gotas', nivel: 0, archivo: '' },
  ],

  // Volumen inicial, de 0 a 1
  volumen: { musica: 0.6, naturaleza: 0.5 },

  // Aspecto del paisaje
  visual: {
    resplandorFlores: 0.8,       // 0 = sin brillo, 1 = máximo
    luciernagas: 34,
    estrellasTitilantes: true,
    fotogramasPorSegundo: 30,
    velocidadViento: 1,          // 0.5 = brisa, 2 = ventoso
  },
};
