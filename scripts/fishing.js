/* Pesca en el estanque: lanzar, esperar, picar, recoger. Sin apuro y sin perder nada. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, azar, crear } = NU, S = NU.scene, X = window.SORPRESAS || {};
  const P = NU.pesca = { abierta: false };
  /* peso: qué tan seguido sale · ventana: segundos para reaccionar · toques: para recoger */
  const PECES = [
    { id: 'dorado', nombre: 'Pececito dorado', peso: 24, cm: [6, 14], texto: 'Chiquito, pero con mucha personalidad.' },
    { id: 'carpa', nombre: 'Carpa rosada', peso: 20, cm: [22, 46], texto: 'Se sonroja cuando la miran.' },
    { id: 'trucha', nombre: 'Trucha azul', peso: 20, cm: [24, 52], texto: 'Nadó contra la corriente solo para verte.' },
    { id: 'dormilon', nombre: 'Pez dormilón', peso: 14, cm: [16, 30], texto: 'Ni se dio cuenta de que lo pescaste. Shhh.' },
    { id: 'luna', nombre: 'Pez luna', peso: 9, cm: [30, 60], texto: 'Cree que el reflejo del agua es su mamá.' },
    { id: 'farol', nombre: 'Pez farol', peso: 8, cm: [18, 34], texto: 'Deja la luz prendida por si alguien se pierde.' },
    { id: 'fantasma', nombre: 'Pez fantasma', peso: 6, cm: [20, 40], texto: 'Dice «bu», pero con cariño.' },
    { id: 'estrella', nombre: 'Pez estrellado', peso: 4, cm: [20, 38], texto: 'Se comió una estrella fugaz y ahora concede medio deseo.' },
    { id: 'arcoiris', nombre: 'Pez arcoíris', peso: 3, cm: [26, 48], texto: 'Solo aparece cuando alguien especial está pescando.' },
    { id: 'corazon', nombre: 'Pez corazón', peso: 2, cm: [14, 28], texto: 'El más raro del estanque. Te estaba buscando.' },
    { id: 'botella', nombre: 'Una botella con un mensaje', peso: 11 },
    { id: 'bota', nombre: 'Una bota vieja', peso: 5, texto: 'Alguien anda por ahí con un pie mojado.' },
  ];
  let modo = 'fuera', D = null, cx = 0, cy = 0, rx = 1, ry = 1, b = { x: 0, y: 0 }, pr = null, t = 0, meta = 0, fintas = [], fuerza = 0, sinToque = 0, capa = null, txt = null, barra = null, vuelo = 0, sal = null, golpe = 0, tiempo = 0;
  const gotas = [], sombras = [];
  const cole = () => { const c = NU.leer('nu_pesca', {}); return c && typeof c === 'object' && !Array.isArray(c) ? c : {}; };
  const decir = (s, ya) => { if (txt) { NU.texto(txt, s); txt.classList.toggle('ya', !!ya); } };
  const dentro = (x, y, k = .84) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return d > k ? [cx + (x - cx) * k / d, cy + (y - cy) * k / d] : [x, y]; };
  const salpicar = (n, x = b.x, y = b.y) => { if (NU.calma.matches) return; for (let i = 0; i < n; i++) gotas.push({ x, y, vx: azar(-34, 34), vy: azar(-80, -28), s: y }); };
  const rara = (p) => p.peso < 7;

  function listo(m) { modo = 'listo'; pr = null; if (barra) barra.hidden = true; decir(m || 'Toca el agua para lanzar.'); }
  function lanzar(x, y) {
    [b.x, b.y] = dentro(x, y); modo = 'lanza'; vuelo = 0; decir(''); NU.pip([[700, 0, .28, 260]], 'sine', .05);
  }
  function esperar() {
    modo = 'espera'; t = 0; salpicar(6); S.onda(b.x, b.y); NU.pip([[240, 0, .12, 120]], 'sine', .09); decir('Espera a que se hunda…');
    let k = Math.random() * PECES.reduce((a, p) => a + p.peso, 0); pr = PECES.find((p) => (k -= p.peso) < 0) || PECES[0];
    meta = azar(2.6, 6.4); fintas = []; for (let f = azar(1.1, 1.8); f < meta - .7; f += azar(.9, 1.8)) if (Math.random() < .6) fintas.push(f);
    /* la sombra más cercana se acerca al flotador */
    sombras.sort((m, n) => Math.hypot(m.x - b.x, m.y - b.y) - Math.hypot(n.x - b.x, n.y - b.y)); sombras.forEach((s, i) => { s.cebo = !i; });
  }
  function actuar(x, y) {
    if (modo === 'listo') lanzar(x, y);
    else if (modo === 'espera') { salpicar(4); S.onda(b.x, b.y); soltar(); listo('Muy pronto… se asustó. Prueba otra vez.'); } else if (modo === 'pica') {
      modo = 'recoge'; fuerza = .22; sinToque = 0; if (barra) { barra.hidden = false; barra.firstChild.style.width = '22%'; } decir('¡Toca, toca, toca!', true); NU.pip([[500, 0, .12, 900]], 'square', .04);
    } else if (modo === 'recoge') { fuerza += 1 / (pr.id === 'botella' || pr.id === 'bota' ? 5 : rara(pr) ? 10 : 7); sinToque = 0; golpe = 1; salpicar(3); NU.pip([[420 + fuerza * 500, 0, .06]], 'square', .025); if (fuerza >= 1) sacar(); }
  }
  const soltar = () => sombras.forEach((s) => { if (s.cebo) { s.cebo = false; s.a = azar(0, 6.28); s.huye = 1.2; } });
  function sacar() {
    modo = 'saca'; sal = { v: 0 }; if (barra) barra.hidden = true; decir(''); salpicar(16); S.onda(b.x, b.y); NU.pip([[520, 0], [660, .09], [780, .18], [1040, .27, .3]]); soltar();
    if (NU.calma.matches) mostrar();
  }
  function mostrar() {
    modo = 'tarjeta';
    const c = cole(), nuevo = !c[pr.id], cm = pr.cm ? Math.round(azar(...pr.cm)) : 0, antes = (c[pr.id] || [0, 0])[1], rec = !nuevo && cm > antes;
    c[pr.id] = [((c[pr.id] || [0])[0] || 0) + 1, Math.max(cm, antes || 0)]; NU.guardar('nu_pesca', c);
    const bot = (Array.isArray(X.botellas) && X.botellas.length ? X.botellas : ['Te quiero.']);
    const texto = pr.id === 'botella' ? '«' + bot[(c.botella[0] - 1) % bot.length] + '»' : pr.texto;
    NU.tarjeta.mostrar({ dibujo: pr.id, titulo: pr.nombre, texto, sub: [cm ? cm + ' cm' : '', nuevo ? '¡Primera vez!' : rec ? '¡El más grande hasta ahora!' : ''].filter(Boolean).join(' · '), botones: [{ t: 'Seguir' }, { t: 'Ver colección', f: () => { listo(); coleccion(); } }], cerrar: () => listo() });
  }
  function coleccion() {
    const c = cole(); NU.tarjeta.mostrar({ titulo: 'Lo que ha salido del estanque', lista: PECES.map((p) => ({ dibujo: p.id, nombre: p.nombre.replace(/^Una? /, '').replace('botella con un mensaje', 'botella'), tengo: !!c[p.id] })), sub: `${PECES.filter((p) => c[p.id]).length} de ${PECES.length}`, botones: [{ t: 'Volver al agua' }] });
  }

  function mover(dt) {
    golpe = Math.max(0, golpe - dt * 5);
    if (modo === 'lanza') { vuelo += dt / .65; if (vuelo >= 1) esperar(); } else if (modo === 'espera') {
      t += dt; if (fintas.length && t > fintas[0]) { fintas.shift(); golpe = .6; S.onda(b.x, b.y); NU.pip([[320, 0, .05]], 'sine', .04); }
      if (t > meta) { modo = 'pica'; t = 0; salpicar(8); S.onda(b.x, b.y); decir('¡Ahora!', true); NU.pip([[880, 0, .09], [1180, .09, .14]], 'square', .04); if (navigator.vibrate) navigator.vibrate(60); }
    } else if (modo === 'pica') { t += dt; if (t > (rara(pr) ? 1.15 : 1.6)) { soltar(); listo('Se escapó. Ya volverá.'); } } else if (modo === 'recoge') {
      sinToque += dt; fuerza = Math.max(.04, fuerza - dt * .10); if (barra) barra.firstChild.style.width = Math.min(100, fuerza * 100) + '%';
      if (sinToque > 4) { soltar(); listo('Se soltó. No pasa nada, hay más.'); }
    } else if (modo === 'saca') { sal.v += dt / .9; if (sal.v >= 1) mostrar(); }
  }

  /* ---- sombras de peces: siempre están ahí, también cuando no se pesca ---- */
  function bajoAgua(dt, tt, x, r) {
    if (!D) return;
    for (const s of sombras) {
      if (!NU.calma.matches || P.abierta) {
        let v = s.v;
        if (s.cebo && b) { const dx = b.x - s.x, dy = b.y + 6 - s.y, d = Math.hypot(dx, dy), o = Math.atan2(dy, dx); s.a += Math.atan2(Math.sin(o - s.a), Math.cos(o - s.a)) * Math.min(1, dt * 3); v = d > 16 ? 30 : 4; } else s.a += Math.sin(tt * .7 + s.f) * dt * .9;
        if (s.huye > 0) { s.huye -= dt; v = 80; }
        s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * .45 * dt;
        const d = Math.hypot((s.x - cx) / rx, (s.y - cy) / ry); if (d > .74 && !s.cebo) { const o = Math.atan2(cy - s.y, cx - s.x); s.a += Math.atan2(Math.sin(o - s.a), Math.cos(o - s.a)) * Math.min(1, dt * 2.5); if (d > .86) [s.x, s.y] = dentro(s.x, s.y, .86); }
      }
      const px = s.x - r.x, py = s.y - r.y, c = Math.cos(s.a) >= 0 ? 1 : -1, col = 3 * Math.sin(tt * 7 + s.f), l = s.l;
      x.globalAlpha = P.abierta ? .85 : .62; x.fillStyle = '#061a3e';
      for (const [a, h, o] of [[-.5, 4, 0], [-.2, 8, 0], [.15, 8, 0], [.45, 6, 0]]) x.fillRect((px + a * l * c - l * .18) & ~1, (py - h / 2 + o) & ~1, (l * .38) & ~1, h);
      x.fillRect((px - .85 * l * c - 3) & ~1, (py - 4 + col) & ~1, 6, 4); x.fillRect((px - .85 * l * c - 3) & ~1, (py + 1 + col) & ~1, 6, 3);
    }
    x.globalAlpha = 1;
  }
  let brinco = null, proxBrinco = 7, hoja = null;
  const pez = (c, id, x, y, k, rot) => { const i = NU.DIBUJOS.indexOf(id); c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(hoja, i * 24, 0, 24, 24, -12 * k, -12 * k, 24 * k, 24 * k); c.restore(); };
  function suelo(dt, tt, q) {
    const c = q.ctx;
    if (!q.ve(cx, rx + 60)) { if (P.abierta) mover(dt); return; }
    if (P.abierta) mover(dt);
    /* un pez salta de vez en cuando: la invitación a tocar el agua */
    if (!q.quieto) {
      proxBrinco -= dt;
      if (!brinco && proxBrinco < 0) { proxBrinco = azar(11, 24); const [x, y] = dentro(cx + azar(-.6, .6) * rx, cy + azar(-.3, .5) * ry); brinco = { x, y, v: 0, d: Math.random() < .5 ? 1 : -1, id: PECES[Math.floor(azar(0, 4))].id }; S.onda(x, y); salpicar(7, x, y); }
      if (brinco) { brinco.v += dt / .85; const u = brinco.v, x = brinco.x + brinco.d * 46 * u; if (u >= 1) { S.onda(x, brinco.y); salpicar(8, x, brinco.y); brinco = null; } else { c.save(); c.globalAlpha = q.vida; c.translate(x, brinco.y - Math.sin(u * Math.PI) * 38); c.scale(-brinco.d, 1); c.rotate((u - .5) * -1.7); c.drawImage(hoja, NU.DIBUJOS.indexOf(brinco.id) * 24, 0, 24, 24, -15, -15, 30, 30); c.restore(); } }
    }
    if (P.abierta) {
      /* caña desde la orilla */
      const ten = modo === 'recoge' ? 10 + golpe * 8 : modo === 'pica' ? 6 : 0, bx = cx + rx * .97, by = cy + ry * 1.15, tx = cx + rx * .58 - ten, ty = cy - ry * 1.55 + ten * 1.6;
      const punto = (x, y, l, col) => { c.fillStyle = col; c.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, l, l); };
      for (let i = 0; i <= 46; i++) { const u = i / 46, x = bx + (tx - bx) * u, y = by + (ty - by) * (1 - Math.pow(1 - u, 1.35)); punto(x, y, u < .25 ? 6 : u < .6 ? 4 : 2, u < .25 ? '#5a3324' : i % 9 === 0 ? '#e6bd62' : '#a9683a'); }
      let fx = b.x, fy = b.y, hilo = modo !== 'listo' && modo !== 'tarjeta';
      if (modo === 'lanza') { fx = tx + (b.x - tx) * vuelo; fy = ty + (b.y - ty) * vuelo - Math.sin(vuelo * Math.PI) * 46; }
      if (modo === 'saca') { const u = sal.v; fx = b.x + (cx - b.x) * u; fy = b.y - Math.sin(u * 1.9) * 95; }
      if (!hilo) { fx = tx + 2; fy = ty + 30 + 2 * Math.sin(tt * 2); }
      c.globalAlpha = .8;
      const L = Math.max(10, Math.hypot(fx - tx, fy - ty) / 4), cu = modo === 'recoge' || modo === 'pica' ? 0 : hilo ? 14 : 0;
      for (let i = 0; i <= L; i++) { const u = i / L; punto(tx + (fx - tx) * u, ty + (fy - ty) * u + Math.sin(u * Math.PI) * cu, 1.5, '#eef4ff'); }
      c.globalAlpha = 1;
      if (modo === 'saca') pez(c, pr.id, fx, fy + 8, 2, -.5 + Math.sin(sal.v * 14) * .35);
      else {
        const hun = modo === 'pica' ? 9 : modo === 'recoge' ? 5 + 3 * Math.sin(tiempo * 24) : golpe * 5 + (modo === 'espera' ? 1.2 * Math.sin(tt * 2.4) : 0), jx = modo === 'recoge' ? 5 * Math.sin(tiempo * 13) : 0;
        const al = hilo && modo !== 'lanza' ? Math.max(3, 14 - hun) : 14, X0 = Math.round((fx + jx - 4) / 2) * 2, Y0 = Math.round((fy - al) / 2) * 2;
        c.fillStyle = '#e8405a'; c.fillRect(X0, Y0, 8, Math.min(al, 7)); c.fillStyle = '#ff9aa8'; c.fillRect(X0, Y0, 3, Math.min(al, 4)); if (al > 7) { c.fillStyle = '#ffffff'; c.fillRect(X0, Y0 + 7, 8, al - 7); } c.fillStyle = '#4a2230'; c.fillRect(X0 + 3, Y0 - 4, 2, 4);
        if (modo === 'pica') { c.fillStyle = '#ffe08a'; c.fillRect(X0 + 2, Y0 - 36, 5, 16); c.fillRect(X0 + 2, Y0 - 16, 5, 5); }
      }
    }
    c.fillStyle = '#d9f5ff';
    for (let i = gotas.length - 1; i >= 0; i--) { const p = gotas[i]; p.vy += 210 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.s + 3) { gotas.splice(i, 1); continue; } c.globalAlpha = .9; c.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, 2, 2); }
    c.globalAlpha = 1; tiempo += dt;
  }

  P.abrir = () => {
    if (P.abierta || !D) return;
    if (NU.cerrarPaneles) NU.cerrarPaneles();
    P.abierta = true; document.body.classList.add('pescando');
    txt = crear('p', { id: 'pesca-texto' }); txt.setAttribute('role', 'status'); barra = crear('div', { id: 'pesca-barra', hidden: true }, crear('i'));
    const salir = crear('button', { type: 'button', id: 'pesca-salir', className: 'pesca-btn marco' }, crear('i', { className: 'ico i-salir' }), 'Salir'), col = crear('button', { type: 'button', id: 'pesca-col', className: 'pesca-btn marco', textContent: 'Colección' });
    capa = crear('div', { id: 'pesca', tabIndex: 0 }, txt, barra, salir, col); capa.setAttribute('role', 'application'); capa.setAttribute('aria-label', 'Pesca: Enter o espacio para lanzar y recoger, Escape para salir');
    on(capa, 'pointerdown', (e) => { if (e.target.closest('button') || e.button > 0) return; e.preventDefault(); capa.focus({ preventScroll: true }); actuar(...S.aImagen(e.clientX, e.clientY)); });
    on(capa, 'keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target === capa) { e.preventDefault(); if (!e.repeat) actuar(cx + azar(-.5, .4) * rx, cy + azar(-.4, .4) * ry); } });
    on(salir, 'click', P.cerrar); on(col, 'click', () => { if (modo !== 'listo') { soltar(); listo(); } coleccion(); });
    document.body.append(capa); if ($('mundo')) $('mundo').inert = true;
    capa.focus({ preventScroll: true }); S.enfocar([cx - rx - 10, cy - ry - 10, cx + rx + 10, cy + ry + 8]); S.forzar(true); listo();
  };
  P.cerrar = () => {
    if (!P.abierta) return;
    P.abierta = false; modo = 'fuera'; soltar(); capa.remove(); capa = txt = barra = null; document.body.classList.remove('pescando'); if ($('mundo')) $('mundo').inert = false;
    S.enfocar(null); S.forzar(false); const h = $('hit-estanque'); if (h) h.focus({ preventScroll: true });
  };
  P.estado = () => ({ abierta: P.abierta, modo, pez: pr && pr.id, fuerza, cole: cole(), sombras: sombras.length, centro: [cx, cy] });
  P._probar = { picar: (id) => { pr = PECES.find((p) => p.id === id) || pr; meta = 0; fintas = []; } };

  NU.alCargar.push(async () => {
    const d = S.datos(), p = $('puntos'); if (!d.estanque || !d.remanso || !p) return;
    hoja = await NU.imagen('assets/images/ui/tesoros.png');
    const [x0, y0, x1, y1] = d.estanque; cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; rx = (x1 - x0) / 2 * .93; ry = (y1 - y0) / 2 * .84; D = d;
    for (let i = 0; i < 5; i++) { const [x, y] = dentro(cx + azar(-.7, .7) * rx, cy + azar(-.6, .6) * ry, .7); sombras.push({ x, y, a: azar(0, 6.28), v: azar(9, 20), l: azar(22, 36), f: azar(0, 6) }); }
    const h = crear('button', { type: 'button', id: 'hit-estanque', className: 'hit' }); h.setAttribute('aria-label', 'Estanque'); on(h, 'click', P.abrir); p.prepend(h);
    S.alMedir.push((s, oy) => Object.assign(h.style, { left: (cx - rx * .95) * s + 'px', top: (cy - ry) * s + oy + 'px', width: rx * 1.9 * s + 'px', height: Math.max(44, ry * 2 * s) + 'px' }));
    S.capas.bajoAgua.push(bajoAgua); S.capas.suelo.unshift(suelo); S.remedir();
  });
})();
