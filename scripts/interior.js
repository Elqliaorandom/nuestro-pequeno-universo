/* Interior de la cabaña. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, azar } = NU;
  const N = NU.interior = { abierto: false };
  const W = 480, H = 270, R = 'assets/images/interior/';
  let D, I, cargando = null, ctx, T = 0, pan = 0, maxPan = 0, avivar = 0, pose = 0, carino = 0, relojPose = 0, volver = null, gira = null;
  const brasas = [], cor = [], vapor = [], polvo = [], mimos = [0, 0];
  let lamps = NU.leer('nu_lamps', [true, true, true]);
  if (!Array.isArray(lamps) || lamps.length !== 3) lamps = [true, true, true];
  const brillo = lamps.map((v) => (v ? 1 : 0));
  const bucle = NU.bucle(30, (dt) => { T += dt; mover(dt); dibujar(dt); });

  const cargar = () => cargando || (cargando = (async () => {
    const ns = ['room', 'sofa', 'fire', 'fireGlass', 'couple', 'catWhite', 'catBlack', 'screenGame', 'moonbeam', 'lampsOn', 'glowFire', 'glowSmall', 'glowBlue'];
    const [d, c, ...im] = await Promise.all([NU.json('assets/data/interior.json'), NU.imagen('assets/images/ui/corazon.png'), ...ns.map((n) => NU.imagen(R + n + '.png'))]);
    D = d; I = { corazon: c }; ns.forEach((n, i) => { I[n] = im[i]; });
    for (let i = 0; i < 26; i++) polvo.push({ x: azar(30, 230), y: azar(80, 230), f: azar(0, 6), v: azar(.5, 1.3) });
    puntos();
  })().catch((e) => { cargando = null; throw e; }));
  N.precargar = () => cargar().catch(() => {});

  function puntos() {
    const p = $('sala-puntos'); if (!p) return;
    const crear = (clase, [x, y, w, h], etq, fn) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'punto ' + clase; b.setAttribute('aria-label', etq);
      Object.assign(b.style, { left: x / W * 100 + '%', top: y / H * 100 + '%', width: w / W * 100 + '%', height: h / H * 100 + '%' });
      on(b, 'click', () => fn(b)); p.append(b);
      on(b, 'focus', () => { if (document.body.classList.contains('con-tab') && maxPan) N.irA((x + w / 2) / W * ancho() - innerWidth / 2); });
      return b;
    };
    crear('fuego', D.fuego.hot, 'Avivar el fuego', () => { avivar = 1; for (let i = 0; i < 34; i++) brasa(true); sonidoAvivar(); quieto(); });
    crear('pareja', D.pareja.hot, 'Nosotros: un abrazo', () => { carino = 6; pose = 2; for (let i = 0; i < 6; i++) corazon(...D.pareja.corazones); quieto(6100); });
    D.gatos.forEach((g, i) => crear('gato', g.hot, 'Acariciar al gato ' + (i ? 'negro' : 'blanco'), () => { mimos[i] = 1.6; for (let k = 0; k < 6; k++) corazon(g.x + 24, g.y + 2, 1); quieto(); }));
    D.lamparas.forEach((l, i) => {
      const b = crear('lampara', l.hot, '', (bt) => { lamps[i] = !lamps[i]; NU.guardar('nu_lamps', lamps); ver(bt); quieto(); });
      const ver = (bt) => { bt.setAttribute('aria-label', l.nombre[0].toUpperCase() + l.nombre.slice(1)); bt.setAttribute('aria-pressed', lamps[i]); };
      ver(b);
    });
    crear('frasco', [206, 62, 18, 26], 'Frasco de luciérnagas', () => { if (NU.frasco) NU.frasco.agitar(); quieto(); });
    crear('tele', D.tele.hot, 'Jugar Salto al cielo en la tele', () => { if (NU.juego) NU.juego.abrir(); });
  }

  /* tamaño: en horizontal cabe entera; en vertical llena el alto y se arrastra */
  const ancho = () => ($('sala') ? $('sala').offsetWidth : W);
  function medir() {
    const s = $('sala'); if (!s || !N.abierto) return;
    const vw = innerWidth, vh = innerHeight, k = vw >= vh ? Math.min(vw / W, vh / H) : vh / H;
    const w = W * k, h = H * k, antes = maxPan ? pan / maxPan : .5;
    Object.assign(s.style, { width: w + 'px', height: h + 'px', top: (vh - h) / 2 + 'px' });
    maxPan = Math.max(0, w - vw);
    if (maxPan) ponerPan(antes * maxPan); else { pan = 0; s.style.transform = `translateX(${(vw - w) / 2}px)`; }
  }
  function ponerPan(v) { if (!maxPan) return; pan = Math.max(0, Math.min(maxPan, v)); $('sala').style.transform = `translate3d(${-pan}px,0,0)`; }
  const raiz = $('interior');
  if (raiz) NU.arrastre(raiz, { inicio: () => parar(), mover: (d) => ponerPan(pan + d) });
  on(raiz, 'wheel', (e) => { parar(); ponerPan(pan + e.deltaY + e.deltaX); }, { passive: true });
  on(window, 'resize', () => { const g = gira; medir(); if (g) pasear(); });
  N.irA = (v) => { parar(); ponerPan(v); };
  N.mover = (d) => { parar(); ponerPan(pan + d); };

  N.abrir = async () => {
    if (N.abierto || !raiz) return;
    N.abierto = true; volver = document.activeElement;
    try { await cargar(); } catch (e) { N.abierto = false; console.warn(e.message); const m = $('mensaje'); if (m) { m.textContent = 'No pude abrir la puerta: ' + e.message; m.classList.add('ver'); } return; }
    if (!N.abierto) return;
    const cv = $('sala-lienzo'); if (!cv) { N.abierto = false; return; }
    ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    if (NU.cerrarPaneles) NU.cerrarPaneles();
    document.body.classList.add('dentro'); raiz.hidden = false; maxPan = 0; medir(); ponerPan(maxPan * .5); pasear();
    if ($('mundo')) $('mundo').inert = true;
    if (NU.scene) NU.scene.pausar();
    if ($('int-salir')) $('int-salir').focus({ preventScroll: true });
    dibujar(0); if (!NU.calma.matches) bucle.iniciar();
  };
  N.cerrar = () => {
    if (!N.abierto || !raiz) return;
    N.abierto = false; bucle.parar(); sonido(false); caja(false);
    raiz.hidden = true; document.body.classList.remove('dentro');
    if ($('mundo')) $('mundo').inert = false;
    if (NU.scene) NU.scene.reanudar();
    if (volver && volver.isConnected) volver.focus({ preventScroll: true });
  };
  N.pausar = () => { bucle.parar(); if (fx.ac && fx.on) fx.g.gain.setTargetAtTime(.0001, fx.ac.currentTime, .2); };
  N.reanudar = () => { if (N.abierto) { if (NU.calma.matches) dibujar(0); else bucle.iniciar(); volumen(); } };
  on($('int-salir'), 'click', N.cerrar);

  /* con movimiento reducido: redibujar solo al cambiar algo */
  let rq = 0;
  function quieto(ms) {
    if (!NU.calma.matches) return;
    brasas.length = 0; cor.length = 0; lamps.forEach((v, i) => { brillo[i] = v ? 1 : 0; });
    dibujar(0); clearTimeout(rq); rq = setTimeout(() => { pose = 0; carino = 0; avivar = 0; mimos[0] = mimos[1] = 0; if (N.abierto) dibujar(0); }, ms || 900);
  }

  const brasa = (fuerte) => { if (brasas.length < 80) brasas.push({ x: 240 + azar(-26, 26), y: azar(140, 156), vx: azar(-8, 8) * (fuerte ? 2 : 1), vy: azar(-40, -14) * (fuerte ? 1.5 : 1), v: 0, d: azar(.7, 1.9), f: azar(0, 6) }); };
  const corazon = (x, y, k) => { if (cor.length < 60) cor.push({ x: x + azar(-18, 18), y: y + azar(-6, 6), vx: azar(-7, 7), vy: azar(-26, -13), v: 0, d: azar(1.3, 2.4), f: azar(0, 6), k: k || 1 }); };

  /* En vertical la sala no cabe: al entrar, la vista la recorre entera y vuelve a la pareja. Un toque la detiene. */
  function pasear() {
    gira = null;
    if (maxPan < 60 || NU.calma.matches) return;
    const c = maxPan / 2, tv = Math.min(maxPan, (D.tele.x + D.tele.w / 2) / W * ancho() - innerWidth / 2);
    gira = { t: 0, tramos: [[c, c, 1], [c, tv, 2.2], [tv, tv, 1.3], [tv, 0, 3.6], [0, 0, .7], [0, c, 2.2]] };
  }
  const parar = () => { gira = null; };
  function mover(dt) {
    if (gira) {
      gira.t += dt;
      const g = gira.tramos[0], u = Math.min(1, gira.t / g[2]);
      ponerPan(g[0] + (g[1] - g[0]) * (u * u * (3 - 2 * u)));
      if (u >= 1) { gira.tramos.shift(); gira.t = 0; if (!gira.tramos.length) gira = null; }
    }
    avivar = Math.max(0, avivar - dt * .45);
    if (carino > 0) { carino -= dt; if (Math.random() < dt * 5) corazon(...D.pareja.corazones); if (carino <= 0) { pose = 0; relojPose = 0; } } else { relojPose += dt; if (relojPose > 6) { relojPose = 0; pose = pose ? 0 : 1; } }
    mimos.forEach((m, i) => { mimos[i] = Math.max(0, m - dt); if (m > 0 && Math.random() < dt * 3) corazon(D.gatos[i].x + 24, D.gatos[i].y); });
    brillo.forEach((b, i) => { brillo[i] = b + ((lamps[i] ? 1 : 0) - b) * Math.min(1, dt * 9); });
    if (Math.random() < dt * (3 + avivar * 26)) brasa(avivar > .3);
    if (Math.random() < dt * 4) vapor.push({ x: D.taza[0] + azar(-2, 2), y: D.taza[1], v: 0, f: azar(0, 6) });
    for (const [l, g] of [[brasas, 1], [cor, 0], [vapor, 2]]) for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i]; p.v += dt;
      if (p.v > (p.d || 2.2)) { l.splice(i, 1); continue; }
      if (g === 2) { p.y -= 8 * dt; p.x += Math.sin(p.v * 3 + p.f) * 4 * dt; } else { p.x += (p.vx + Math.sin(p.v * (g ? 8 : 4) + p.f) * (g ? 9 : 7)) * dt; p.y += p.vy * dt; }
    }
  }

  const cuadro = (img, o, n, x, y) => ctx.drawImage(img, n * o.w, 0, o.w, o.h, Math.round(x === undefined ? o.x : x), Math.round(y === undefined ? o.y : y), o.w, o.h);
  const luz = (img, x, y, k, a) => { if (a > .004) { ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k / 2), img.width * k, img.height * k); } };

  function dibujar() {
    if (!ctx || !D) return;
    const t = T, pulso = .5 + .14 * Math.sin(t * 5.1) + .10 * Math.sin(t * 8.7 + 1) + .08 * Math.sin(t * 13.3 + 2) + .10 * Math.sin(t * 2.2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(I.room, 0, 0);
    /* cada lámpara apagada oscurece un 9 % */
    const apag = 3 - brillo[0] - brillo[1] - brillo[2];
    if (apag > .01) { ctx.globalAlpha = .09 * apag; ctx.fillStyle = '#07040c'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    D.lamparas.forEach((l, i) => { if (brillo[i] > .02) { const [x, y, w, h] = l.rect; ctx.globalAlpha = brillo[i]; ctx.drawImage(I.lampsOn, x, y, w, h, x, y, w, h); } });
    ctx.globalAlpha = 1;
    if (NU.fiesta) NU.fiesta.ventana(ctx, t);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (NU.frasco) NU.frasco.dibujar(ctx, 210, 70, t);
    cuadro(I.fire, D.fuego, Math.floor(t * 10) % D.fuego.n);
    cuadro(I.screenGame, D.tele, Math.floor(t * 4) % D.tele.n);
    ctx.globalCompositeOperation = 'lighter';
    luz(I.glowFire, 240, 142, .42, .22 + .2 * avivar);
    luz(I.glowFire, 240, 158, 1, .15 + .15 * pulso + .36 * avivar);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(I.fireGlass, 0, 0);
    /* luna: haces que se desplazan y titilan */
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .55 + .18 * Math.sin(t * .6) + .05 * Math.sin(t * 3.1); ctx.drawImage(I.moonbeam, Math.round(5 * Math.sin(t * .21)), 0);
    ctx.globalAlpha = .20 + .12 * Math.sin(t * .43 + 2); ctx.save(); ctx.translate(168 + 6 * Math.sin(t * .17), 0); ctx.scale(-1, 1); ctx.drawImage(I.moonbeam, -62, 0); ctx.restore();
    ctx.fillStyle = '#cfdcff';
    for (const p of polvo) { const b = Math.sin(t * p.v + p.f); if (b > 0) { ctx.globalAlpha = b * .42; ctx.fillRect(Math.round(p.x + 10 * Math.sin(t * .13 * p.v + p.f)), Math.round(p.y + 9 * Math.cos(t * .17 * p.v + p.f * 2)), 1, 1); } }
    D.lamparas.forEach((l, i) => luz(I.glowSmall, l.x, l.y, i ? 1 : 1.7, (i ? .34 : .36) * brillo[i] * (1 + .03 * Math.sin(t * 3 + i * 2))));
    luz(I.glowBlue, D.tele.x + 20, D.tele.y + 15, 1.2, .26 + .05 * Math.sin(t * 9) + .05 * Math.sin(t * 2.3));
    /* velas */
    D.velas.forEach(([x, y], i) => {
      const f = Math.sin(t * (6 + i) + i * 2), k = f > .55 ? 1 : 0;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; x = Math.floor(x); y = Math.floor(y);
      ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x, y - 2 - k, 1, 4 + k); ctx.fillStyle = '#fff1b0'; ctx.fillRect(x, y - 1, 1, 2);
      ctx.globalCompositeOperation = 'lighter'; luz(I.glowSmall, x, y, .24, .42 + .08 * f);
    });
    ctx.globalCompositeOperation = 'source-over';
    /* vapor de la taza */
    ctx.fillStyle = '#e9e4f2';
    for (const p of vapor) { ctx.globalAlpha = .28 * Math.sin(p.v / 2.2 * 3.14); ctx.fillRect(Math.round(p.x), Math.round(p.y), p.v > 1 ? 2 : 1, 2); }
    ctx.globalAlpha = 1;
    /* sillón, pareja y gatos */
    ctx.drawImage(I.sofa, 0, 0);
    cuadro(I.couple, D.pareja, carino > 0 ? 2 : pose);
    D.gatos.forEach((g, i) => cuadro(I[g.id], g, Math.sin(t * (mimos[i] > 0 ? 7 : 1.5) + i * 2) > 0 ? 1 : 0));
    ctx.globalCompositeOperation = 'lighter'; luz(I.glowFire, 240, 150, .7, .035 + .03 * pulso + .10 * avivar);
    if (NU.frasco) NU.frasco.brillo(ctx, 210, 70, t, luz, I.glowSmall);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of brasas) { ctx.globalAlpha = 1 - p.v / p.d; ctx.fillStyle = p.v < .4 ? '#ffe08a' : '#ff8a3c'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of cor) { ctx.globalAlpha = Math.min(1, (p.d - p.v) * 2.2); ctx.drawImage(I.corazon, Math.round(p.x - 5), Math.round(p.y - 4)); }
    ctx.globalAlpha = 1;
  }

  /* ---- crepitar del fuego (contexto propio, apagado por defecto) ---- */
  const fx = { ac: null, on: false, g: null, reloj: 0 };
  const nivel = () => (NU.audio ? NU.audio.prefs.naturaleza : .5);
  function montar() {
    const ac = fx.ac = new (window.AudioContext || window.webkitAudioContext)();
    fx.g = ac.createGain(); fx.g.gain.value = 0; fx.g.connect(ac.destination);
    const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let q = 0;
    for (let i = 0; i < n; i++) { q = (q + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = q * 3; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / ac.sampleRate; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .55; s.connect(f).connect(g).connect(fx.g); s.start();
    const r = fx.ruido = ac.createBuffer(1, ac.sampleRate * .12, ac.sampleRate), e = r.getChannelData(0);
    for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .012));
  }
  function chasquido(a, cuando = 0) {
    const ac = fx.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = fx.ruido; s.playbackRate.value = azar(.6, 1.7); f.type = 'bandpass'; f.frequency.value = azar(900, 3800); f.Q.value = 1.2; g.gain.value = a; s.connect(f).connect(g).connect(fx.g); s.start(ac.currentTime + cuando);
  }
  const crepitar = () => { clearTimeout(fx.reloj); if (!fx.on) return; if (!document.hidden) { chasquido(azar(.15, .9)); if (Math.random() < .3) chasquido(.4, .06); } fx.reloj = setTimeout(crepitar, azar(50, 480)); };
  const volumen = () => { if (fx.ac) fx.g.gain.setTargetAtTime(fx.on ? nivel() : 0, fx.ac.currentTime, .25); };
  function sonido(v) {
    if (v && !fx.ac) montar();
    if (v) fx.ac.resume();
    fx.on = v; volumen(); crepitar();
    if (!v && fx.ac) setTimeout(() => { if (!fx.on) fx.ac.suspend(); }, 1200);
    const b = $('int-fuego'), i = document.querySelector('#int-altavoz .ico');
    if (b) b.setAttribute('aria-checked', v); if (i) i.className = 'ico i-' + (v ? 'sonido' : 'silencio');
  }
  /* Avivar suena solo si el fuego ya tiene el sonido encendido. */
  function sonidoAvivar() { if (fx.on) for (let i = 0; i < 14; i++) chasquido(azar(.5, 1.3), i * .05 + Math.random() * .05); }
  const caja = (v) => { const c = $('int-caja'), b = $('int-altavoz'); if (c) c.hidden = !v; if (b) b.setAttribute('aria-expanded', v); };
  on($('int-altavoz'), 'click', () => caja($('int-caja') && $('int-caja').hidden));
  on($('int-fuego'), 'click', () => sonido(!fx.on));
  N.cajaAbierta = () => !!($('int-caja') && !$('int-caja').hidden); N.cerrarCaja = () => caja(false);
  N.estado = () => ({ abierto: N.abierto, activo: bucle.activo, carino, pose, avivar, lamps: [...lamps], sonido: fx.on, corazones: cor.length, pan, maxPan });
})();
