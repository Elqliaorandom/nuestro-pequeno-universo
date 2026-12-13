/* Días especiales: fuegos artificiales, nieve, corazones y guirnaldas. Las fechas están en sorpresas.js */
(function () {
  'use strict';
  const NU = window.NU, S = NU.scene, { on, azar } = NU;
  const lista = ((window.SORPRESAS || {}).dias || []).filter((d) => d && d.desde);
  const num = (t) => { const m = /(\d\d?)-(\d\d?)$/.exec(t || ''); return m ? +m[1] * 100 + +m[2] : 0; };
  let hoy = null, fx = new Set(), nieve = null;
  let toques = 0;
  const propios = [];
  const azarN = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  function elegir() {
    const h = NU.hoy(), v = (h.getMonth() + 1) * 100 + h.getDate();
    hoy = lista.find((d) => { const a = num(d.desde), b = num(d.hasta || d.desde); return a <= b ? v >= a && v <= b : v >= a || v <= b; }) || null;
    fx = new Set(hoy ? [].concat(hoy.efectos || []) : []);
    S.guirnalda = fx.has('guirnalda') ? ['255,90,90', '110,230,130', '255,205,90', '120,170,255', '255,130,220'].map((c) => NU.halo(64, c, 1.8)) : null;
  }
  const FI = NU.fiesta = {
    mensaje: () => { if (!hoy || !hoy.mensaje) return ''; const n = hoy.anio ? NU.hoy().getFullYear() - hoy.anio : 0; return n === 1 ? hoy.mensaje.replace('{n} años', '1 año').replace('{n}', 1) : hoy.mensaje.replace('{n}', n || ''); },
    estado: () => ({ efectos: [...fx], propios: propios.length, toques, mensaje: FI.mensaje() }),
  };

  /* ---- fuegos: cada disparo depende solo del tiempo, así no se acumulan partículas ---- */
  const COL = [['#ff7aa8', '#ffd0de'], ['#ffd24f', '#fff4b8'], ['#7fc4ff', '#e0f4ff'], ['#8af0b8', '#e4ffe9'], ['#c79bff', '#f0e0ff'], ['#ff9a5c', '#ffe0b8']];
  const SUBE = .75, DURA = 2.7;
  const reflejos = [];
  let halos = null;
  /* formas: 0 corazón · 1 anillo doble · 2 crisantemo · 3 sauce dorado que cae */
  function estallido(c, x, y, a, n, R, quieto) {
    const h = azarN(n, 4), forma = h < .34 ? 0 : h < .54 ? 1 : h < .84 ? 2 : 3, ci = forma === 0 ? (azarN(n, 3) < .7 ? 0 : 4) : forma === 3 ? 1 : Math.floor(azarN(n, 3) * COL.length), [c1, c2] = COL[ci];
    const m = forma === 0 ? 60 : forma === 1 ? 64 : 84, u = quieto ? .35 : a / DURA, ex = 1 - Math.exp(-3.4 * (quieto ? 1 : a)), cae = quieto ? 0 : (forma === 3 ? 34 : 15) * a * a, al = Math.pow(1 - u, .9);
    c.globalAlpha = Math.max(0, 1 - u * 1.5) * .5; c.drawImage(halos[ci], x - R * 1.9, y - R * 1.9, R * 3.8, R * 3.8);
    if (a < .3 && !quieto) { c.globalAlpha = 1 - a / .3; c.drawImage(luzB, x - R, y - R, R * 2, R * 2); }
    const cola = forma === 0 ? 2 : forma === 3 ? 6 : 4;
    for (let i = 0; i < m; i++) {
      let dx, dy; const g = i / m * 6.2832;
      if (forma === 0) { dx = 1.1 * Math.pow(Math.sin(g), 3); dy = -1.1 * (13 * Math.cos(g) - 5 * Math.cos(2 * g) - 2 * Math.cos(3 * g) - Math.cos(4 * g)) / 16; } else { const r = forma === 1 ? (i % 2 ? 1 : .58) : .25 + .75 * Math.sqrt(azarN(n * 50 + i, 9)); dx = Math.cos(g) * r; dy = Math.sin(g) * r; }
      const chispa = u > .5 && !quieto ? .25 + .75 * Math.abs(Math.sin(a * 24 + i * 2)) : 1;
      for (let k = cola - 1; k >= 0; k--) {
        const e = ex * (1 - k * .075), l = k ? 3 : 5;
        c.globalAlpha = al * (1 - k / cola * .85) * chispa; c.fillStyle = k === 0 && (i % 2 === 0 || u < .2) ? c2 : c1;
        c.fillRect(Math.round(x + dx * R * e), Math.round(y + dy * R * e + cae * (1 - k * .1)), l, l);
      }
    }
    if (forma === 0) for (let i = 0; i < 14; i++) { const g = azarN(n * 9 + i, 2) * 6.28, r = azarN(n * 9 + i, 5) * .55; c.globalAlpha = al * Math.abs(Math.sin((quieto ? 1 : a) * 11 + i * 3)); c.fillStyle = '#fff0f5'; c.fillRect(Math.round(x + Math.cos(g) * R * r * ex), Math.round(y + (Math.sin(g) * r - .1) * R * ex + cae), 3, 3); }
    if (a < 1.4) reflejos.push([x, c1, (1 - a / 1.4) * .38]);
  }
  let luzB = null, prox = .3;
  function cielo(dt, t, q) {
    reflejos.length = 0;
    const c = q.ctx; c.globalCompositeOperation = 'lighter';
    if (fx.has('fuegos')) {
      if (q.quieto) [[980, 120, 1], [1560, 170, 2], [1840, 110, 3]].forEach(([x, y, n]) => estallido(c, x, y, .9, n, 96, true));
      else {
        /* se lanzan donde ella está mirando: en el celular se ve solo un trozo de cielo */
        prox -= dt; const a0 = Math.max(820, q.x0 + 30), a1 = Math.min(q.W - 30, q.x1 - 30);
        if (prox < 0 && a1 > a0) { prox = azar(.35, .8) * (a1 - a0 < 600 ? 1.5 : 1); propios.push({ x: azar(a0, a1), y: azar(84, 214), a: 0, n: Math.floor(azar(0, 9999)), R: azar(78, 132) }); }
      }
    }
    for (let i = propios.length - 1; i >= 0; i--) { const p = propios[i]; p.a += dt; if (p.a > SUBE + DURA) { propios.splice(i, 1); continue; } if (p.a < SUBE) subir(c, p.x, p.y, p.a / SUBE); else estallido(c, p.x, p.y, p.a - SUBE, p.n, p.R || 112); }
    c.globalAlpha = 1;
  }
  function subir(c, x, y, u) { const e = 1 - (1 - u) * (1 - u), py = 420 + (y - 420) * e; for (let k = 0; k < 9; k++) { c.globalAlpha = (1 - k / 9) * .85; c.fillStyle = '#ffe9b0'; c.fillRect(Math.round((x + Math.sin(u * 9 + k) * 1.5) / 2) * 2, Math.round((py + k * 6) / 2) * 2, 2, 4); } }
  /* Ese día, tocar el cielo lanza uno más. */
  FI.tocar = (x, y) => { if (!fx.has('fuegos') || NU.calma.matches || y > 330 || propios.length > 16) return; toques++; propios.push({ x, y: Math.max(40, y), a: 0, n: Math.floor(azar(0, 9999)) }); NU.pip([[300, 0, .6, 900]], 'sine', .03); };

  function bajoAgua(dt, t, x, r) { for (const [px, col, a] of reflejos) { const k = r.w * (.2 + .6 * (px - 800) / 1200); x.globalAlpha = a; x.fillStyle = col; for (let y = 8; y < r.h; y += 8) x.fillRect((k - 60 + 10 * Math.sin(y + t * 5)) & ~1, y, 120, 4); } x.globalAlpha = 1; }
  function base(dt, t, q) { if (fx.has('nieve') && nieve) { const s = q.ctx.imageSmoothingEnabled; q.ctx.imageSmoothingEnabled = false; q.ctx.globalAlpha = q.vida; q.ctx.drawImage(nieve, 0, 0, q.W, q.H); q.ctx.globalAlpha = 1; q.ctx.imageSmoothingEnabled = s; } }
  function frente(dt, t, q) {
    const c = q.ctx, alto = q.piso - q.cielo;
    if (fx.has('nieve')) {
      c.fillStyle = '#f4f8ff';
      for (let i = 0; i < 420; i++) {
        const v = 26 + azarN(i, 1) * 44, l = azarN(i, 2) > .8 ? 5 : azarN(i, 2) > .35 ? 3 : 2, x = ((azarN(i, 3) * q.W + t * (6 + v * .18) + 16 * Math.sin(t * .7 + i)) % q.W + q.W) % q.W;
        if (!q.ve(x, 8)) continue;
        c.globalAlpha = (.5 + .45 * azarN(i, 5)) * q.vida; c.fillRect(x, q.cielo + (azarN(i, 4) * alto + t * v) % alto, l, l);
      }
    }
    if (fx.has('corazones')) {
      c.imageSmoothingEnabled = false;
      for (let i = 0; i < 46; i++) {
        const v = 14 + azarN(i, 11) * 20, u = (azarN(i, 12) + t * v / 620) % 1, x = azarN(i, 13) * q.W + 18 * Math.sin(t * .8 + i), k = azarN(i, 14) > .7 ? 2 : 1;
        if (!q.ve(x, 20)) continue;
        c.globalAlpha = Math.sin(u * Math.PI) * .9 * q.vida; c.drawImage(q.I.corazon, Math.round(x), Math.round(q.H - 20 - u * 620), 10 * k, 9 * k);
      }
      c.imageSmoothingEnabled = true;
    }
    c.globalAlpha = 1;
  }
  /* Lo mismo, visto en chiquito desde la ventana de la cabaña. */
  const VID = [[24, 64, 29, 24], [56, 64, 56, 24], [115, 64, 29, 24], [24, 91, 29, 57], [56, 91, 56, 57], [115, 91, 29, 57]];
  FI.ventana = (c, t) => {
    if (!fx.size) return;
    c.save(); c.beginPath(); VID.forEach((v) => c.rect(...v)); c.clip();
    if (fx.has('nieve')) { c.fillStyle = '#eef4ff'; for (let i = 0; i < 60; i++) { c.globalAlpha = .5 + .5 * azarN(i, 1); c.fillRect(Math.round(24 + (azarN(i, 2) * 120 + t * 3 + 3 * Math.sin(t + i)) % 120), Math.round(64 + (azarN(i, 3) * 84 + t * (7 + 7 * azarN(i, 4))) % 84), 1, 1); } }
    if (fx.has('fuegos')) {
      c.globalCompositeOperation = 'lighter';
      const n = Math.floor(t / 1.6), a = NU.calma.matches ? .6 : t / 1.6 % 1, col = COL[n % COL.length][0], x = 34 + azarN(n, 2) * 100, y = 74 + azarN(n, 3) * 12;
      c.fillStyle = col; c.globalAlpha = Math.max(0, .22 - a * .3); c.fillRect(24, 64, 120, 84);
      for (let i = 0; i < 22; i++) { const g = i / 22 * 6.2832, R = 13 * (1 - Math.exp(-4 * a)); c.globalAlpha = 1 - a; c.fillRect(Math.round(x + Math.cos(g) * R), Math.round(y + Math.sin(g) * R + a * a * 4), 1, 1); }
    }
    c.restore();
  };

  NU.alCargar.push(async () => {
    luzB = NU.halo(128, '255,240,225', 2); halos = ['255,90,150', '255,190,70', '90,170,255', '90,230,160', '170,110,255', '255,130,70'].map((x) => NU.halo(128, x, 2)); elegir();
    S.capas.base.push(base); S.capas.cielo.push(cielo); S.capas.bajoAgua.push(bajoAgua); S.capas.frente.push(frente);
    const traer = async () => { if (fx.has('nieve') && !nieve) nieve = await NU.imagen('assets/images/main/nevado.png').catch(() => null); };
    await traer();
    on(document, 'visibilitychange', () => { if (!document.hidden) { elegir(); traer().then(S.redibujar); } });
  });
})();
