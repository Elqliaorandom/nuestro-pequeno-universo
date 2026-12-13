/* Música local (o Spotify) y sonidos del bosque sintetizados. Nada suena sin un gesto. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, texto } = NU, C = window.CONFIG || {};
  const vol0 = Object.assign({ musica: .6, naturaleza: .5 }, C.volumen);
  const num = (v, d) => (Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : d);
  const P = Object.assign({ musica: num(vol0.musica, .6), naturaleza: num(vol0.naturaleza, .5), aleatorio: false, repetir: 0, niveles: {} }, NU.leer('nu_prefs', {}));
  const guardar = () => NU.guardar('nu_prefs', P);
  const ico = (b, n) => { const i = b && b.querySelector('.ico'); if (i) i.className = 'ico i-' + n; };
  const oyentes = [];
  const A = NU.audio = { prefs: P, alCambiar: (f) => oyentes.push(f), silencio: false };
  const avisar = () => oyentes.forEach((f) => f());

  /* relleno de las barras: sigue el valor aunque lo cambie el código */
  const rellenar = (r) => { if (r) r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); };
  const ponerRango = (r, v) => { if (r) { r.value = v; rellenar(r); } };
  document.querySelectorAll('input[type=range]').forEach((r) => { rellenar(r); on(r, 'input', () => rellenar(r)); });

  /* ================= música ================= */
  const lista = (Array.isArray(C.playlist) ? C.playlist : []).filter((c) => c && c.archivo);
  const spotify = typeof C.spotifyUrl === 'string' && C.spotifyUrl.trim();
  const au = new Audio();
  au.preload = 'metadata';
  let actual = -1, orden = [], reintento = null, fallos = 0, arrastrando = false, blob = null, pedido = 0;
  const ruta = (f) => {
    f = String(f).trim();
    if (/^https?:/i.test(f)) return f;
    if (!/^\.?\/?assets\//.test(f)) f = 'assets/audio/music/' + f;
    return f.split('/').map((p) => encodeURIComponent(decodificar(p))).join('/');
  };
  const decodificar = (p) => { try { return /%[0-9a-f]{2}/i.test(p) ? decodeURIComponent(p) : p; } catch (e) { return p; } };
  const aviso = (t) => { const e = $('mus-aviso'); if (e) { e.hidden = !t; e.textContent = t || ''; } };
  const mmss = (s) => (Number.isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00');

  const barajar = () => { orden = lista.map((_, i) => i); if (P.aleatorio) { for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; } if (actual >= 0) { orden.splice(orden.indexOf(actual), 1); orden.unshift(actual); } } };

  function elegir(i, sonar = true) {
    if (!lista[i]) return;
    actual = i; reintento = null; pedido++; aviso('');
    if (blob) { URL.revokeObjectURL(blob); blob = null; }
    const c = lista[i];
    au.src = ruta(c.archivo);
    texto($('mus-titulo'), c.titulo || c.archivo); texto($('mus-artista'), c.artista || '');
    ponerRango($('mus-progreso'), 0); texto($('mus-t'), '0:00'); texto($('mus-d'), '0:00');
    document.querySelectorAll('#mus-lista button').forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    if (sonar) tocar();
  }
  function tocar() {
    if (!lista.length) { aviso('Aún no hay canciones. Copia tus .mp3 en assets/audio/music/ y agrégalas a "playlist" en scripts/config.js.'); return; }
    if (actual < 0) { elegir(orden[0]); return; }
    if (A.silencio) A.silenciar(false, true);
    au.play().catch((e) => { if (e.name === 'NotAllowedError') aviso('El navegador pide un toque más: presiona reproducir otra vez.'); });
  }
  function mover(d, auto) {
    if (!lista.length) return;
    let k = orden.indexOf(actual) + d;
    if (auto && k >= orden.length && P.repetir === 0) { au.currentTime = 0; return; }
    if (k >= orden.length) { barajarNuevo(); k = 0; }
    if (k < 0) k = orden.length - 1;
    elegir(orden[k]);
  }
  const barajarNuevo = () => { if (P.aleatorio) { const a = actual; actual = -1; barajar(); if (orden.length > 1 && orden[0] === a) orden.push(orden.shift()); actual = a; } };

  /* Diagnóstico: ¿no existe, no es MP3, o el navegador no puede con él? */
  async function diagnosticar() {
    const c = lista[actual], codigo = au.error ? au.error.code : 0, mio = pedido;
    if (!c || !au.error) return;
    const n = '«' + c.archivo + '»';
    if (reintento === actual) { aviso(`${n} existe y parece un MP3, pero el navegador no puede reproducirlo (código ${codigo}). Conviértelo de nuevo a MP3 (por ejemplo con Audacity, 192 kbps) y reemplázalo.`); return; }
    let r, datos;
    try {
      r = await fetch(ruta(c.archivo));
      if (mio !== pedido) return;
      if (!r.ok) {
        aviso(r.status === 404 ? `No encuentro ${n} en assets/audio/music/. Revisa que el nombre en config.js sea idéntico (mayúsculas, tildes, espacios y .mp3) y que el archivo esté subido.` : `El servidor respondió ${r.status} al pedir ${n}. Prueba de nuevo en un momento.`);
        return;
      }
      datos = new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      if (mio === pedido) aviso(location.protocol === 'file:' ? 'Abriste la página como archivo. Usa un servidor local: python3 -m http.server' : `No pude descargar ${n}. Revisa la conexión y vuelve a tocar la canción.`);
      return;
    }
    if (mio !== pedido) return;
    const ini = String.fromCharCode(...datos.slice(0, 16));
    if (!datos.length) { aviso(`${n} está vacío (0 bytes). Vuelve a copiar la canción.`); return; }
    if (ini.startsWith('version https://') || ini.startsWith('version http')) { aviso(`${n} es un puntero de Git LFS, no la canción. GitHub Pages no sirve archivos LFS: súbela como archivo normal (menos de 100 MB).`); return; }
    const mp3 = ini.startsWith('ID3') || (datos[0] === 0xff && (datos[1] & 0xe0) === 0xe0);
    if (!mp3) {
      const que = ini.slice(4, 8) === 'ftyp' ? 'un M4A/MP4' : ini.startsWith('OggS') ? 'un OGG' : ini.startsWith('RIFF') ? 'un WAV' : ini.trim().startsWith('<') ? 'una página web' : 'otro tipo de archivo';
      aviso(`${n} existe, pero por dentro es ${que}, no un MP3 (código ${codigo}). Cambiar la extensión no basta: conviértelo a MP3.`);
      return;
    }
    reintento = actual;
    blob = URL.createObjectURL(new Blob([datos], { type: 'audio/mpeg' }));
    au.src = blob;
    au.play().catch(() => {});
  }

  au.volume = P.musica;
  on(au, 'error', () => { if (au.getAttribute('src')) diagnosticar(); });
  on(au, 'playing', () => { fallos = 0; aviso(''); });
  for (const e of ['play', 'pause']) on(au, e, () => { const b = $('mus-play'); ico(b, au.paused ? 'play' : 'pausa'); if (b) b.setAttribute('aria-label', au.paused ? 'Reproducir' : 'Pausar'); avisar(); });
  on(au, 'ended', () => { if (P.repetir === 2) { au.currentTime = 0; tocar(); } else mover(1, true); });
  on(au, 'loadedmetadata', () => texto($('mus-d'), mmss(au.duration)));
  on(au, 'timeupdate', () => { if (!arrastrando && au.duration) { ponerRango($('mus-progreso'), au.currentTime / au.duration * 1000); texto($('mus-t'), mmss(au.currentTime)); } });

  on($('mus-play'), 'click', () => (au.paused ? tocar() : au.pause()));
  on($('mus-ant'), 'click', () => { if (au.currentTime > 4) au.currentTime = 0; else mover(-1); });
  on($('mus-sig'), 'click', () => mover(1));
  const verModos = () => {
    const a = $('mus-aleatorio'), r = $('mus-repetir');
    if (a) a.setAttribute('aria-pressed', P.aleatorio);
    if (r) { r.dataset.modo = P.repetir; ico(r, P.repetir === 2 ? 'repetir1' : 'repetir'); r.setAttribute('aria-label', 'Repetir: ' + ['no', 'toda la lista', 'esta canción'][P.repetir]); }
  };
  on($('mus-aleatorio'), 'click', () => { P.aleatorio = !P.aleatorio; barajar(); verModos(); guardar(); });
  on($('mus-repetir'), 'click', () => { P.repetir = (P.repetir + 1) % 3; verModos(); guardar(); });
  on($('mus-progreso'), 'input', (e) => { arrastrando = true; if (au.duration) texto($('mus-t'), mmss(e.target.value / 1000 * au.duration)); });
  on($('mus-progreso'), 'change', (e) => { arrastrando = false; if (au.duration) au.currentTime = e.target.value / 1000 * au.duration; });
  on($('mus-vol'), 'input', (e) => { P.musica = e.target.value / 100; au.volume = P.musica; guardar(); });
  ponerRango($('mus-vol'), P.musica * 100);
  barajar(); verModos();

  const ol = $('mus-lista');
  if (ol && !spotify) {
    lista.forEach((c, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'), m = document.createElement('small');
      b.type = 'button'; s.textContent = c.titulo || c.archivo; m.textContent = c.artista || ''; s.append(m); b.append(s); li.append(b); ol.append(li);
      on(b, 'click', () => (i === actual && !au.error ? (au.paused ? tocar() : au.pause()) : elegir(i)));
    });
    if (!lista.length) { const li = document.createElement('li'); li.className = 'vacio'; li.textContent = 'Aquí aparecerán nuestras canciones.'; ol.append(li); }
  }
  if (spotify) { if ($('reproductor')) $('reproductor').hidden = true; if ($('spotify')) $('spotify').hidden = false; }
  A.abrirPanel = () => {
    const c = $('spotify');
    if (!spotify || !c || c.firstChild) return;
    const m = spotify.match(/(playlist|album|track|artist)[/:]([A-Za-z0-9]+)/);
    if (!m) { c.textContent = 'El enlace spotifyUrl de scripts/config.js no parece de Spotify.'; return; }
    const f = document.createElement('iframe');
    f.src = `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`; f.title = 'Música'; f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'; f.loading = 'lazy';
    c.append(f);
  };

  /* ================= bosque ================= */
  let ac = null, maestro = null, encendido = false;
  const defAmb = [{ id: 'viento', nombre: 'Viento', nivel: .5 }, { id: 'grillos', nombre: 'Grillos', nivel: .35 }, { id: 'agua', nombre: 'Agua', nivel: .45 }];
  const pistas = (Array.isArray(C.ambiente) && C.ambiente.length ? C.ambiente : defAmb).map((a) => {
    const nivel = num(a.nivel, .4), g = P.niveles[a.id];
    return { id: a.id, nombre: a.nombre || a.id, archivo: a.archivo, nivel: nivel || .4, on: typeof g === 'boolean' ? g : nivel > 0, g: null };
  });

  const ruido = (n, color) => { const d = new Float32Array(n); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (color) { b = (b + .02 * w) / 1.02; d[i] = b * 3.4; } else d[i] = w; } return d; };
  /* Cierra el bucle fundiendo el final con el principio. */
  const bufer = (seg, llenar, color = null) => {
    const sr = ac.sampleRate, n = Math.floor(seg * sr), x = Math.floor(.4 * sr);
    const d = color === null ? new Float32Array(n + x) : ruido(n + x, color);
    if (llenar) llenar(d, sr);
    for (let i = 0; i < x; i++) { const k = i / x; d[i] = d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k); }
    const b = ac.createBuffer(1, n, sr); b.copyToChannel(d.subarray(0, n), 0);
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.start();
    return s;
  };
  const filtro = (tipo, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; };
  const ganancia = (v) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const lfo = (param, hz, prof) => { const o = ac.createOscillator(), g = ganancia(prof); o.frequency.value = hz; o.connect(g).connect(param); o.start(); };
  const plink = (d, sr, t, f, amp, caida, sube) => { const i0 = Math.floor(t * sr), n = Math.floor(sr * caida * 6); let fase = 0; for (let i = 0; i < n && i0 + i < d.length; i++) { const k = i / sr; fase += 6.2832 * f * (1 + sube * k / caida) / sr; d[i0 + i] += Math.sin(fase) * amp * Math.exp(-k / caida) * Math.min(1, k * 900); } };

  const SINT = {
    viento(sal) { const f = filtro('bandpass', 420, .5), g = ganancia(1.5); bufer(9, null, true).connect(f).connect(g).connect(sal); lfo(f.frequency, .07, 190); lfo(f.frequency, .19, 80); lfo(g.gain, .11, .6); },
    grillos(sal) {
      const f = filtro('highpass', 2200);
      bufer(7.3, (d, sr) => { for (const [f0, per, np, amp, o] of [[4350, .82, 4, .10, 0], [4780, 1.17, 3, .065, .3], [3950, 1.9, 6, .04, .7]]) for (let t = o; t < 7.2; t += per) for (let p = 0; p < np; p++) { const i0 = Math.floor((t + p * .042) * sr), n = Math.floor(.026 * sr); for (let i = 0; i < n && i0 + i < d.length; i++) d[i0 + i] += Math.sin(6.2832 * f0 * i / sr) * amp * Math.sin(3.1416 * i / n); } }).connect(f).connect(sal);
    },
    agua(sal) {
      const a = filtro('bandpass', 900, .6), b = filtro('bandpass', 2300, .8), g = ganancia(.22), h = ganancia(.1);
      const r = bufer(6, null, false); r.connect(a).connect(g).connect(sal); r.connect(b).connect(h).connect(sal); lfo(a.frequency, .7, 180); lfo(g.gain, .43, .05);
      bufer(5.3, (d, sr) => { for (let i = 0; i < 70; i++) plink(d, sr, Math.random() * 5, 380 + Math.random() * 900, .035, .02 + Math.random() * .03, .5); }).connect(sal);
    },
    lluvia(sal) {
      const a = filtro('highpass', 900), b = filtro('lowpass', 6500), g = ganancia(.11); bufer(7, null, false).connect(a).connect(b).connect(g).connect(sal);
      bufer(4.7, (d, sr) => { for (let i = 0; i < 160; i++) plink(d, sr, Math.random() * 4.6, 1800 + Math.random() * 3200, .025, .005, 0); }).connect(sal);
    },
    gotas(sal) { bufer(8.4, (d, sr) => { for (let i = 0; i < 11; i++) { const t = Math.random() * 8, f = 620 + Math.random() * 900; plink(d, sr, t, f, .16, .05, .45); plink(d, sr, t + .17, f * 1.02, .05, .05, .4); } }).connect(sal); },
  };
  const tipo = (id) => (/grillo/i.test(id) ? 'grillos' : /lluvia/i.test(id) ? 'lluvia' : /gota/i.test(id) ? 'gotas' : /agua|arroyo|r[ií]o|cascada/i.test(id) ? 'agua' : 'viento');
  function montar() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    maestro = ganancia(0); maestro.connect(ac.destination);
    pistas.forEach((p) => {
      p.g = ganancia(p.on ? p.nivel : 0); p.g.connect(maestro);
      const sint = () => SINT[tipo(p.id)](p.g);
      if (!p.archivo) { sint(); return; }
      fetch(/\//.test(p.archivo) ? p.archivo : 'assets/audio/' + encodeURIComponent(p.archivo)).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b))
        .then((b) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(p.g); s.start(); }).catch(sint);
    });
  }
  const rampa = (g, v, t = .6) => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(v, ac.currentTime, t / 3); };
  let apagar = 0;
  function bosque(v) {
    encendido = v;
    if (v && !ac) montar();
    clearTimeout(apagar);
    if (ac) { if (v) ac.resume(); rampa(maestro, v ? P.naturaleza : 0); if (!v) apagar = setTimeout(() => ac.suspend(), 1200); }
    const s = $('bos-switch'); if (s) s.setAttribute('aria-checked', v);
    avisar();
  }
  on($('bos-switch'), 'click', () => { if (A.silencio) A.silenciar(false, true); bosque(!encendido); });
  on($('bos-vol'), 'input', (e) => { P.naturaleza = e.target.value / 100; guardar(); if (encendido) rampa(maestro, P.naturaleza, .1); avisar(); });
  ponerRango($('bos-vol'), P.naturaleza * 100);
  const chips = $('bos-chips');
  if (chips) pistas.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = p.nombre; b.setAttribute('aria-pressed', p.on);
    on(b, 'click', () => { p.on = !p.on; P.niveles[p.id] = p.on; guardar(); b.setAttribute('aria-pressed', p.on); if (p.g) rampa(p.g, p.on ? p.nivel : 0); if (p.on && !encendido) { if (A.silencio) A.silenciar(false, true); bosque(true); } });
    chips.append(b);
  });

  /* ================= silenciar todo ================= */
  let antes = null;
  A.silenciar = (v, sinRestaurar) => {
    A.silencio = v;
    if (v) { antes = { m: !au.paused, b: encendido }; au.pause(); if (encendido) bosque(false); } else if (antes && !sinRestaurar) { if (antes.m) au.play().catch(() => {}); if (antes.b) bosque(true); antes = null; }
    if (!v) antes = null;
    const b = $('btn-silencio');
    if (b) { b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Volver a activar el sonido' : 'Silenciar todo'); ico(b, v ? 'silencio' : 'sonido'); }
    avisar();
  };
  on($('btn-silencio'), 'click', () => A.silenciar(!A.silencio));
  A.estado = () => ({ musica: !au.paused, bosque: encendido, ctx: ac ? ac.state : 'sin crear', spotify: !!spotify, t: au.currentTime, src: au.src });
  A.alCambiar(() => { const m = $('btn-musica'), b = $('btn-bosque'); if (m) m.classList.toggle('activo', !au.paused); if (b) b.classList.toggle('activo', encendido); });
})();
