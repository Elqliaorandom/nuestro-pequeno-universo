/* El conejo que se esconde, el frasco de luciérnagas y la tarjeta de hallazgos. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, azar } = NU, X = window.SORPRESAS || {}, S = NU.scene;
  const crear = (tag, p = {}, ...h) => { const e = Object.assign(document.createElement(tag), p); e.append(...h); return e; };
  NU.crear = crear;
  NU.DIBUJOS = ['dorado', 'carpa', 'trucha', 'luna', 'farol', 'fantasma', 'estrella', 'arcoiris', 'dormilon', 'corazon', 'botella', 'bota', 'trebol', 'galleta', 'flor', 'piedra', 'hoja', 'bufanda', 'llave', 'concha', 'frutilla', 'grulla', 'campana', 'zanahoria', 'regalo'];
  NU.dibujo = (n, clase = '') => { const i = crear('i', { className: 'tesoro ' + clase }); i.style.setProperty('--n', Math.max(0, NU.DIBUJOS.indexOf(n) < 0 ? 24 : NU.DIBUJOS.indexOf(n))); i.setAttribute('aria-hidden', 'true'); return i; };

  /* ---- sonidos cortos, solo tras un toque ---- */
  let ac = null;
  NU.pip = (notas, tipo = 'triangle', vol = .08) => {
    if (NU.audio && NU.audio.silencio) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      notas.forEach(([f, t, d = .16, f2 = f]) => { const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f2, a + d); g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d + .02); });
    } catch (e) { /* sin audio */ }
  };

  /* ---- tarjeta ---- */
  const T = NU.tarjeta = { abierta: false };
  let caja = null, alCerrar = null, volver = null;
  T.mostrar = ({ dibujo, titulo, texto, sub, lista, botones, cerrar }) => {
    if (T.abierta) T.cerrar(true);
    volver = document.activeElement; alCerrar = cerrar || null;
    const nace = performance.now();                   // quien venía tocando rápido no la cierra sin querer
    const d = crear('div', { className: 'marco' });
    if (dibujo) d.append(NU.dibujo(dibujo, 'grande'));
    d.append(crear('h2', { id: 'tarjeta-t', textContent: titulo }));
    if (texto) d.append(crear('p', { className: 'texto', textContent: texto }));
    if (lista) d.append(crear('ul', {}, ...lista.map((l) => crear('li', { className: l.tengo ? '' : 'falta' }, NU.dibujo(l.dibujo), l.tengo ? l.nombre : '???'))));
    if (sub) d.append(crear('p', { className: 'sub', textContent: sub }));
    const b = crear('div', { className: 'botones' });
    (botones || [{ t: 'Qué lindo' }]).forEach((o, i) => { const x = crear('button', { type: 'button', textContent: o.t, className: i ? '' : 'principal' }); on(x, 'click', () => { if (performance.now() - nace < 450) return; T.cerrar(!!o.f); if (o.f) o.f(); }); b.append(x); });
    d.append(b);
    caja = crear('div', { id: 'tarjeta' }, d); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'tarjeta-t');
    on(caja, 'click', (e) => { if (e.target === caja && performance.now() - nace > 450) T.cerrar(); });
    document.body.append(caja); NU.inerte(true, caja); T.abierta = true; b.firstChild.focus({ preventScroll: true });
  };
  T.cerrar = (sinAviso) => {
    if (!T.abierta) return;
    T.abierta = false; caja.remove(); caja = null; NU.inerte(false);
    if (volver && volver.isConnected) volver.focus({ preventScroll: true });
    const f = alCerrar; alCerrar = null; if (f && !sinAviso) f();
  };

  /* ================= conejo ================= */
  const dia = () => { const h = NU.hoy(); return Math.round(Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) / 864e5); };
  const regalos = (Array.isArray(X.regalos) ? X.regalos : []).filter((r) => r && r.nombre);
  let E = [], im = null, sitio = null, hoy = 0, boton = null, estado = 'oculto', tR = 0, salto = 0;
  const guardado = () => { const g = NU.leer('nu_conejo', null); return g && typeof g === 'object' && Array.isArray(g.tengo) ? g : { dia: 0, tengo: [] }; };
  let memo = null;                                    // en modo ensayo no se guarda nada
  const leer = () => (NU.ensayo ? memo || (memo = { dia: 0, tengo: [...guardado().tengo] }) : guardado());
  const escribir = (g) => { if (NU.ensayo) memo = g; else NU.guardar('nu_conejo', g); };
  function nuevoDia() {
    hoy = dia();
    /* 7 no divide a la cantidad de escondites: nunca repite el de ayer y los recorre todos */
    sitio = E[(hoy * (E.length % 7 ? 7 : 5)) % E.length];
    estado = leer().dia === hoy ? 'fuera' : 'oculto'; colocar();
  }
  function colocar() {
    if (!boton || !sitio) return;
    const { s, oy } = med, fuera = estado !== 'oculto', cx = fuera ? sitio.sale[0] : sitio.x + sitio.w / 2, cy = fuera ? sitio.sale[1] - 16 : sitio.y + sitio.h / 2 - 4, l = Math.max(46, 40 * s);
    Object.assign(boton.style, { left: cx * s - l / 2 + 'px', top: cy * s + oy - l / 2 + 'px', width: l + 'px', height: l + 'px' });
    S.redibujar();
  }
  const med = { s: 1, oy: 0 };
  const indice = () => Math.floor(hoy) % regalos.length;
  const coleccion = () => { const g = leer(); T.mostrar({ titulo: 'Regalitos del conejo', lista: regalos.map((r, i) => ({ dibujo: r.dibujo, nombre: r.nombre.replace(/^Una? /, ''), tengo: g.tengo.includes(i) })), botones: [{ t: 'Volver' }] }); };
  function regalar() {
    if (!regalos.length) return;
    const i = indice(), r = regalos[i], g = leer();
    if (!g.tengo.includes(i)) g.tengo.push(i);
    g.dia = hoy; escribir(g); NU.pip([[660, 0], [880, .1], [1100, .2, .3]]);
    T.mostrar({ dibujo: r.dibujo, titulo: r.nombre, texto: r.texto, sub: 'Mañana se esconderá en otro lugar.', botones: [{ t: 'Qué lindo' }, { t: 'Ver regalitos', f: coleccion }] });
  }
  function tocar() {
    if (estado === 'saltando') return;
    if (estado === 'fuera') { amor(8); NU.pip([[900, 0, .08, 1300]]); salto = .5; if (leer().tengo.length) setTimeout(() => { if (!T.abierta && estado === 'fuera' && !document.body.classList.contains('dentro')) coleccion(); }, NU.calma.matches ? 0 : 900); return; }
    NU.pip([[520, 0, .1, 900], [620, .16, .1, 1000]]);
    if (NU.calma.matches) { estado = 'fuera'; colocar(); regalar(); return; }
    estado = 'saltando'; tR = 0;
  }
  const amores = [];
  const amor = (n) => { if (!NU.calma.matches) for (let i = 0; i < n; i++) amores.push({ x: sitio.sale[0] + azar(-18, 18), y: sitio.sale[1] - 26, vx: azar(-14, 14), vy: azar(-52, -24), v: 0, d: azar(1, 1.8) }); };
  function dibujarConejo(dt, t, q) {
    if (!sitio) return;
    const c = q.ctx;
    const entero = (x, y, f, der) => { c.save(); c.translate(x, y); if (der) c.scale(-1, 1); c.drawImage(im.conejo, f * 34, 0, 34, 32, -17, -32, 34, 32); c.restore(); };
    if (q.ve(sitio.x, 200)) {
      c.globalAlpha = q.vida;
      if (estado === 'oculto') {
        /* de vez en cuando mueve las orejas: es la única pista */
        const k = E.indexOf(sitio), m = t % 5.2, f = !q.quieto && ((m > 4.2 && m < 4.4) || (m > 4.6 && m < 4.8)) ? 1 : 0;
        c.drawImage(im.esc, k * sitio.w, f * sitio.h, sitio.w, sitio.h, sitio.x, sitio.y, sitio.w, sitio.h);
      } else if (estado === 'saltando') {
        tR += dt; const u = Math.min(1, tR / 1.1), b = (u * 3) % 1, x0 = sitio.x + sitio.w / 2, y0 = sitio.y + 28;
        entero(x0 + (sitio.sale[0] - x0) * u, y0 + (sitio.sale[1] - y0) * u - Math.sin(b * Math.PI) * 18, b > .2 && b < .8 ? 1 : 0, sitio.sale[0] > x0);
        if (u >= 1) { estado = 'fuera'; amor(10); colocar(); setTimeout(regalar, 450); }
      } else {
        salto = Math.max(0, salto - dt);
        const m = t % 4.1; entero(sitio.sale[0], sitio.sale[1] - Math.sin(salto * 2 * Math.PI) ** 2 * 9, !q.quieto && m > 3.6 && m < 3.85 ? 1 : 0, sitio.sale[0] > sitio.x);
      }
    }
    for (let i = amores.length - 1; i >= 0; i--) { const p = amores[i]; p.v += dt; if (p.v > p.d) { amores.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = Math.min(1, (p.d - p.v) * 2); c.drawImage(q.I.corazon, p.x - 5, p.y - 4); }
    c.globalAlpha = 1;
  }
  NU.alCargar.push(async () => {
    const D = S.datos(), p = $('puntos');
    if (!p || !D.escondites || !D.escondites.length) return;
    const [esc, conejo] = await Promise.all(['escondites', 'conejo'].map((n) => NU.imagen(`assets/images/main/${n}.png`)));
    im = { esc, conejo }; E = D.escondites;
    boton = crear('button', { type: 'button', id: 'hit-conejo', className: 'hit' }); boton.setAttribute('aria-label', 'Conejo');
    on(boton, 'click', tocar); p.append(boton);
    S.alMedir.push((s, oy) => { med.s = s; med.oy = oy; colocar(); });
    S.capas.suelo.push(dibujarConejo); nuevoDia(); S.remedir();
    on(document, 'visibilitychange', () => { if (!document.hidden && dia() !== hoy && estado !== 'saltando') nuevoDia(); });
  });
  NU.conejo = { estado: () => ({ estado, sitio: E.indexOf(sitio), tengo: leer().tengo.length, centro: sitio && (estado === 'oculto' ? [sitio.x, sitio.y] : sitio.sale) }) };

  /* ================= frasco de luciérnagas ================= */
  const lleno = Math.max(3, Math.min(60, +X.luciernagasDelFrasco || 20));
  let n = Math.max(0, Math.min(lleno, +NU.leer('nu_frasco', 0) || 0)), agita = 0, sueltas = 0, chip = null, lc = null, reloj = 0, animChip = 0;
  const F = NU.frasco = { estado: () => ({ n, lleno, sueltas, agita }) };
  const verde = NU.halo(64, '206,255,130', 2);
  /* dibuja el frasco en un lienzo de píxeles (13x17) */
  F.dibujar = (c, x, y, t) => {
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#8a5a3a'; c.fillRect(x + 3, y, 7, 2); c.fillStyle = '#b98358'; c.fillRect(x + 3, y, 7, 1);
    c.fillStyle = n ? `rgba(120,150,90,${.35 + .3 * n / lleno})` : 'rgba(70,90,110,.42)'; c.fillRect(x + 2, y + 2, 9, 1); c.fillRect(x + 1, y + 3, 11, 13);
    const k = Math.min(n, 14), v = NU.calma.matches ? 0 : 1 + agita * 5;
    for (let i = 0; i < k; i++) {
      const a = t * (.5 + i % 4 * .17) * v + i * 2.4, b = .45 + .55 * Math.sin(t * (1.3 + i % 3 * .4) + i * 1.9);
      c.globalAlpha = Math.max(.25, b); c.fillStyle = i % 3 ? '#e8ff9a' : '#fffbd0'; c.fillRect(Math.round(x + 6 + Math.cos(a) * 4), Math.round(y + 9.5 + Math.sin(a * 1.3 + i) * 5), 1, 1);
    }
    c.globalAlpha = 1; c.fillStyle = 'rgba(225,240,255,.6)'; c.fillRect(x + 1, y + 4, 1, 10); c.fillRect(x + 3, y + 4, 1, 4); c.fillStyle = 'rgba(190,210,230,.45)'; c.fillRect(x + 2, y + 15, 9, 1); c.fillRect(x + 11, y + 4, 1, 11);
  };
  F.brillo = (c, x, y, t) => {
    c.globalCompositeOperation = 'lighter'; agita = Math.max(0, agita - .012); sueltas = Math.max(0, sueltas - 1 / 30);
    if (n) { const r = 14 + 26 * n / lleno, a = (.22 + .42 * n / lleno) * (1 + .12 * Math.sin(t * 1.4)) + agita * .35; c.globalAlpha = Math.min(1, a); c.drawImage(verde, Math.round(x + 6 - r), Math.round(y + 9 - r), Math.round(r * 2), Math.round(r * 2)); }
    if (sueltas > 0) {                                // con el frasco lleno, salen a pasear por la sala
      const f = Math.min(1, sueltas / 2, (14 - sueltas) / 1.5 + (NU.calma.matches ? 1 : 0));
      for (let i = 0; i < 44; i++) {
        const u = NU.calma.matches ? 1 : Math.min(1, (14 - sueltas) / (2 + i % 5 * .5)), px = x + 6 + (30 + i * 97 % 420 + 22 * Math.sin(t * .5 + i) - x) * u, py = y + 6 + (28 + i * 61 % 190 + 16 * Math.cos(t * .6 + i * 2) - y) * u, b = Math.max(.1, Math.sin(t * (1.1 + i % 4 * .3) + i * 2.2));
        c.globalAlpha = f * b * .6; c.drawImage(verde, Math.round(px - 7), Math.round(py - 7), 15, 15); c.globalAlpha = f * b; c.fillStyle = '#fdffc9'; c.fillRect(Math.round(px), Math.round(py), 1, 1);
      }
    }
    c.globalAlpha = 1;
  };
  F.agitar = () => { if (!n) return; agita = 1; NU.pip([[1200, 0, .2], [1500, .08, .2], [1800, .16, .3]], 'sine', .04); if (n >= lleno && sueltas < 1) sueltas = 14; };

  function verChip() {
    if (!chip) { const c = NU.lienzo(13, 17); lc = c.getContext('2d'); chip = crear('div', { id: 'frasco' }, c, crear('span')); chip.setAttribute('role', 'status'); document.body.append(chip); }
    chip.lastChild.textContent = `${n} de ${lleno}`; void chip.offsetWidth; chip.classList.add('ver');
    clearTimeout(reloj); clearInterval(animChip);
    const pinta = () => { lc.clearRect(0, 0, 13, 17); F.dibujar(lc, 0, 0, performance.now() / 1000); };
    pinta(); if (!NU.calma.matches) animChip = setInterval(pinta, 60);
    reloj = setTimeout(() => { chip.classList.remove('ver'); clearInterval(animChip); }, 4500);
  }
  function guardarLuz(x, y) {
    const antes = n; n = Math.min(lleno, n + 1); NU.guardar('nu_frasco', n);
    NU.pip([[1100 + n * 30, 0, .18, 1500 + n * 30]], 'sine', .06); verChip();
    if (!NU.calma.matches) { const l = crear('i', { className: 'luz-vuela' }); l.style.left = x + 'px'; l.style.top = y + 'px'; document.body.append(l); const r = chip.firstChild.getBoundingClientRect(); l.animate([{ transform: 'none' }, { transform: `translate(${(r.left + 26 - x) * .4}px,${(r.top + 40 - y) * .7 - 40}px)` }, { transform: `translate(${r.left + 26 - x}px,${r.top + 40 - y}px) scale(.5)` }], { duration: 750, easing: 'ease-in-out' }).onfinish = () => l.remove(); }
    if (antes < lleno && n >= lleno) setTimeout(() => { if (!T.abierta) T.mostrar({ titulo: 'El frasco está lleno de luz', texto: 'Quedó brillando en la repisa de la cabaña.\nVe a verlo, y tócalo.', botones: [{ t: 'Ya voy' }] }); }, 1100);
  }
  /* Un toque en el paisaje atrapa la luciérnaga más cercana. Sobre la cabaña o el buzón hay que apuntar mejor. */
  on($('mundo'), 'click', (e) => {
    if (!S.estado().introLista || $('mundo').nuMovido || document.body.classList.contains('pescando') || !e.clientX) return;
    const [x, y] = S.aImagen(e.clientX, e.clientY), k = 1 / S.estado().s, enHit = e.target.closest && e.target.closest('.hit');
    if (enHit && enHit.id === 'hit-conejo') return;
    const p = S.atrapar(x, y, (enHit ? 18 : 32) * k);
    if (p) { e.stopPropagation(); const [px, py] = S.aPantalla(p.x, p.y); guardarLuz(px, py); } else if (!enHit && NU.fiesta) NU.fiesta.tocar(x, y);
  }, true);
})();
