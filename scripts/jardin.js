/* El jardín: una jardinera frente a la cabaña. Al tocarla se ve de cerca.
   Se planta, se riega una vez al día y después de 5 días regados la semilla florece.
   Todo se guarda en este navegador. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, azar } = NU, X = window.SORPRESAS || {}, S = NU.scene;
  if (!S || !NU.tarjeta) return;
  const T = NU.tarjeta, crear = NU.crear;

  /* ---- en el paisaje (coordenadas de la imagen de 2048 x 768) ---- */
  const CAJA = { x: 832, y: 598, w: 80, h: 16 };            // la jardinera, frente a la ventana izquierda
  const HUECOS = [852, 872, 892];
  const RIEGOS = 5;                                        // días regados para florecer

  const COLORES = {
    rosa: { nombre: 'rosa', p: '#ff8fc8', o: '#e0609e', c: '#ffd0e8', rgb: '255,143,200' },
    lila: { nombre: 'lila', p: '#b892ff', o: '#8c62e0', c: '#e2d4ff', rgb: '184,146,255' },
    celeste: { nombre: 'celeste', p: '#7cc8ff', o: '#4e98d8', c: '#d2ecff', rgb: '124,200,255' },
    amarilla: { nombre: 'amarilla', p: '#ffd35a', o: '#e0a028', c: '#fff1b0', rgb: '255,211,90' },
    blanca: { nombre: 'blanca', p: '#f2eeff', o: '#c4bce0', c: '#ffffff', rgb: '242,238,255' },
    roja: { nombre: 'roja', p: '#ff5a6e', o: '#c83048', c: '#ffb3bd', rgb: '255,90,110' },
  };
  const MENSAJES = (Array.isArray(X.jardin) && X.jardin.length ? X.jardin : [
    'Las cosas lindas crecen así: de a poquito, con cariño, todos los días.',
    'Esta flor existe porque tú la cuidaste. Como tantas cosas buenas.',
  ]).filter((m) => typeof m === 'string' && m.trim());

  /* ---- días y guardado ---- */
  const dia = () => { const h = NU.hoy(); return Math.round(Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) / 864e5); };
  const vacio = () => ({ plantas: [null, null, null], ramo: 0, flores: 0 });
  const valido = (g) => g && typeof g === 'object' && Array.isArray(g.plantas) && g.plantas.length === HUECOS.length;
  let memo = null;                                         // con ?dia=… (modo ensayo) no se guarda nada
  const leer = () => {
    const g = NU.leer('nu_jardin', null);
    if (NU.ensayo) return memo || (memo = JSON.parse(JSON.stringify(valido(g) ? g : vacio())));
    return valido(g) ? g : vacio();
  };
  const escribir = (g) => { if (NU.ensayo) memo = g; else NU.guardar('nu_jardin', g); };
  const etapa = (p) => (p ? Math.min(RIEGOS, p.riegos) : -1);
  const creciendo = (g) => g.plantas.filter((p) => p && p.riegos < RIEGOS);
  const tieneSed = (p) => !!p && p.riegos < RIEGOS && p.ultimo !== dia();
  const libres = (g) => g.plantas.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  const mayus = (t) => t[0].toUpperCase() + t.slice(1);

  /* ======================= en el paisaje ======================= */
  let halos = {}, boton = null;
  const med = { s: 1, oy: 0 };
  const px = (c, color, x, y, w = 2, h = 2) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };

  function jardinera(c) {
    const { x, y, w, h } = CAJA;
    px(c, '#2a1a12', x - 2, y + 2, w + 4, h);
    px(c, '#3b2418', x + 2, y - 2, w - 4, 4);
    for (let i = 6; i < w - 6; i += 10) px(c, '#5a3a26', x + i, y - 2, 4, 2);
    px(c, '#6b4429', x, y + 4, w, h - 4);
    px(c, '#8a5a3a', x, y + 4, w, 2);
    px(c, '#583620', x, y + 10, w, 2);
    for (let i = 0; i <= w - 2; i += 26) px(c, '#4a2d1b', x + i, y + 4, 2, h - 4);
    px(c, '#b98358', x - 2, y + 2, w + 4, 2);
  }
  function plantaChica(c, p, cx, t, quieto) {
    const base = CAJA.y + 2, e = etapa(p), col = COLORES[p.color] || COLORES.rosa;
    const vaiven = quieto ? 0 : Math.round(Math.sin(t * 1.3 + cx * .1) * (e >= 3 ? 1 : 0)) * 2;
    if (e === 0) { px(c, '#5a3a26', cx - 4, base - 2, 8, 2); px(c, '#d9b98a', cx - 1, base - 2, 2, 2); return; }
    const alto = [0, 4, 8, 14, 20, 24][e];
    for (let y = 0; y < alto; y += 2) px(c, '#4f9a44', cx - 1 + (y > alto / 2 ? vaiven / 2 : 0), base - 2 - y, 2, 2);
    const hoja = (dy, lado) => { const yy = base - dy, xx = cx + (lado > 0 ? 1 : -5) + (dy > alto / 2 ? vaiven / 2 : 0); px(c, '#6cc25a', xx, yy, 4, 2); px(c, '#8ed070', xx + (lado > 0 ? 2 : 0), yy - 2, 2, 2); };
    hoja(4, -1); if (e >= 2) hoja(6, 1); if (e >= 3) { hoja(10, -1); hoja(12, 1); }
    const tx = cx + vaiven, ty = base - alto - 2;
    if (e === 4) { px(c, '#3f7d36', tx - 2, ty + 2, 4, 2); px(c, col.p, tx - 2, ty - 2, 4, 4); px(c, col.c, tx - 2, ty - 2, 2, 2); }
    if (e === 5) {
      px(c, col.p, tx - 2, ty - 6, 4, 4); px(c, col.p, tx - 2, ty + 2, 4, 4); px(c, col.p, tx - 6, ty - 2, 4, 4); px(c, col.p, tx + 2, ty - 2, 4, 4);
      px(c, col.p, tx - 4, ty - 4); px(c, col.p, tx + 2, ty - 4); px(c, col.p, tx - 4, ty + 2); px(c, col.p, tx + 2, ty + 2);
      px(c, col.c, tx - 2, ty - 6, 2, 2); px(c, col.c, tx - 6, ty - 2, 2, 2); px(c, col.c, tx - 4, ty - 4);
      px(c, '#ffd35a', tx - 2, ty - 2, 4, 4); px(c, '#fff1b0', tx - 2, ty - 2, 2, 2);
    }
  }
  function enPaisaje(dt, t, q) {
    if (!q.ve(CAJA.x + CAJA.w / 2, 140)) return;
    const c = q.ctx, g = leer();
    c.globalAlpha = q.vida;
    jardinera(c);
    g.plantas.forEach((p, i) => { if (p) plantaChica(c, p, HUECOS[i], t, q.quieto); });
    c.globalCompositeOperation = 'lighter';
    g.plantas.forEach((p, i) => {
      if (etapa(p) !== RIEGOS) return;
      const col = COLORES[p.color] || COLORES.rosa, h = halos[p.color] || (halos[p.color] = NU.halo(64, col.rgb, 2));
      q.luz(h, HUECOS[i], CAJA.y - 24, 13 + (q.quieto ? 0 : Math.sin(t * 1.6 + i) * 1.5), .55 * q.vida);
    });
    c.globalCompositeOperation = 'source-over';
    const cx = CAJA.x + CAJA.w / 2;
    if (g.plantas.some(tieneSed)) {
      const b = q.quieto ? 1 : .7 + .3 * Math.sin(t * 2.4), y = CAJA.y - 40 - (q.quieto ? 0 : Math.round(Math.sin(t * 2) * 2) * 2);
      c.globalAlpha = b * q.vida;
      px(c, '#1b2a4a', cx - 3, y - 2, 6, 2); px(c, '#1b2a4a', cx - 5, y, 10, 4); px(c, '#1b2a4a', cx - 7, y + 4, 14, 8); px(c, '#1b2a4a', cx - 5, y + 12, 10, 2);
      px(c, '#bfe6ff', cx - 1, y, 2, 2); px(c, '#9fd8ff', cx - 3, y + 2, 6, 2); px(c, '#6fb4f0', cx - 5, y + 4, 10, 6); px(c, '#4f8ed0', cx - 3, y + 10, 6, 2); px(c, '#ffffff', cx - 3, y + 4, 2, 4);
    } else if (!g.plantas.some(Boolean)) {
      for (let i = 0; i < 4; i++) {
        const b = q.quieto ? .9 : .35 + .65 * Math.max(0, Math.sin(t * 1.7 + i * 1.6)), x = CAJA.x + 10 + i * 20, y = CAJA.y - 10 - (i % 2) * 10;
        c.globalAlpha = b * q.vida; px(c, '#fff0b8', x - 3, y - 1, 6, 2); px(c, '#fff0b8', x - 1, y - 3, 2, 6);
      }
    }
    c.globalAlpha = 1;
  }

  /* ======================= de cerca ======================= */
  const W = 192, H = 144, SUELO = 92, SLOT = [62, 96, 130];  // lienzo de pixel art
  const ALTO = [0, 9, 18, 27, 35, 41];                      // alto del tallo por etapa
  let raiz, lienzo, pant, ctx, txt, acciones, salir, abierto = false, volver = null, tiempo = 0;
  let vis = [null, null, null];                             // cómo se ve cada planta ahora (para animar)
  let parts = [], lucs = [], regadera = null, cola = null, bloqueo = false, nieve = false, eligiendo = null;
  let fondo = null, regaderaImg = null;
  const brillo = {};
  const bucle = NU.bucle(30, (dt) => cuadro(dt));

  function sincronizar(inmediato) {
    const g = leer();
    vis = g.plantas.map((p, i) => {
      const v = vis[i];
      if (!p) return null;
      const meta = etapa(p);
      if (!v || v.color !== p.color) return { color: p.color, g: inmediato ? meta : -1, meta, abre: meta >= RIEGOS ? 1 : 0, boing: 0 };
      v.meta = meta; if (inmediato) { v.g = meta; v.abre = meta >= RIEGOS ? 1 : 0; }
      return v;
    });
  }

  /* ---- dibujo con píxeles de 1 ---- */
  const P = (color, x, y, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function hacerFondo() {
    const c = NU.lienzo(W, H), k = c.getContext('2d'), Q = (col, x, y, w = 1, h = 1) => { k.fillStyle = col; k.fillRect(x, y, w, h); };
    /* pared de troncos */
    for (let y = 0; y < 84; y += 12) {
      Q('#6b4429', 0, y, W, 12); Q('#8a5a3a', 0, y + 1, W, 2); Q('#4a2d1b', 0, y + 9, W, 2); Q('#2a1a12', 0, y + 11, W, 1);
      for (let i = 0; i < 26; i++) { const x = (i * 53 + y * 7) % W; Q('#5a3820', x, y + 4 + (i % 3), 6 + (i % 4) * 3, 1); }
    }
    /* ventana con luz cálida */
    const vx = 14, vy = 6, vw = 58, vh = 46;
    Q('#3a2214', vx - 4, vy - 4, vw + 8, vh + 8); Q('#8a5a3a', vx - 3, vy - 3, vw + 6, 2);
    const gr = k.createLinearGradient(0, vy, 0, vy + vh); gr.addColorStop(0, '#ffe3a0'); gr.addColorStop(1, '#ffa94a');
    k.fillStyle = gr; k.fillRect(vx, vy, vw, vh);
    Q('#f6c6d8', vx, vy, 10, vh); Q('#f6c6d8', vx + vw - 10, vy, 10, vh); Q('#e7a3be', vx + 9, vy, 1, vh); Q('#e7a3be', vx + vw - 10, vy, 1, vh);
    Q('#3a2214', vx + vw / 2 - 1, vy, 2, vh); Q('#3a2214', vx, vy + vh / 2 - 1, vw, 2);
    Q('#5a3820', vx - 6, vy + vh + 2, vw + 12, 4); Q('#8a5a3a', vx - 6, vy + vh + 2, vw + 12, 1);
    /* cimiento de piedras */
    Q('#2f3350', 0, 80, W, 10);
    for (let x = -6, i = 0; x < W; x += 16, i++) { Q('#4a4f72', x + (i % 2) * 4, 81, 14, 4); Q('#5b6188', x + (i % 2) * 4, 81, 14, 1); Q('#3c4060', x + 8 - (i % 2) * 4, 85, 14, 4); }
    /* suelo */
    if (nieve) {
      Q('#cdd8f0', 0, 90, W, H - 90); Q('#e8eeff', 0, 90, W, 3);
      for (let i = 0; i < 90; i++) Q(i % 3 ? '#b4c2e2' : '#f4f7ff', (i * 37) % W, 93 + (i * 13) % (H - 93), 2, 1);
    } else {
      Q('#1d4a34', 0, 90, W, H - 90); Q('#2a6a45', 0, 90, W, 2);
      for (let i = 0; i < 110; i++) Q(i % 4 ? '#2f7a4c' : '#3f9a5c', (i * 37) % W, 93 + (i * 13) % (H - 93), 1, 2 + (i % 3));
    }
    /* florcitas silvestres */
    const fl = ['#ff8fc8', '#7cc8ff', '#ffd35a', '#b892ff', '#f2eeff'];
    for (let i = 0; i < 16; i++) { const x = (i * 71 + 9) % W, y = 132 + (i * 7) % 10; if (x > 26 && x < 166) continue; Q('#3f8a3a', x, y, 1, 4); Q(fl[i % 5], x - 1, y - 1, 3, 1); Q(fl[i % 5], x, y - 2, 1, 3); Q('#ffe28a', x, y - 1, 1, 1); }
    /* farol a la derecha */
    Q('#2a2440', 178, 20, 3, 116); Q('#3a3456', 174, 134, 11, 3);
    Q('#2a2440', 172, 10, 15, 3); Q('#ffcf7a', 174, 13, 11, 10); Q('#fff1c0', 176, 15, 4, 6); Q('#2a2440', 172, 23, 15, 2); Q('#2a2440', 176, 6, 7, 4);
    /* la jardinera */
    Q('rgba(0,0,0,.33)', 30, 128, 132, 5);
    Q('#6b4429', 32, 98, 128, 30); Q('#7a4e30', 32, 99, 128, 8); Q('#583620', 32, 108, 128, 1); Q('#583620', 32, 118, 128, 1); Q('#4a2d1b', 32, 126, 128, 2);
    for (let i = 0; i < 40; i++) Q('#5d3a22', 36 + (i * 29) % 120, 101 + (i * 7) % 24, 4 + i % 5, 1);
    [32, 94, 156].forEach((x) => { Q('#4a2d1b', x, 98, 4, 30); Q('#c9a27a', x + 1, 101, 2, 2); Q('#c9a27a', x + 1, 122, 2, 2); });
    Q('#b98358', 30, 94, 132, 4); Q('#d9a878', 30, 94, 132, 1); Q('#8a5a3a', 30, 97, 132, 1);
    return c;
  }
  function hacerRegadera() {
    const c = NU.lienzo(34, 24), k = c.getContext('2d'), Q = (col, x, y, w = 1, h = 1) => { k.fillStyle = col; k.fillRect(x, y, w, h); };
    Q('#4e7fa8', 16, 2, 10, 2); Q('#4e7fa8', 14, 3, 2, 6); Q('#4e7fa8', 26, 3, 2, 6);
    Q('#2f5578', 13, 8, 17, 13); Q('#7fb0d8', 14, 9, 15, 11); Q('#a8d0f0', 15, 9, 3, 10); Q('#5d91bd', 14, 16, 15, 2); Q('#ff8fc8', 21, 11, 3, 3); Q('#ffd0e8', 21, 11, 1, 1);
    for (let i = 0; i < 9; i++) { Q('#2f5578', 12 - i, 16 - i, 2, 3); Q('#7fb0d8', 12 - i, 17 - i, 1, 1); }
    Q('#2f5578', 0, 4, 5, 6); Q('#7fb0d8', 1, 5, 3, 4); Q('#d2ecff', 1, 5, 1, 4);
    return c;
  }

  function hoja(x, y, lado, k, caida, osc) {
    /* hoja ovalada que sube un poco hacia la punta; con sed cuelga */
    const l = Math.max(2, Math.round(9 * k)), grosor = .8 + 2.2 * k;
    for (let i = 0; i < l; i++) {
      const u = (i + .5) / l, g = Math.max(1, Math.round(Math.sin(u * Math.PI) * grosor * (u < .5 ? 1 : 1.1 - u * .3)));
      const xx = x + lado * (i + 1) + osc, yy = Math.round(y - i * (.45 - caida * .75) - u * u * 2 * (1 - caida));
      P('#2f7a2e', xx, yy - g + 1, 1, g + 1);
      P(i % 3 === 1 ? '#4fa843' : '#5cb84c', xx, yy - g + 1, 1, g);
      if (g > 1) P('#8ed070', xx, yy - g + 1, 1, 1);
      if (g > 2) P('#3f9a3a', xx, yy, 1, 1);
    }
  }
  function flor(cx, cy, col, abre, giro) {
    const r = 1 + 7 * abre, pet = Math.max(1, Math.round(1 + 4 * abre));
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + giro, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .9;
      ctx.fillStyle = col.o; ctx.fillRect(Math.round(x - pet / 2), Math.round(y - pet / 2), pet + 1, pet + 1);
      ctx.fillStyle = col.p; ctx.fillRect(Math.round(x - pet / 2), Math.round(y - pet / 2), pet, pet);
      if (pet > 2) { ctx.fillStyle = col.c; ctx.fillRect(Math.round(x - pet / 2), Math.round(y - pet / 2), 1, 1); }
    }
    const n = abre > .3 ? 5 : 2;
    P('#e0a028', cx - n / 2, cy - n / 2, n + 1, n + 1); P('#ffd35a', cx - n / 2, cy - n / 2, n, n); P('#fff1b0', cx - n / 2, cy - n / 2, 1, 1);
  }
  function plantaGrande(i, v, t, sed) {
    const cx = SLOT[i], col = COLORES[v.color] || COLORES.rosa, g = v.g, quieto = NU.calma.matches;
    if (g < 0) return;
    const caida = sed ? 1 : 0, sq = 1 + Math.sin(Math.min(1, v.boing) * Math.PI * 3) * .12 * v.boing;
    if (g < 1.5) { P('#5a3a26', cx - 8, SUELO - 2, 16, 2); P('#6e4a32', cx - 6, SUELO - 3, 12, 1); P('#7d5638', cx - 3, SUELO - 4, 6, 1); }
    if (g < 1) { P('#c49a64', cx - 2, SUELO - 6, 4, 3); P('#e8cc9a', cx - 1, SUELO - 6, 2, 1); P('#9a7448', cx - 2, SUELO - 4, 4, 1); if (g <= .05) { v.tope = [cx, SUELO - 4]; return; } }
    const e = Math.min(5, Math.floor(g)), sig = Math.min(5, e + 1);
    const base = g < 1 ? ALTO[1] * g : ALTO[e] + (ALTO[sig] - ALTO[e]) * (g - e);
    const alto = Math.max(1, Math.round(base * sq));
    const lean = (quieto ? 0 : Math.sin(t * 1.1 + i * 2)) * Math.min(1, alto / 30) * 1.6 + caida * 2.5;
    const off = (h) => Math.round(lean * Math.pow(h / Math.max(1, alto), 2));
    for (let h = 0; h < alto; h++) { P('#3f8a3a', cx + off(h), SUELO - 2 - h, 2, 1); P('#5fae4f', cx + off(h), SUELO - 2 - h, 1, 1); }
    const hojas = [[1, -1, 0], [1, 1, 0], [.3, -1, 2], [.48, 1, 2.5], [.64, -1, 3], [.78, 1, 3.5]];
    hojas.forEach(([f, lado, desde], j) => {
      if (j < 2 && (g >= 2.6 || g < .3)) return;
      if (j >= 2 && g < desde) return;
      const tam = j < 2 ? Math.min(.5, g * .5) : Math.min(1, (g - desde + .4) / 1.2);
      const h = Math.max(0, Math.round(alto * f) - 1);
      const osc = quieto ? 0 : Math.round(Math.sin(t * 1.7 + j + i) * .6);
      hoja(cx + (lado > 0 ? 1 : 0) + off(h), SUELO - 2 - h, lado, tam, caida, osc);
    });
    const tx = cx + off(alto) + 1, ty = SUELO - 3 - alto;
    if (g >= 4 && v.abre < .05) {
      const b = Math.min(1, (g - 4) / .6), hb = Math.round(5 * b);
      P('#3f7d36', tx - 2, ty, 4, 2);
      P(col.o, tx - 2, ty - hb, 4, hb + 1); P(col.p, tx - 1, ty - hb, 2, hb); P('#3f7d36', tx - 2, ty - 1, 1, 2); P('#3f7d36', tx + 1, ty - 1, 1, 2);
    }
    if (v.abre >= .05) { P('#3f7d36', tx - 2, ty, 4, 2); flor(tx, ty - 3, col, v.abre, quieto ? 0 : Math.sin(t * .7 + i) * .12); }
    v.tope = [tx, ty - 3];
  }

  function cuadro(dt) {
    if (!abierto) return;
    tiempo += dt;
    const t = tiempo, quieto = NU.calma.matches, g = leer(), hoy = dia();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(fondo, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .28 + (quieto ? 0 : .04 * Math.sin(t * 2.3)); ctx.drawImage(brillo.calido, 43 - 70, 29 - 60, 140, 120);
    ctx.globalAlpha = .45 + (quieto ? 0 : .05 * Math.sin(t * 3.1)); ctx.drawImage(brillo.calido, 179 - 40, 18 - 40, 80, 80);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    /* tierra, más oscura donde se regó hoy */
    P('#3b2418', 34, 89, 124, 6);
    g.plantas.forEach((p, i) => { if (p && p.ultimo === hoy && !(regadera && regadera.cola.includes(i))) { P('#24130b', SLOT[i] - 15, 89, 30, 6); P('#4a6d8a', SLOT[i] - 9, 91, 2, 1); P('#4a6d8a', SLOT[i] + 6, 92, 2, 1); } });
    for (let j = 0; j < 22; j++) P(j % 3 ? '#5a3a26' : '#6e4a32', 36 + (j * 23) % 120, 90 + (j * 5) % 4, 2, 1);

    /* plantas */
    vis.forEach((v, i) => {
      if (!v || v.saliendo) return;
      const p = g.plantas[i];
      if (!quieto) {
        if (v.g < v.meta && !v.espera) v.g = Math.min(v.meta, v.g + dt / (v.g < 0 ? .55 : 1.1));
        if (v.meta >= RIEGOS && v.g >= RIEGOS && v.abre < 1 && !v.espera) v.abre = Math.min(1, v.abre + dt / 1.4);
        v.boing = Math.max(0, v.boing - dt / .9);
      } else if (!v.espera) { v.g = v.meta; v.abre = v.meta >= RIEGOS ? 1 : 0; }
      if (v.g < 0 && v.caer) { const u = 1 + v.g, y = Math.round(-4 + (SUELO - 6 + 4) * u * u); P('#7a5530', SLOT[i] - 2, y - 1, 5, 5); P('#c49a64', SLOT[i] - 1, y, 3, 3); P('#e8cc9a', SLOT[i] - 1, y, 1, 1); }
      plantaGrande(i, v, t, tieneSed(p) && !(regadera && regadera.cola.includes(i)));
    });
    ctx.globalCompositeOperation = 'lighter';
    vis.forEach((v, i) => {
      if (!v || !v.tope || v.abre < .2 || v.saliendo) return;
      const b = brillo[v.color] || (brillo[v.color] = NU.halo(32, (COLORES[v.color] || COLORES.rosa).rgb, 2));
      ctx.globalAlpha = .55 * v.abre * (quieto ? 1 : .85 + .15 * Math.sin(t * 1.8 + i)); ctx.drawImage(b, v.tope[0] - 14, v.tope[1] - 14, 28, 28);
    });
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;

    /* burbujita de sed */
    if (!regadera) g.plantas.forEach((p, i) => {
      const v = vis[i];
      if (!tieneSed(p) || !v || v.g < 0) return;
      const y = Math.round((v.tope ? v.tope[1] : SUELO - 10) - 12 - (quieto ? 0 : Math.sin(t * 2.2 + i) * 1.5)), x = SLOT[i] + 8;
      P('#1b2a4a', x - 6, y - 5, 13, 9); P('#1b2a4a', x - 5, y - 6, 11, 11);
      P('#e8eeff', x - 5, y - 5, 11, 9); P('#e8eeff', x - 4, y - 6, 9, 11); P('#e8eeff', x - 4, y + 5, 2, 2); P('#e8eeff', x - 5, y + 7, 1, 1);
      P('#9fd8ff', x, y - 4, 1, 1); P('#6fb4f0', x - 1, y - 3, 3, 2); P('#6fb4f0', x - 2, y - 1, 5, 3); P('#4f8ed0', x - 1, y + 2, 3, 1); P('#ffffff', x - 1, y - 1, 1, 2);
    });

    /* ramo: las flores suben y se juntan */
    vis.forEach((v, i) => {
      if (!v || !v.saliendo) return;
      v.u = Math.min(1, (v.u || 0) + dt / (quieto ? .01 : 1.3)); const u = v.u, e = u * u * (3 - 2 * u);
      const x0 = v.tope ? v.tope[0] : SLOT[i], y0 = v.tope ? v.tope[1] : 50, x = x0 + (96 + (i - 1) * 6 - x0) * e, y = y0 + (40 - y0) * e;
      ctx.globalAlpha = u < .85 ? 1 : (1 - u) / .15;
      P('#3f8a3a', x, y + 3, 2, Math.round(4 + 12 * e)); flor(x, y, COLORES[v.color] || COLORES.rosa, 1, 0);
      ctx.globalAlpha = 1;
      if (u >= 1) vis[i] = null;
    });

    if (regadera) moverRegadera(dt);

    /* partículas */
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.v += dt; if (q.v > q.d) { parts.splice(i, 1); continue; }
      q.vy += (q.gr || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.tipo === 'gota' && q.y >= SUELO - 2) { parts.splice(i, 1); for (let k = 0; k < 2; k++) parts.push({ tipo: 'salpica', x: q.x, y: SUELO - 3, vx: azar(-26, 26), vy: azar(-40, -15), gr: 220, v: 0, d: .35 }); continue; }
      ctx.globalAlpha = Math.min(1, (q.d - q.v) * 3);
      if (q.tipo === 'gota') { P('#9fd8ff', q.x, q.y, 1, 2); P('#e6f6ff', q.x, q.y, 1, 1); }
      else if (q.tipo === 'salpica') P('#bfe6ff', q.x, q.y, 1, 1);
      else if (q.tipo === 'tierra') P('#6e4a32', q.x, q.y, 2, 1);
      else if (q.tipo === 'brillo') { P('#fff0b8', q.x - 1, q.y, 3, 1); P('#fff0b8', q.x, q.y - 1, 1, 3); }
      else if (q.tipo === 'corazon') { const c = q.c || '#ff7aa8'; P(c, q.x - 2, q.y, 2, 2); P(c, q.x + 1, q.y, 2, 2); P(c, q.x - 2, q.y + 1, 5, 2); P(c, q.x - 1, q.y + 3, 3, 1); P(c, q.x, q.y + 4, 1, 1); P('#ffffff', q.x - 1, q.y + 1, 1, 1); }
    }
    ctx.globalAlpha = 1;

    /* luciérnagas y nieve */
    ctx.globalCompositeOperation = 'lighter';
    lucs.forEach((f, i) => {
      if (!quieto) { f.a += azar(-1.5, 1.5) * dt; f.x += Math.cos(f.a) * 9 * dt; f.y += Math.sin(f.a) * 5 * dt; if (f.x < 0) f.x = W; if (f.x > W) f.x = 0; if (f.y < 20) f.a = Math.abs(f.a); if (f.y > 136) f.a = -Math.abs(f.a); }
      const b = quieto ? .7 : Math.max(0, Math.sin(t * (1.2 + i * .2) + i * 2));
      ctx.globalAlpha = b * .7; ctx.drawImage(brillo.verde, f.x - 6, f.y - 6, 12, 12); ctx.globalAlpha = b; P('#fdffc9', f.x, f.y, 1, 1);
    });
    ctx.globalCompositeOperation = 'source-over';
    if (nieve) for (let i = 0; i < 40; i++) { ctx.globalAlpha = .6 + .4 * ((i * 7) % 5) / 5; P('#f4f7ff', (i * 47 + (quieto ? 0 : t * 4) + Math.sin(t + i) * 3) % W, (i * 31 + (quieto ? 0 : t * (8 + i % 5 * 2))) % H, 1, 1); }
    ctx.globalAlpha = 1;

    pant.drawImage(ctx.canvas, 0, 0);
    if (cola && !regadera && !parts.some((q) => q.tipo === 'gota')) { const f = cola; cola = null; setTimeout(f, quieto ? 0 : 350); }
  }

  /* ---- regadera ---- */
  function moverRegadera(dt) {
    const r = regadera, quieto = NU.calma.matches;
    r.t += dt;
    const ir = (x, y, d) => { const u = Math.min(1, r.t / d), e = u * u * (3 - 2 * u); r.x = r.x0 + (x - r.x0) * e; r.y = r.y0 + (y - r.y0) * e + (quieto ? 0 : -Math.sin(u * Math.PI) * 6); return u >= 1; };
    const fase = (n) => { r.fase = n; r.t = 0; r.x0 = r.x; r.y0 = r.y; };
    if (r.fase === 'viaja') { if (ir(SLOT[r.cola[0]] + 19, 40, quieto ? .01 : .55)) fase('inclina'); }
    else if (r.fase === 'inclina') { r.ang = -.6 * Math.min(1, r.t / .25); if (r.t >= .25 || quieto) fase('riega'); }
    else if (r.fase === 'riega') {
      const ca = Math.cos(r.ang), sa = Math.sin(r.ang), lx = -18, ly = -5, pico = [r.x + lx * ca - ly * sa, r.y + lx * sa + ly * ca];
      if (!quieto) for (let k = 0; k < 3; k++) parts.push({ tipo: 'gota', x: pico[0] + azar(-2, 1), y: pico[1] + azar(-1, 2), vx: azar(-12, -2), vy: azar(5, 25), gr: 260, v: 0, d: 2 });
      if (!quieto && Math.random() < .3) NU.pip([[1500 + azar(0, 700), 0, .03]], 'sine', .012);
      if (r.t >= (quieto ? 0 : 1)) {
        const i = r.cola.shift(), v = vis[i];
        if (v) { v.espera = false; v.boing = 1; }
        if (!quieto) for (let k = 0; k < 7; k++) parts.push({ tipo: 'brillo', x: SLOT[i] + azar(-10, 10), y: SUELO - azar(8, 40), vx: azar(-8, 8), vy: azar(-20, -6), v: 0, d: azar(.6, 1.1) });
        NU.pip([[660, 0, .06, 880], [880, .07, .08, 990]], 'triangle', .04);
        fase('endereza');
      }
    } else if (r.fase === 'endereza') { r.ang = -.6 * (1 - Math.min(1, r.t / .25)); if (r.t >= .25 || quieto) fase(r.cola.length ? 'viaja' : 'vuelve'); }
    else if (r.fase === 'vuelve') { if (ir(232, 24, quieto ? .01 : .6)) { regadera = null; return; } }
    ctx.save(); ctx.translate(Math.round(r.x), Math.round(r.y)); ctx.rotate(r.ang); ctx.drawImage(regaderaImg, -17, -14); ctx.restore();
  }

  /* ======================= acciones ======================= */
  function regar() {
    if (bloqueo) return;
    const g = leer(), hoy = dia(), idx = [], nuevas = [];
    g.plantas.forEach((p, i) => { if (tieneSed(p)) idx.push(i); });
    if (!idx.length) return;
    idx.forEach((i) => { const p = g.plantas[i]; p.riegos += 1; p.ultimo = hoy; if (p.riegos >= RIEGOS) { g.flores = (g.flores || 0) + 1; nuevas.push({ i, p, n: g.flores }); } });
    escribir(g);
    idx.forEach((i) => { if (!vis[i]) vis[i] = { color: g.plantas[i].color, g: etapa(g.plantas[i]) - 1, abre: 0, boing: 0 }; vis[i].meta = etapa(g.plantas[i]); vis[i].espera = true; });
    bloqueo = true; pintarAcciones(); decir('');
    regadera = { x: 232, y: 24, x0: 232, y0: 24, t: 0, ang: 0, fase: 'viaja', cola: [...idx] };
    NU.pip([[520, 0, .1, 700]], 'sine', .04);
    cola = () => {
      if (nuevas.length) return florecio(nuevas, 0);
      bloqueo = false; pintarAcciones();
      const faltan = Math.min(...creciendo(leer()).map((p) => RIEGOS - p.riegos));
      decir(faltan === 1 ? 'Algo se está abriendo… mañana vas a ver una sorpresa.' : 'Mañana van a estar un poquito más grandes.');
    };
  }
  function florecio(lista, k) {
    const { i, p, n } = lista[k], col = COLORES[p.color] || COLORES.rosa, calma = NU.calma.matches;
    const sigue = () => {
      if (k + 1 < lista.length) return florecio(lista, k + 1);
      bloqueo = false; pintarAcciones();
      decir(leer().plantas.every((q) => q && q.riegos >= RIEGOS) ? 'Tu jardín está completo. Cuando quieras, puedes hacer un ramo.' : 'Las otras siguen creciendo.');
    };
    setTimeout(() => {
      const v = vis[i], [x, y] = (v && v.tope) || [SLOT[i], 50];
      if (!calma) for (let j = 0; j < 14; j++) parts.push({ tipo: j % 2 ? 'corazon' : 'brillo', c: col.p, x: x + azar(-4, 4), y: y + azar(-4, 4), vx: azar(-30, 30), vy: azar(-46, -14), v: 0, d: azar(1, 1.8) });
      NU.pip([[660, 0], [880, .1], [1100, .2], [1320, .32, .4]]);
      setTimeout(() => { if (abierto) T.mostrar({ dibujo: 'flor', titulo: `¡Floreció una flor ${col.nombre}!`, texto: MENSAJES.length ? MENSAJES[(n - 1) % MENSAJES.length] : '', botones: [{ t: 'Qué lindo' }], cerrar: sigue }); else sigue(); }, calma ? 0 : 1100);
    }, calma ? 0 : 1300);
  }
  function plantar(color, hueco) {
    const g = leer(), l = libres(g), i = hueco !== undefined && hueco !== null && !g.plantas[hueco] ? hueco : l[0];
    if (i === undefined || bloqueo) return;
    g.plantas[i] = { color, riegos: 0, ultimo: 0, desde: dia() };
    escribir(g);
    vis[i] = { color, g: -1, meta: 0, abre: 0, boing: 0, caer: true };
    NU.pip([[440, 0, .08, 330], [520, .1, .1, 400]], 'triangle', .06);
    bloqueo = true; pintarAcciones(); decir('');
    setTimeout(() => {
      if (!NU.calma.matches) for (let k = 0; k < 9; k++) parts.push({ tipo: 'tierra', x: SLOT[i] + azar(-3, 3), y: SUELO - 3, vx: azar(-30, 30), vy: azar(-40, -15), gr: 200, v: 0, d: .5 });
      NU.pip([[200, 0, .08, 140]], 'triangle', .07);
      bloqueo = false; pintarAcciones();
      decir(`Una semilla ${COLORES[color].nombre}. Riégala cada día que vengas y en ${RIEGOS} días va a florecer.`);
    }, NU.calma.matches ? 0 : 560);
  }
  function hacerRamo() {
    if (bloqueo) return;
    const g = leer(), idx = g.plantas.map((p, i) => (p && p.riegos >= RIEGOS ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    idx.forEach((i) => { g.plantas[i] = null; if (vis[i]) { vis[i].saliendo = true; vis[i].u = 0; } });
    g.ramo = (g.ramo || 0) + idx.length; escribir(g);
    bloqueo = true; pintarAcciones(); decir('');
    NU.pip([[880, 0], [990, .1], [1320, .2, .35]]);
    setTimeout(() => {
      if (!NU.calma.matches) for (let j = 0; j < 16; j++) parts.push({ tipo: j % 3 ? 'corazon' : 'brillo', x: 96 + azar(-8, 8), y: 40 + azar(-6, 6), vx: azar(-40, 40), vy: azar(-50, -10), v: 0, d: azar(1, 2) });
      vis = vis.map((v) => (v && v.saliendo ? null : v));
      T.mostrar({
        dibujo: 'regalo', titulo: 'Un ramo para ti',
        texto: `Juntaste ${idx.length === 1 ? 'una flor' : idx.length + ' flores'} de tu jardín.`,
        sub: `En total, ${g.ramo} ${g.ramo === 1 ? 'flor cultivada' : 'flores cultivadas'} por ti. La jardinera quedó lista para plantar de nuevo.`,
        botones: [{ t: 'Qué lindo' }],
        cerrar: () => { bloqueo = false; pintarAcciones(); estado(); },
      });
    }, NU.calma.matches ? 0 : 1400);
  }

  /* ---- interfaz ---- */
  const decir = (t) => { if (txt) { txt.textContent = t; txt.classList.toggle('ver', !!t); } };
  function pintarAcciones() {
    if (!acciones) return;
    acciones.textContent = '';
    const g = leer(), b = (t, f, clase = '', des = false) => { const e = crear('button', { type: 'button', textContent: t, className: clase, disabled: des || bloqueo }); on(e, 'click', f); acciones.append(e); return e; };
    if (eligiendo !== null) {
      Object.keys(COLORES).forEach((k) => { const e = b(mayus(COLORES[k].nombre), () => { const h = eligiendo; eligiendo = null; plantar(k, h); }, 'color'); e.style.setProperty('--c', COLORES[k].p); });
      b('Volver', () => { eligiendo = null; pintarAcciones(); estado(); }, 'volver');
      return;
    }
    const sed = g.plantas.some(tieneSed), l = libres(g).length, abiertas = g.plantas.some((p) => p && p.riegos >= RIEGOS), crece = creciendo(g).length, hay = g.plantas.some(Boolean);
    if (hay) b(sed ? 'Regar' : 'Ya regadas hoy', regar, sed ? 'principal' : '', !sed);
    if (l) b(hay ? 'Plantar otra' : 'Plantar una semilla', () => { eligiendo = libres(leer())[0]; pintarAcciones(); decir('¿De qué color?'); }, hay ? '' : 'principal');
    if (abiertas && !crece) b('Hacer un ramo', hacerRamo);
  }
  function estado() {
    const g = leer(), flores = g.ramo || 0;
    if (!g.plantas.some(Boolean)) decir(flores ? `Tierra fresca otra vez. Ya llevas ${flores} ${flores === 1 ? 'flor cultivada' : 'flores cultivadas'}.` : 'Una jardinera con tierra fresca, esperando semillas.');
    else if (g.plantas.some(tieneSed)) decir('Las plantitas tienen sed.');
    else if (creciendo(g).length) decir('Hoy ya las regaste. Mañana van a estar un poquito más grandes.');
    else decir('Tu jardín está en flor.');
  }
  function tocarLienzo(e) {
    if (bloqueo) return;
    const r = lienzo.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (y < 30 || y > 130) return;
    const i = SLOT.findIndex((sx) => Math.abs(x - sx) < 17); if (i < 0) return;
    const p = leer().plantas[i];
    if (!p) { eligiendo = i; pintarAcciones(); decir('¿De qué color?'); return; }
    if (vis[i]) vis[i].boing = .7;
    NU.pip([[700 + i * 120, 0, .06]], 'sine', .04);
    const e2 = etapa(p), nombre = ['Una semilla', 'Un brotecito', 'Una plantita', 'Una plantita', 'Un capullo', 'Una flor'][e2];
    decir(e2 >= RIEGOS ? `Una flor ${COLORES[p.color].nombre}, abierta y brillando.` : `${nombre} ${COLORES[p.color].nombre}. Regada ${p.riegos} de ${RIEGOS} días${tieneSed(p) ? ', y tiene sed.' : '.'}`);
  }

  function montar() {
    if (raiz) return;
    const css = `
#huerto { position: fixed; inset: 0; z-index: 30; display: grid; place-items: center; padding: 70px 10px 14px; background: #0b0a26ee; opacity: 0; transition: opacity .45s; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
#huerto.ver { opacity: 1; }
#huerto-marco { display: grid; grid-template-columns: 100%; gap: 12px; justify-items: center; width: max(min(calc(100vw - 20px), 340px), min(calc(100vw - 20px), 880px, calc((100dvh - 360px - var(--st) - var(--sb)) * 1.3333))); transform: scale(.55); transition: transform .55s cubic-bezier(.2,1.1,.4,1); }
#huerto.ver #huerto-marco { transform: none; }
#huerto-lienzo { width: 100%; aspect-ratio: 4 / 3; display: block; image-rendering: pixelated; border: var(--px) solid var(--borde); background: #0b0a26; cursor: pointer; }
#huerto-texto { min-height: 2.3em; margin: 0; padding: 0 10px; text-align: center; font: 600 clamp(22px, 3.4vw, 28px)/1.15 'Caveat', cursive; color: #fff1d6; text-shadow: 0 2px 0 #1b1645; opacity: 0; transition: opacity .35s; text-wrap: balance; }
#huerto-texto.ver { opacity: 1; }
#huerto-acciones { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; width: 100%; }
#huerto-acciones button { flex: 1 1 150px; min-height: 50px; padding: 0 16px; font-size: 19px; background: var(--tinta); box-shadow: inset 0 0 0 3px #4a3d80; }
#huerto-acciones button:hover:not(:disabled) { background: var(--tinta2); }
#huerto-acciones button:disabled { opacity: .5; cursor: default; }
#huerto-acciones .principal { background: #a83a72; box-shadow: none; } #huerto-acciones .principal:hover:not(:disabled) { background: #c34a86; }
#huerto-acciones .color { flex: 1 1 30%; display: flex; align-items: center; gap: 8px; justify-content: center; }
#huerto-acciones .color::before { content: ''; width: 16px; height: 16px; background: var(--c); box-shadow: 0 0 0 2px #1b1645, 0 0 10px var(--c); }
#huerto-acciones .volver { flex-basis: 100%; }
#huerto-salir { position: fixed; left: calc(14px + var(--sl)); top: calc(14px + var(--st)); display: flex; align-items: center; gap: 10px; min-height: 50px; padding: 0 18px 0 14px; z-index: 31; }
#huerto-salir:hover { background: var(--tinta2); }
@media (prefers-reduced-motion: reduce) { #huerto, #huerto-marco { transition: none; } }`;
    document.head.append(crear('style', { textContent: css }));
    lienzo = crear('canvas', { id: 'huerto-lienzo', width: W, height: H });
    lienzo.setAttribute('aria-label', 'La jardinera vista de cerca');
    txt = crear('p', { id: 'huerto-texto' }); txt.setAttribute('aria-live', 'polite');
    acciones = crear('div', { id: 'huerto-acciones' });
    salir = crear('button', { type: 'button', id: 'huerto-salir', className: 'marco' }, crear('i', { className: 'ico i-salir' }), crear('span', { textContent: 'Volver' }));
    raiz = crear('section', { id: 'huerto', hidden: true }, salir, crear('div', { id: 'huerto-marco' }, lienzo, txt, acciones));
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Jardín');
    document.body.append(raiz);
    pant = lienzo.getContext('2d'); pant.imageSmoothingEnabled = false;
    ctx = NU.lienzo(W, H).getContext('2d'); ctx.imageSmoothingEnabled = false;
    regaderaImg = hacerRegadera();
    brillo.calido = NU.halo(64, '255,190,110', 2); brillo.verde = NU.halo(32, '206,255,130', 2);
    on(salir, 'click', () => { if (!bloqueo) cerrar(); });
    on(lienzo, 'pointerdown', tocarLienzo);
    on(raiz, 'click', (e) => { if (e.target === raiz && !bloqueo) cerrar(); });
  }

  function abrir() {
    if (abierto || T.abierta) return;
    montar();
    abierto = true; volver = document.activeElement; eligiendo = null; bloqueo = false; parts = []; regadera = null; cola = null;
    const ef = (NU.fiesta && NU.fiesta.estado && NU.fiesta.estado().efectos) || [];
    if (!fondo || nieve !== ef.includes('nieve')) { nieve = ef.includes('nieve'); fondo = hacerFondo(); }
    lucs = Array.from({ length: 7 }, () => ({ x: azar(0, W), y: azar(30, 130), a: azar(0, 6.28) }));
    vis = [null, null, null]; sincronizar(true);
    S.enfocar([CAJA.x - 30, CAJA.y - 50, CAJA.x + CAJA.w + 30, CAJA.y + CAJA.h + 10]);
    NU.pip([[520, 0, .08, 640], [640, .08, .1, 760]], 'sine', .04);
    setTimeout(() => {
      if (!abierto) return;
      raiz.hidden = false; NU.inerte(true, raiz);
      requestAnimationFrame(() => raiz.classList.add('ver'));
      pintarAcciones(); estado();
      tiempo = 0; bucle.iniciar(); cuadro(0);
      setTimeout(() => { if (abierto) S.pausar(); }, 500);
      const f = acciones.querySelector('button:not(:disabled)') || salir; f.focus({ preventScroll: true });
    }, NU.calma.matches ? 0 : 650);
  }
  function cerrar() {
    if (!abierto) return;
    abierto = false; bucle.parar(); regadera = null; cola = null; bloqueo = false; parts = [];
    raiz.classList.remove('ver'); NU.inerte(false);
    S.reanudar(); S.enfocar(null); S.redibujar();
    setTimeout(() => { if (!abierto) raiz.hidden = true; }, NU.calma.matches ? 0 : 450);
    if (volver && volver.isConnected) volver.focus({ preventScroll: true });
  }
  /* Esc: primero cierra la tarjeta (eso lo hace la página), después la vista de cerca */
  on(window, 'keydown', (e) => {
    if (e.key !== 'Escape' || !abierto || T.abierta) return;
    e.stopPropagation();
    if (eligiendo !== null) { eligiendo = null; pintarAcciones(); estado(); } else if (!bloqueo) cerrar();
  }, true);

  /* ---- montaje en el paisaje ---- */
  function colocar() {
    if (!boton) return;
    const { s, oy } = med, x0 = CAJA.x - 4, y0 = CAJA.y - 40, x1 = CAJA.x + CAJA.w + 4, y1 = CAJA.y + CAJA.h + 4;
    Object.assign(boton.style, { left: x0 * s + 'px', top: y0 * s + oy + 'px', width: Math.max(44, (x1 - x0) * s) + 'px', height: Math.max(44, (y1 - y0) * s) + 'px' });
  }
  NU.alCargar.push(async () => {
    const p = $('puntos'); if (!p) return;
    boton = crear('button', { type: 'button', id: 'hit-jardin', className: 'hit' }); boton.setAttribute('aria-label', 'Jardinera');
    on(boton, 'click', () => { if (!T.abierta && S.estado().introLista) abrir(); });
    p.append(boton);
    S.alMedir.push((s, oy) => { med.s = s; med.oy = oy; colocar(); });
    S.capas.suelo.push(enPaisaje);
    S.remedir();
    on(document, 'visibilitychange', () => { if (!document.hidden) { S.redibujar(); if (abierto && !bloqueo) { sincronizar(false); pintarAcciones(); estado(); } } });
  });
  NU.jardin = { estado: () => ({ ...leer(), hoy: dia() }), abrir, cerrar, get abierto() { return abierto; } };
})();
