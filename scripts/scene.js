/* Escena exterior: cámara, luces, sauce, agua y partículas sobre la imagen base. */
(function () {
  'use strict';
  const NU = window.NU = window.NU || {};
  const C = window.CONFIG || {};
  const V = Object.assign({ resplandorFlores: .8, luciernagas: 30, estrellasTitilantes: true, fotogramasPorSegundo: 30, velocidadViento: 1 }, C.visual);

  /* ---- utilidades compartidas ---- */
  NU.$ = (id) => document.getElementById(id);
  NU.on = (el, ev, fn, op) => { if (el) el.addEventListener(ev, fn, op); };
  NU.texto = (el, t) => { if (el && el.textContent !== String(t)) el.textContent = t; };
  NU.guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } };
  NU.leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  NU.calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  NU.azar = (a, b) => a + Math.random() * (b - a);
  NU.imagen = (src) => new Promise((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => mal(new Error('falta la imagen ' + src));
    i.src = src + '?v=4';
  });
  NU.json = async (src) => {
    const r = await fetch(src, { cache: 'no-cache' });
    if (!r.ok) throw new Error('falta el archivo ' + src);
    return r.json();
  };
  NU.lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  NU.halo = (n, rgb, pot = 2) => {
    const c = NU.lienzo(n, n), x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(${rgb},${Math.pow(1 - i / 10, pot)})`);
    x.fillStyle = g; x.fillRect(0, 0, n, n);
    return c;
  };
  /* Bucle limitado a N fps que se detiene con la pestaña oculta. */
  NU.bucle = (fps, dibujar) => {
    let id = 0, antes = 0, activo = false;
    const paso = 1000 / fps;
    const tic = (t) => {
      if (!activo) return;
      id = requestAnimationFrame(tic);
      if (t - antes < paso - 4) return;
      const dt = Math.min((t - antes) / 1000, .1);
      antes = t;
      dibujar(dt, t / 1000);
    };
    const poner = () => { cancelAnimationFrame(id); if (activo && !document.hidden) { antes = performance.now(); id = requestAnimationFrame(tic); } };
    document.addEventListener('visibilitychange', poner);
    return { iniciar() { if (!activo) { activo = true; poner(); } }, parar() { activo = false; cancelAnimationFrame(id); }, get activo() { return activo; } };
  };
  /* Arrastre horizontal que no roba los toques a los botones. */
  NU.arrastre = (el, { mover, inicio }) => {
    let id = null, x0 = 0, xa = 0, movido = false, margen = 7;
    NU.on(el, 'pointerdown', (e) => { if (e.button > 0 || id !== null) return; id = e.pointerId; x0 = xa = e.clientX; movido = false; el.nuMovido = false; margen = e.pointerType === 'mouse' ? 7 : 18;   /* un dedo siempre tiembla un poco */ if (inicio) inicio(); });
    NU.on(window, 'pointermove', (e) => {
      if (e.pointerId !== id) return;
      if (!movido && Math.abs(e.clientX - x0) > margen) { movido = el.nuMovido = true; xa = e.clientX; el.classList.add('arrastrando'); }
      if (movido) mover(xa - e.clientX);
      xa = e.clientX;
    });
    const fin = (e) => { if (e.pointerId === id) { id = null; el.classList.remove('arrastrando'); } };
    NU.on(window, 'pointerup', fin); NU.on(window, 'pointercancel', fin);
    NU.on(el, 'click', (e) => { if (movido) { e.stopPropagation(); e.preventDefault(); movido = false; } }, true);
  };

  /* ---- avisos entre módulos ---- */
  NU.alCargar = [];
  /* Fecha de hoy. Para previsualizar un día especial: agrega ?dia=12-10 a la dirección. */
  const ensayo = /[?&]dia=(?:(\d{4})-)?(\d\d?)-(\d\d?)/.exec(location.search);
  NU.ensayo = !!ensayo;
  NU.hoy = () => { const d = new Date(); return ensayo ? new Date(+(ensayo[1] || d.getFullYear()), ensayo[2] - 1, +ensayo[3]) : d; };

  /* ---- escena ---- */
  const S = NU.scene = { onIntroDone: null, capas: { base: [], cielo: [], bajoAgua: [], suelo: [], frente: [] }, alMedir: [] };
  let D, I, cv, ctx, W, H, dpr = 1, vw = 0, vh = 0, s = 1, oy = 0, ob = 0, pan = 0, maxPan = 0;
  let hojas, hctx, aguas = [], franjas = [], bandas = [], hCal, hBla, hAzu, hVer;
  let t0 = 0, T = 0, vida = 0, introLista = false, gira = null;
  let sobre = { corazon: 0, cabana: 0, buzon: 0 }, foco = { corazon: 0, cabana: 0, buzon: 0 }, sinLeer = 0;
  const humo = [], niebla = [], petalos = [], corazones = [], luc = [];
  const gotas = [], ondas = [];
  let fugaz = null, proxFugaz = 8, proxOnda = 0, remanso = null, rctx = null;

  /* Acercamiento al estanque (u otra caja de la imagen). */
  let zoom = 0, zoomA = 0, caja0 = null, forzado = false;
  const vista = { k: 1, x: 0, y: 0 };
  function mirar() {
    const ax = pan / s, ay = -oy / s;
    if (!zoom || !caja0) { vista.k = s; vista.x = ax; vista.y = ay; return; }
    const [x0, y0, x1, y1] = caja0, w = x1 - x0, h = y1 - y0, e = zoom * zoom * (3 - 2 * zoom);
    const z = Math.max(1, Math.min(2.4, vw * .92 / (w * s), vh * .42 / (h * s))), k = s * (1 + (z - 1) * e), abajo = H + (z > 1.3 ? 4 : Math.max(0, ob / s));
    const bx = Math.max(0, Math.min(W - vw / (s * z), (x0 + x1) / 2 - vw / (2 * s * z))), by = Math.min(abajo - vh / (s * z), (y0 + y1) / 2 - vh * .6 / (s * z));
    vista.k = k; vista.x = ax + (bx - ax) * e; vista.y = ay + (by - ay) * e;
  }
  S.enfocar = (caja) => { if (caja) { caja0 = caja; cancelarGira(); } zoomA = caja ? 1 : 0; if (!caja) ponerPan(pan); if (NU.calma.matches) { zoom = zoomA; } pintarSiQuieto(); };
  S.aImagen = (x, y) => [vista.x + x / vista.k, vista.y + y / vista.k];
  S.aPantalla = (x, y) => [(x - vista.x) * vista.k, (y - vista.y) * vista.k];
  S.datos = () => D; S.imagenes = () => I;
  /* Con movimiento reducido la escena está quieta; mientras se pesca necesita refrescarse. */
  S.forzar = (v) => { forzado = v; if (v) bucle.iniciar(); else if (NU.calma.matches) { bucle.parar(); pintarSiQuieto(); } };
  const capa = (n, dt, t, q) => { for (const f of S.capas[n]) f(dt, t, q); };
  S.luciernagas = () => luc;
  S.remedir = () => medir();
  const brilloDe = (p, t) => Math.pow(Math.max(0, Math.sin(t * .9 * p.r + p.f)), 1.5);
  /* Atrapa la luciérnaga encendida más cercana; reaparece más tarde en otro lugar. */
  S.atrapar = (x, y, radio) => {
    let m = null, d0 = radio;
    for (const p of luc) { const d = Math.hypot(p.x - x, p.y - y); if (!(p.fuera > T) && d < d0 && (NU.calma.matches || brilloDe(p, T) > .12)) { d0 = d; m = p; } }
    if (!m) return null;
    const r = { x: m.x, y: m.y };
    m.fuera = T + NU.azar(10, 22); m.x = NU.azar(0, W); m.y = NU.azar(H * .6, H * .95); pintarSiQuieto();
    return r;
  };

  S.cargar = async () => {
    D = await NU.json('assets/data/main.json');
    const r = 'assets/images/main/';
    const [base, hj, ven, flo, cor, rem, ...ag] = await Promise.all([
      ...['base', 'hojas', 'ventanas', 'flores'].map((n) => NU.imagen(r + n + '.png')),
      NU.imagen('assets/images/ui/corazon.png'), D.remanso ? NU.imagen(r + 'remanso.png') : null, ...D.agua.map((_, i) => NU.imagen(`${r}agua${i}.png`)),
    ]);
    I = { base, hojas: hj, ventanas: ven, flores: flo, corazon: cor, remanso: rem, agua: ag };
    W = D.ancho; H = D.alto;
    cv = NU.$('escena');
    if (!cv) { cv = NU.lienzo(1, 1); cv.id = 'escena'; (NU.$('mundo') || document.body).prepend(cv); }
    ctx = cv.getContext('2d', { alpha: false });
    preparar();
    medir();
    centrar(D.corazon.x);
    conectar();
  };

  function preparar() {
    hojas = NU.lienzo(D.hojas.w + 40, D.hojas.h); hctx = hojas.getContext('2d'); hctx.imageSmoothingEnabled = false;
    aguas = D.agua.map((a, i) => ({ ...a, img: I.agua[i], c: NU.lienzo(a.w, a.h), v: [104, 128, 46][i] || 60 }));
    if (I.remanso) { remanso = NU.lienzo(D.remanso.w, D.remanso.h); rctx = remanso.getContext('2d'); rctx.imageSmoothingEnabled = false; }
    /* Flores: franjas de 128 px con bordes cruzados para que no se note el corte. */
    const f = D.flores, k = I.flores.width / f.w, n = Math.ceil(f.w / 128) + 1;
    for (let i = 0; i < n; i++) {
      const c = NU.lienzo(256 * k, I.flores.height), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256 * k, 0);
      x.drawImage(I.flores, -(i - 1) * 128 * k, 0);
      g.addColorStop(0, '#0000'); g.addColorStop(.5, '#000'); g.addColorStop(1, '#0000');
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      franjas.push({ c, x: f.x + (i - 1) * 128, fase: i * 1.9, vel: .7 + (i * 37 % 10) / 18 });
    }
    /* Bandas de cielo y pasto para pantallas altas. */
    bandas = [D.bandaArriba, D.bandaAbajo].map((col) => {
      const c = NU.lienzo(256, 1), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0);
      col.forEach((v, i) => g.addColorStop((i + .5) / col.length, `rgb(${v})`));
      x.fillStyle = g; x.fillRect(0, 0, 256, 1);
      return c;
    });
    hCal = NU.halo(128, '255,170,80', 2.2); hBla = NU.halo(256, '255,236,214', 2.4); hAzu = NU.halo(64, '170,220,255', 2); hVer = NU.halo(64, '214,255,140', 2.4);
    const n2 = Math.max(0, Math.min(200, V.luciernagas | 0));
    for (let i = 0; i < n2; i++) luc.push({ x: NU.azar(0, W), y: NU.azar(H * .55, H * .96), a: NU.azar(0, 6.28), f: NU.azar(0, 6.28), v: NU.azar(8, 22), r: NU.azar(.7, 1.6) });
  }

  function medir() {
    vw = window.innerWidth; vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt(2.8e6 / (vw * vh)));
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const medio = s ? (pan + vw / 2) / s : 0;
    s = Math.max(vw / W, (vh / H) * .9);
    { const hueco = vh - H * s; oy = hueco > 0 ? hueco * .15 : hueco / 2; ob = hueco - oy; }          // el hueco queda abajo, donde va la barra
    maxPan = Math.max(0, W * s - vw);
    centrar(medio, true);
    const m = NU.$('mundo');
    if (m) m.classList.toggle('arrastrable', maxPan > 1);
    const caja = (id, x0, y0, x1, y1) => { const e = NU.$(id); if (e) Object.assign(e.style, { left: x0 * s + 'px', top: y0 * s + oy + 'px', width: Math.max(44, (x1 - x0) * s) + 'px', height: Math.max(44, (y1 - y0) * s) + 'px' }); };
    const c = D.corazon;
    caja('hit-corazon', c.x - c.rx, c.y - c.ry, c.x + c.rx, c.y + c.ry);
    caja('hit-cabana', ...D.cabana.rect); caja('hit-buzon', ...D.buzon.rect);
    S.alMedir.forEach((f) => f(s, oy));
    pintarSiQuieto();
  }
  function ponerPan(v) {
    if (zoomA) return;
    pan = Math.max(0, Math.min(maxPan, v));
    const p = NU.$('puntos');
    if (p) p.style.transform = `translate3d(${-pan}px,0,0)`;
  }
  function centrar(x) { ponerPan(x * s - vw / 2); }
  const panDe = (x) => Math.max(0, Math.min(maxPan, x * s - vw / 2));
  function cancelarGira() { gira = null; }
  function pintarSiQuieto() { if (cv && I && (NU.calma.matches || !bucle.activo)) { if (NU.calma.matches) { vida = 1; } if (introLista || NU.calma.matches) dibujar(0, T); } }
  S.redibujar = pintarSiQuieto;

  function conectar() {
    const m = NU.$('mundo') || document.body;
    let pend = 0;
    NU.on(window, 'resize', () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(medir); });
    NU.arrastre(m, { inicio: cancelarGira, mover: (d) => { cancelarGira(); ponerPan(pan + d); pintarSiQuieto(); } });
    NU.on(m, 'wheel', (e) => { if (!maxPan) return; e.preventDefault(); cancelarGira(); ponerPan(pan + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1)); pintarSiQuieto(); }, { passive: false });
    for (const k of ['corazon', 'cabana', 'buzon']) {
      const e = NU.$('hit-' + k), p = (v) => () => {
        sobre[k] = v; pintarSiQuieto();
      };
      NU.on(e, 'pointerenter', p(1)); NU.on(e, 'pointerleave', p(0)); NU.on(e, 'blur', p(0));
      NU.on(e, 'focus', () => { if (document.body.classList.contains('con-tab')) { sobre[k] = 1; cancelarGira(); const r = k === 'corazon' ? D.corazon.x : (D[k].rect[0] + D[k].rect[2]) / 2; centrar(r); pintarSiQuieto(); } });
    }
    NU.on(NU.$('hit-corazon'), 'click', S.latir);
    NU.calma.addEventListener('change', () => { if (NU.calma.matches) { if (!forzado) bucle.parar(); gira = null; pintarSiQuieto(); } else if (introLista && !S.pausada) bucle.iniciar(); });
  }
  S.mover = (d) => { cancelarGira(); ponerPan(pan + d); pintarSiQuieto(); };
  S.onda = (x, y) => { const r = D.remanso; if (r && ondas.length < 12) ondas.push({ x: x - r.x, y: y - r.y, v: 0, d: 2 }); };
  S.latir = () => {
    const c = D.corazon;
    if (NU.calma.matches) { sobre.corazon = 1; pintarSiQuieto(); setTimeout(() => { sobre.corazon = 0; pintarSiQuieto(); }, 900); return; }
    for (let i = 0; i < 18 && corazones.length < 90; i++) corazones.push({ x: c.x + NU.azar(-.6, .6) * c.rx, y: c.y + NU.azar(-.4, .5) * c.ry, vx: NU.azar(-36, 36), vy: NU.azar(-95, -35), v: 0, d: NU.azar(1.4, 2.8), k: Math.ceil(NU.azar(1, 3)), f: NU.azar(0, 6) });
  };
  S.sinLeer = (n) => { sinLeer = n; pintarSiQuieto(); };
  S.irA = (donde) => { cancelarGira(); centrar((D[donde].rect[0] + D[donde].rect[2]) / 2); pintarSiQuieto(); };

  /* ---- arranque ---- */
  const bucle = NU.bucle(Math.max(10, Math.min(60, V.fotogramasPorSegundo || 30)), cuadro);
  S.empezar = () => {
    t0 = performance.now() / 1000;
    if (NU.calma.matches) { vida = 1; dibujar(0, 0); terminarIntro(); return; }
    bucle.iniciar();
  };
  S.saltarIntro = () => { if (!introLista && t0) { t0 = -100; vida = 1; terminarIntro(); } };
  S.pausar = () => { S.pausada = true; bucle.parar(); };
  S.reanudar = () => { S.pausada = false; if (NU.calma.matches && !forzado) pintarSiQuieto(); else bucle.iniciar(); };
  S.estado = () => ({ pan, maxPan, s, vida, introLista, activo: bucle.activo, gira: !!gira, corazones: corazones.length });
  function terminarIntro() {
    if (introLista) return;
    introLista = true;
    if (maxPan > 40 && !NU.calma.matches) {
      const sau = panDe(D.corazon.x), buz = panDe((D.buzon.rect[0] + D.buzon.rect[2]) / 2), cab = panDe((D.cabana.rect[0] + D.cabana.rect[2]) / 2);
      const dur = (a, b) => Math.max(2.5, Math.abs(a - b) / s / 210);
      gira = { t: 0, tramos: [[pan, sau, 1.2], [sau, buz, dur(sau, buz)], [buz, buz, 1.3], [buz, cab, dur(buz, cab)]] };
    }
    if (S.onIntroDone) S.onIntroDone();
  }
  function cuadro(dt, ahora) {
    const e = ahora - t0;
    if (!NU.calma.matches) T += dt;
    if (zoom !== zoomA) zoom = zoomA > zoom ? Math.min(1, zoom + dt / .9) : Math.max(0, zoom - dt / .7);
    if (!introLista) { vida = Math.max(0, Math.min(1, (e - 1.8) / 1.4)); if (e > 3.6) terminarIntro(); }
    if (gira) {
      gira.t += dt;
      const g = gira.tramos[0], u = Math.min(1, gira.t / g[2]);
      ponerPan(g[0] + (g[1] - g[0]) * (u * u * (3 - 2 * u)));
      if (u >= 1) { gira.tramos.shift(); gira.t = 0; if (!gira.tramos.length) gira = null; }
    }
    dibujar(dt, T, introLista ? 1 : Math.min(1, e / 1.8));
  }

  /* ---- dibujo (coordenadas de la imagen) ---- */
  const luz = (img, x, y, r, a) => { if (a > .004) { ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img, x - r, y - r, r * 2, r * 2); } };

  function dibujar(dt, t, fundido = 1) {
    const quieto = NU.calma.matches;
    mirar();
    const k = vista.k * dpr;
    for (const q in foco) foco[q] = quieto ? sobre[q] : foco[q] + (sobre[q] - foco[q]) * Math.min(1, dt * 6);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#0b0a26'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.globalAlpha = fundido;
    ctx.setTransform(k, 0, 0, k, -vista.x * k, -vista.y * k);
    const suave = zoom < .3;
    const x0 = vista.x, x1 = x0 + vw / vista.k, ve = (x, m = 60) => x > x0 - m && x < x1 + m;
    /* base: solo el trozo visible */
    const sx = Math.max(0, Math.floor(x0)), sw = Math.min(W - sx, Math.ceil(vw / vista.k) + 2);
    ctx.imageSmoothingEnabled = suave;
    ctx.drawImage(I.base, sx, 0, sw, H, sx, 0, sw, H);
    if (oy > 0) {
      const alto = oy / s + 2, altoB = ob / s + 2;
      ctx.drawImage(bandas[0], 0, 0, 256, 1, 0, -alto, W, alto + .5); ctx.drawImage(bandas[1], 0, 0, 256, 1, 0, H - .5, W, altoB);
      for (let i = 0; i < 14; i++) {
        ctx.globalAlpha = fundido * Math.pow(1 - (i + .5) / 14, 1.5);
        ctx.drawImage(bandas[0], 0, 0, 256, 1, 0, i * 2, W, 2); ctx.drawImage(bandas[1], 0, 0, 256, 1, 0, H - (i + 1) * 2, W, 2);
      }
      const g = ctx.createLinearGradient(0, H, 0, H + altoB);
      g.addColorStop(0, '#07122000'); g.addColorStop(1, '#071220cc');
      ctx.globalAlpha = fundido; ctx.fillStyle = g; ctx.fillRect(0, H, W, altoB);
    }
    if (vida <= 0) return;
    const q0 = { ctx, ve, vida, luz, I, D, x0, x1, quieto, W, H, cielo: Math.min(0, -oy / s), piso: H + Math.max(0, ob / s) };
    capa('base', dt, t, q0);

    const viento = (.75 + .35 * Math.sin(t * .23) + .25 * Math.sin(t * .61 + 2)) * V.velocidadViento;

    /* estrellas */
    if (V.estrellasTitilantes) for (let i = 0; i < D.estrellas.length; i++) {
      const [x, y, g] = D.estrellas[i];
      if (!ve(x, 10)) continue;
      const b = .5 + .5 * Math.sin(t * (1.1 + i * 7 % 10 / 6) + i * 2.4);
      ctx.globalAlpha = (1 - b) * .72 * vida * fundido; ctx.fillStyle = '#19164a'; ctx.fillRect(x - 1, y - 1, 2, 2);
      if (b > .62) {
        ctx.globalAlpha = (b - .62) * 2.3 * vida; ctx.fillStyle = '#e8eeff';
        const r = g > 1 ? 8 : i % 4 ? 2 : 5;
        ctx.fillRect(x - r, y - .9, r * 2, 1.8); ctx.fillRect(x - .9, y - r, 1.8, r * 2);
      }
    }
    if (!quieto) estrellaFugaz(dt, x0, x1);
    capa('cielo', dt, t, q0); ctx.globalCompositeOperation = 'source-over';

    ctx.globalCompositeOperation = 'lighter';
    /* luna */
    const L = D.luna;
    if (ve(L.x, L.r * 7)) {
      luz(hBla, L.x, L.y, L.r * (5.2 + .35 * Math.sin(t * .5)), (.30 + .06 * Math.sin(t * .5)) * vida);
      luz(hBla, L.x, L.y, L.r * (2.5 + .18 * Math.sin(t * .83 + 1)), (.26 + .10 * Math.sin(t * .83 + 1)) * vida);
      /* el disco conserva sus cráteres: se vuelve a dibujar sobre el halo */
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .9 * fundido;
      ctx.beginPath(); ctx.arc(L.x, L.y, L.r + 1, 0, 7); ctx.clip();
      ctx.drawImage(I.base, L.x - L.r - 2, L.y - L.r - 2, L.r * 2 + 4, L.r * 2 + 4, L.x - L.r - 2, L.y - L.r - 2, L.r * 2 + 4, L.r * 2 + 4); ctx.restore();
      ctx.fillStyle = '#fff4dc';
      for (let i = 0; i < 9; i++) {
        const a = t * .07 + i * .698, r = L.r * (1.5 + .42 * Math.sin(i * 2.1 + t * .12)), b = Math.max(0, Math.sin(t * 1.3 + i * 1.7));
        const x = L.x + Math.cos(a) * r, y = L.y + Math.sin(a) * r;
        ctx.globalAlpha = b * .8 * vida; ctx.fillRect(x - 4, y - 1, 8, 2); ctx.fillRect(x - 1, y - 4, 2, 8);
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    ctx.imageSmoothingEnabled = suave;
    if (quieto && forzado) dibujarRemanso(dt, t, ve, true);
    if (!quieto) {
      dibujarAgua(dt, t, ve);
      dibujarSauce(t, viento, ve);
      dibujarHumo(dt, viento, ve);
    }

    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; capa('suelo', dt, t, q0); ctx.imageSmoothingEnabled = true;

    /* luces */
    ctx.globalCompositeOperation = 'lighter';
    const vela = .82 + .07 * Math.sin(t * 7.3) + .05 * Math.sin(t * 11.9 + 1) + .06 * Math.sin(t * 3.1 + 2);
    ctx.globalAlpha = Math.min(1, (.40 * vela + .45 * foco.cabana) * vida);
    ctx.drawImage(I.ventanas, D.ventanas.x, D.ventanas.y, D.ventanas.w, D.ventanas.h);
    if (foco.cabana > .01) luz(hCal, (D.cabana.rect[0] + D.cabana.rect[2]) / 2, D.cabana.puerta[1] + 40, 250, .32 * foco.cabana);
    D.luces.forEach(([x, y, a], i) => {
      if (!ve(x, 120)) return;
      const p = .8 + .12 * Math.sin(t * (2.2 + i % 5 * .55) + i * 1.7) + .08 * Math.sin(t * 9 + i * 3);
      const farol = a >= 170 && !(x > D.cabana.rect[0] + 40 && x < D.cabana.rect[2] - 40 && y < D.cabana.rect[3] - 40);
      if (farol) { luz(hCal, x, y, 78, .46 * p * vida); luz(hCal, x, y, 26, .5 * p * vida); } else if (a < 110) luz(S.guirnalda ? S.guirnalda[i % S.guirnalda.length] : hCal, x, y, S.guirnalda ? 20 : 15, (S.guirnalda ? .95 : .62) * p * vida);
    });
    const fl = Math.max(0, Math.min(1.5, +V.resplandorFlores || 0));
    if (fl) for (const f of franjas) {
      if (!ve(f.x + 128, 130)) continue;
      ctx.globalAlpha = Math.min(1, fl * (.46 + .34 * Math.sin(t * f.vel + f.fase)) * vida);
      ctx.drawImage(f.c, f.x, D.flores.y, 256, D.flores.h);
    }
    /* destellos del estanque */
    ctx.fillStyle = '#e6fbff';
    D.destellos.forEach(([x, y], i) => {
      const b = Math.sin(t * (1.6 + i % 7 * .2) + i * 2.1);
      if (b < .35 || !ve(x, 10)) return;
      ctx.globalAlpha = (b - .35) * 1.2 * vida; const r = i % 3 ? 2 : 5;
      ctx.fillRect(x - r, y - 1, r * 2, 2); ctx.fillRect(x - 1, y - r * .7, 2, r * 1.4);
    });
    /* corazón tallado */
    const c = D.corazon;
    if (ve(c.x, 200)) {
      const r = .5 + .5 * Math.sin(t * 1.15);
      luz(hCal, c.x, c.y, c.rx * 1.55, (.16 + .12 * r + .42 * foco.corazon) * vida);
      luz(hCal, c.x, c.y, c.rx * .9, (.10 + .10 * r + .30 * foco.corazon) * vida);
    }
    /* buzón */
    const b = D.buzon;
    if (ve(b.sobre[0], 200)) {
      luz(hCal, b.farol[0], b.farol[1], 92, (.14 + .55 * foco.buzon) * vida);
      luz(hCal, b.corazon[0], b.corazon[1], 40, ((sinLeer ? .22 + .16 * Math.sin(t * 2.4) : 0) + .7 * foco.buzon) * vida);
      if (sinLeer) {
        ctx.fillStyle = '#fff0b8';
        for (let i = 0; i < 6; i++) {
          const q = Math.max(0, Math.sin(t * 1.9 + i * 1.05)), a = i * 1.047 + t * .25, x = b.sobre[0] + Math.cos(a) * 52, y = b.sobre[1] - 44 + Math.sin(a) * 38;
          ctx.globalAlpha = q * vida; ctx.fillRect(x - 5, y - 1, 10, 2); ctx.fillRect(x - 1, y - 5, 2, 10);
        }
      }
    }
    /* luciérnagas */
    for (const p of luc) {
      if (p.fuera > t) continue;
      if (!quieto) {
        p.a += NU.azar(-1.6, 1.6) * dt * 2.2; p.x += (Math.cos(p.a) * p.v + viento * 2) * dt; p.y += Math.sin(p.a) * p.v * .55 * dt;
        if (p.y < H * .5) p.a = Math.abs(p.a % 3.14) || 1; if (p.y > H * .97) p.a = -Math.abs(p.a % 3.14) || -1;
        if (p.x < -20) p.x = W + 10; if (p.x > W + 20) p.x = -10;
      }
      if (!ve(p.x, 30)) continue;
      const q = brilloDe(p, t) * vida;
      luz(hVer, p.x, p.y, 17 * p.r, q * .6);
      if (q > .1) { ctx.globalAlpha = q; ctx.fillStyle = '#fdffc9'; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    }
    ctx.globalCompositeOperation = 'source-over';

    ctx.globalAlpha = 1; capa('frente', dt, t, q0); ctx.globalCompositeOperation = 'source-over';
    /* corazones que salen del tronco */
    for (let i = corazones.length - 1; i >= 0; i--) {
      const p = corazones[i];
      p.v += dt; if (p.v > p.d) { corazones.splice(i, 1); continue; }
      p.x += (p.vx + Math.sin(p.v * 4 + p.f) * 22) * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, (p.d - p.v) * 2); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(I.corazon, p.x - 5 * p.k, p.y - 4.5 * p.k, 10 * p.k, 9 * p.k); ctx.imageSmoothingEnabled = true;
    }
    ctx.globalAlpha = 1;
  }

  function dibujarSauce(t, viento, ve) {
    const h = D.hojas;
    if (!ve(h.x + h.w / 2, h.w / 2 + 30)) return;
    hctx.clearRect(0, 0, hojas.width, hojas.height);
    for (let y = 0; y < h.h; y += 4) {
      const q = y / h.h, amp = 1.2 + 7 * Math.pow(q, 1.25);
      const dx = Math.round(amp * (.62 * Math.sin(t * 1.05 - y * .011) + .38 * Math.sin(t * 1.9 - y * .019 + 1)) * (.45 + .55 * viento) + amp * .25 * (viento - .75));
      hctx.drawImage(I.hojas, 0, y, h.w, 4, 20 + dx, y, h.w, 4);
    }
    ctx.globalAlpha = vida;
    ctx.drawImage(hojas, h.x - 20, h.y);
    /* hojitas y pétalos que caen */
    if (petalos.length < 24 && Math.random() < .05 * viento) petalos.push({ x: h.x + NU.azar(.05, .95) * h.w, y: h.y + NU.azar(.25, .6) * h.h, f: NU.azar(0, 6), v: NU.azar(20, 38), c: Math.random() < .7 ? '#8ed070' : '#ffb7d8', fin: NU.azar(.82, .95) * H });
    for (let i = petalos.length - 1; i >= 0; i--) {
      const p = petalos[i];
      p.y += p.v * .033; p.x += (Math.sin(t * 1.7 + p.f) * 20 + 13 * viento) * .033;
      if (p.y > p.fin) { petalos.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, (p.fin - p.y) / 40) * vida; ctx.fillStyle = p.c;
      const g = Math.sin(t * 3 + p.f) > 0; ctx.fillRect(p.x, p.y, g ? 5 : 3, g ? 2.5 : 4);
    }
  }

  /* Agua viva: caídas con dos velocidades, gotas, espuma, corriente, ondas y reflejos que se mecen. */
  function dibujarAgua(dt, t, ve) {
    for (let i = 0; i < aguas.length; i++) {
      const a = aguas[i];
      if (!ve(a.x + a.w / 2, a.w)) continue;
      const x = a.c.getContext('2d');
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, a.w, a.h);
      const caer = (v, dx) => { const off = Math.floor(t * v / 2) * 2 % a.h; x.drawImage(a.img, dx, off); x.drawImage(a.img, dx, off - a.h); };
      caer(a.v, 0);
      x.globalAlpha = .5; caer(a.v * 1.7, 2 * Math.round(2 * Math.sin(t * 1.3 + i)));
      /* vetas blancas que bajan con el agua */
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#eefcff';
      const n = i < 2 ? 16 : 9;
      for (let k = 0; k < n; k++) {
        const l = i < 2 ? 10 + k * 7 % 18 : 2, y = (t * a.v * (1.15 + k % 4 * .17) + k * 47) % (a.h + l) - l, px = (k * 29 + i * 13) % a.w;
        x.globalAlpha = .28 + k % 3 * .16;
        if (i < 2) x.fillRect(px & ~1, y & ~1, 2, l); else x.fillRect((px + 5 * Math.sin(t * 1.6 + k)) & ~1, y & ~1, 10 + k % 4 * 5, l);
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(a.img, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(a.x, a.y, a.w, a.h); ctx.clip();
      ctx.globalAlpha = .92 * vida; ctx.drawImage(a.c, a.x, a.y); ctx.restore();
    }
    dibujarRemanso(dt, t, ve);
    const g = aguas[1];
    if (!g || !ve(g.x + g.w / 2, 150)) return;
    const pie = g.y + g.h - 6;
    /* espuma que sube y baja al pie de la caída */
    ctx.fillStyle = '#e6fafd';
    for (let k = 0; k < 13; k++) {
      const q = Math.sin(t * (3.2 + k % 3) + k * 1.9), px = g.x + 14 + k * (g.w - 28) / 13;
      ctx.globalAlpha = (.42 + .3 * q) * vida; ctx.fillRect(px & ~1, (pie + 2 * q) & ~1, 6 + (k % 3) * 2, 4);
    }
    if (niebla.length < 34 && Math.random() < .75) niebla.push({ x: g.x + NU.azar(.1, .9) * g.w, y: pie + NU.azar(-6, 8), vx: NU.azar(-16, 16), vy: NU.azar(-22, -6), v: 0, d: NU.azar(1.2, 2.6), r: NU.azar(9, 22) });
    for (let i = niebla.length - 1; i >= 0; i--) {
      const p = niebla[i];
      p.v += dt; if (p.v > p.d) { niebla.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      luz(hAzu, p.x, p.y, p.r * (1 + p.v * .5), .30 * Math.sin(p.v / p.d * 3.14) * vida);
    }
    /* gotas que saltan */
    if (gotas.length < 40 && Math.random() < dt * 24) gotas.push({ x: g.x + NU.azar(.15, .85) * g.w, y: pie, vx: NU.azar(-42, 42), vy: NU.azar(-88, -36) });
    ctx.fillStyle = '#d9f5ff';
    for (let i = gotas.length - 1; i >= 0; i--) {
      const p = gotas[i];
      p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > pie + 5) { gotas.splice(i, 1); continue; }
      ctx.globalAlpha = .85 * vida; ctx.fillRect(p.x & ~1, p.y & ~1, 2, 2);
    }
  }

  function dibujarRemanso(dt, t, ve, calmo) {
    const r = D.remanso;
    if (!r || !I.remanso || !ve(r.x + r.w / 2, r.w / 2 + 20)) return;
    const x = rctx;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, r.w, r.h);
    /* cada fila se mece distinto: el reflejo de la luna ondula */
    if (calmo) x.drawImage(I.remanso, 0, 0);
    else for (let y = 0; y < r.h; y += 2) {
      const k = .35 + y / r.h;
      const dx = 2 * Math.round(k * (2.3 * Math.sin(t * 1.7 + y * .16) + 1.4 * Math.sin(t * 2.9 - y * .085)));
      const sy = Math.max(0, Math.min(r.h - 2, y + 2 * Math.round(.9 * Math.sin(t * 1.15 + y * .07))));
      x.drawImage(I.remanso, 0, sy, r.w, 2, dx, y, r.w, 2);
    }
    x.globalCompositeOperation = 'source-atop';
    for (const f of S.capas.bajoAgua) f(dt, t, x, r);
    x.globalCompositeOperation = 'source-atop';
    if (!calmo) {
    /* crestas claras: bajan por el arroyo y se abren en el estanque */
    for (let k = 0; k < 24; k++) {
      const u = (t * (.055 + k % 5 * .011) + k * .137) % 1, y = u * r.h, ab = Math.min(1, u * 1.5);
      const cx = r.w * (.30 + .23 * ab) + (k * 61 % 100 / 100 - .5) * r.w * (.16 + .72 * ab) + 6 * Math.sin(t + k), l = 8 + k * 5 % 22 * (.4 + ab);
      x.globalAlpha = .5 * Math.sin(u * 3.14); x.fillStyle = k % 3 ? '#8fd2f2' : '#e0f7ff';
      x.fillRect(cx & ~1, y & ~1, l & ~1, 2); x.fillRect((cx + l * .5) & ~1, (y + 2) & ~1, (l * .7) & ~1, 2);
    }
    /* ondas en círculo */
    proxOnda -= dt;
    if (proxOnda < 0 && ondas.length < 7) { proxOnda = NU.azar(.5, 1.5); ondas.push({ x: r.w * NU.azar(.2, .85), y: r.h * NU.azar(.45, .85), v: 0, d: NU.azar(2.2, 3.4) }); }
    for (let i = ondas.length - 1; i >= 0; i--) {
      const o = ondas[i]; o.v += dt;
      if (o.v > o.d) { ondas.splice(i, 1); continue; }
      for (const at of [0, .5]) {
        const v = o.v - at; if (v < 0) continue;
        const R = 4 + v * 15, n = Math.ceil(R * 2.4);
        x.globalAlpha = .62 * (1 - o.v / o.d); x.fillStyle = '#c9efff';
        for (let k = 0; k < n; k++) { const a = k / n * 6.2832; x.fillRect((o.x + Math.cos(a) * R) & ~1, (o.y + Math.sin(a) * R * .36) & ~1, 2, 2); }
      }
    }
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(I.remanso, 0, 0);
    ctx.globalAlpha = vida; ctx.drawImage(remanso, r.x, r.y);
  }

  function dibujarHumo(dt, viento, ve) {
    const c = D.chimenea;
    if (!ve(c.x, 300)) return;
    if (humo.length < 34 && Math.random() < dt * 5) humo.push({ x: c.x + NU.azar(-12, 12), y: c.y, v: 0, d: NU.azar(5, 8), r: NU.azar(5, 8), f: NU.azar(0, 6) });
    ctx.fillStyle = '#cdbfe6';
    for (let i = humo.length - 1; i >= 0; i--) {
      const p = humo[i];
      p.v += dt; if (p.v > p.d) { humo.splice(i, 1); continue; }
      p.y -= (19 - p.v * 1.1) * dt; p.x += (6 * Math.sin(p.v + p.f) + 9 * viento * Math.min(1, p.v / 2)) * dt;
      const q = p.v / p.d, r = Math.round((p.r + p.v * 3.2) / 2) * 2;
      ctx.globalAlpha = .17 * Math.min(1, p.v * 2) * (1 - q) * vida;
      const x = Math.round(p.x / 2) * 2, y = Math.round(p.y / 2) * 2;
      ctx.fillRect(x - r, y - r * .6, r * 2, r * 1.2); ctx.fillRect(x - r * .6, y - r, r * 1.2, r * 2);
    }
  }

  function estrellaFugaz(dt, x0, x1) {
    proxFugaz -= dt;
    if (!fugaz && proxFugaz < 0) { fugaz = { x: NU.azar(Math.max(x0, D.hojas.w) + 100, x1), y: NU.azar(20, 130), v: 0 }; proxFugaz = NU.azar(7, 17); }
    if (!fugaz) return;
    const f = fugaz; f.v += dt;
    const u = f.v / .95; if (u > 1) { fugaz = null; return; }
    for (let i = 0; i < 22; i++) {
      ctx.globalAlpha = (1 - i / 22) * Math.sin(u * 3.14) * vida; ctx.fillStyle = i < 3 ? '#fff' : '#c9d6ff';
      ctx.fillRect(f.x - u * 330 + i * 5, f.y + u * 130 - i * 2, i < 3 ? 4 : 3, 2);
    }
  }
})();
