/* «Salto al cielo»: 160x240, salta de plataforma en plataforma. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, texto, azar } = NU;
  const J = NU.juego = { abierto: false };
  const W = 160, H = 240, G = 620, SALTO = 292, RESORTE = 470, ESTRELLA = 400, VEL = 128, PW = 30;
  const PJ = 21, PJH = PJ * 184 / 192;                     // tamaño del personaje en el mundo
  let ctx, pant, lienzo, I, cargando = null, modo = 'inicio', p, plats, cosas, chispas, cam, alto, cora, gen, T = 0, sacude = 0, mejor = +NU.leer('nu_best', 0) || 0, volver = null;
  const teclas = { izq: false, der: false }, dedos = new Map();
  const bucle = NU.bucle(60, (dt) => { T += dt; if (modo === 'juega') for (let q = Math.min(dt, .05); q > 0; q -= 1 / 120) paso(Math.min(q, 1 / 120)); else if (!NU.calma.matches) animar(dt); dibujar(); });

  const cargar = () => cargando || (cargando = Promise.all(['juego', 'juego-cielo', 'juego-montes', 'juego-pinos', 'nube', 'personaje'].map((n) => NU.imagen(`assets/images/ui/${n}.png`))).then(([s, cielo, montes, pinos, nube, pj]) => { I = { s, cielo, montes, pinos, nube, pj, halo: NU.halo(96, '214,200,255', 1.5) }; }).catch((e) => { cargando = null; throw e; }));

  /* y crece hacia arriba en el mundo */
  function nueva() {
    p = { x: W / 2, y: 22, vy: SALTO, dir: 1, golpe: 0 };
    plats = [{ x: 0, y: 8, t: 'suelo', w: W }]; cosas = []; chispas = []; cam = 0; alto = 0; cora = 0; gen = 8; sacude = 0;
    poblar();
  }
  const dif = (y) => Math.min(1, y / 5200);
  function poblar() {
    while (gen < cam + H + 80) {
      const d = dif(gen), salto = 25 + 27 * d + azar(0, 5), y0 = gen;
      gen += salto;
      /* Siempre hay una plataforma firme al alcance; los tablones son un extra. */
      const hielo = gen > 260 && Math.random() < .08 + .42 * d;
      const a = { x: azar(2, W - PW - 2), y: gen, t: hielo ? 'hielo' : 'hierba', w: PW, v: hielo ? (Math.random() < .5 ? -1 : 1) * azar(20, 30 + 34 * d) : 0 };
      plats.push(a);
      const q = Math.random();
      if (!hielo && gen > 120 && q < .085) cosas.push({ t: 'resorte', pl: a, dx: azar(2, PW - 14), x: 0, y: 0, usado: 0 });
      else if (q < .24) cosas.push({ t: 'corazon', x: a.x + PW / 2, y: gen + azar(20, 28), pl: hielo ? a : null, dx: PW / 2 });
      else if (gen > 400 && q < .268) cosas.push({ t: 'estrella', x: azar(15, W - 15), y: gen + 26 });
      if (gen > 90 && Math.random() < .22 + .28 * d) {
        let x = azar(2, W - PW - 2); const y = y0 + salto * azar(.4, .62);
        if (Math.abs(x - a.x) < PW + 4) x = a.x > W / 2 ? azar(2, a.x - PW - 4 > 2 ? a.x - PW - 4 : 3) : azar(Math.min(a.x + PW + 4, W - PW - 3), W - PW - 2);
        plats.push({ x, y, t: 'madera', w: PW, v: 0, e: 0, r: 0, vy: 0 });
      }
    }
    plats = plats.filter((a) => a.y > cam - 40); cosas = cosas.filter((c) => c.y > cam - 40 || (c.pl && c.pl.y > cam - 40));
  }
  function animar(dt) { chispas = chispas.filter((c) => (c.v += dt) < c.d); for (const c of chispas) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy -= 160 * dt; } sacude = Math.max(0, sacude - dt * 2.4); }
  const chispear = (x, y, n, col) => { if (NU.calma.matches) n = Math.min(n, 3); for (let i = 0; i < n; i++) chispas.push({ x, y, vx: azar(-60, 60), vy: azar(-10, 80), v: 0, d: azar(.3, .8), c: col[i % col.length] }); };

  function paso(dt) {
    let iz = teclas.izq, de = teclas.der;
    dedos.forEach((l) => { if (l < 0) iz = true; else de = true; });
    const m = (de ? 1 : 0) - (iz ? 1 : 0);
    if (m) p.dir = m;
    p.x += m * VEL * dt; if (p.x < -11) p.x = W + 10; if (p.x > W + 11) p.x = -10;
    const ya = p.y; p.vy -= G * dt; p.y += p.vy * dt; p.golpe = Math.max(0, p.golpe - dt);
    for (const a of plats) {
      if (a.t === 'hielo') { a.x += a.v * dt; if (a.x < 1 || a.x > W - PW - 1) { a.v = -a.v; a.x = Math.max(1, Math.min(W - PW - 1, a.x)); } }
      if (a.t === 'madera' && a.e) { a.r += dt; if (a.e === 1 && a.r > .14) { a.e = 2; chispear(a.x + 15, a.y, 7, ['#a9683a', '#5f341f', '#c98a52']); } if (a.e === 2) { a.vy -= 420 * dt; a.y += a.vy * dt; } }
      if (p.vy < 0 && !a.e && ya >= a.y && p.y <= a.y && p.x > a.x - 6 && p.x < a.x + a.w + 6) {
        p.y = a.y; p.golpe = .13;
        const r = cosas.find((c) => c.t === 'resorte' && c.pl === a && Math.abs(a.x + c.dx + 6 - p.x) < 11);
        if (r) { p.vy = RESORTE; r.usado = .4; son('resorte'); chispear(p.x, p.y, 8, ['#fff', '#ffb0a0']); } else { p.vy = SALTO; son('salto'); if (a.t === 'madera') { a.e = 1; a.r = 0; son('crujido'); } else chispear(p.x, p.y, 3, a.t === 'hielo' ? ['#d6f5ff'] : ['#9be07a']); }
        break;
      }
    }
    for (let i = cosas.length - 1; i >= 0; i--) {
      const c = cosas[i];
      if (c.t === 'resorte') { c.x = c.pl.x + c.dx; c.y = c.pl.y; c.usado = Math.max(0, c.usado - dt); continue; }
      if (c.pl) c.x = c.pl.x + c.dx;
      if (Math.abs(c.x - p.x) < 15 && Math.abs(c.y - (p.y + 10)) < 15) {
        if (c.t === 'corazon') { cora++; p.vy = Math.max(p.vy, 215); son('corazon'); chispear(c.x, c.y, 9, ['#ff6f9f', '#ffd9e6']); } else { p.vy = ESTRELLA; sacude = 1; son('estrella'); chispear(c.x, c.y, 22, ['#ffd24f', '#fff4b8', '#fff']); }
        cosas.splice(i, 1);
      }
    }
    animar(dt);
    alto = Math.max(alto, p.y - 8);
    cam = Math.max(cam, p.y - H * .52);
    poblar();
    if (p.y < cam - 24) fin();
  }
  const metros = () => Math.floor(alto / 10);

  function ajustar() {
    const d = Math.min(window.devicePixelRatio || 1, 3), w = Math.max(W, Math.round(lienzo.clientWidth * d)), h = Math.round(w * 1.5);
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
  }
  function dibujar() {
    if (!ctx || !I) return;
    const s = I.s, q = NU.calma.matches ? 0 : sacude * 3;
    ctx.setTransform(1, 0, 0, 1, Math.round(azar(-q, q)), Math.round(azar(-q, q)));
    ctx.globalAlpha = 1;
    const sy = Math.max(0, 240 - cam * .045);
    ctx.drawImage(I.cielo, 0, sy, W, H, 0, 0, W, H);
    const noche = Math.min(1, .25 + cam / 2400);
    for (let i = 0; i < 46; i++) { const y = (i * 53 % 250 + cam * .05) % 250; ctx.globalAlpha = noche * (.35 + .65 * Math.abs(Math.sin(T * (NU.calma.matches ? 0 : 1) + i))) * (y < 170 || cam > 1500 ? 1 : .3); ctx.fillStyle = i % 5 ? '#e8e6ff' : '#ffe9b0'; ctx.fillRect(i * 37 % W, Math.floor(y), i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff3dc'; const ly = 46 + cam * .012; ctx.beginPath(); ctx.arc(124, Math.floor(ly), 11, 0, 7); ctx.fill(); ctx.fillStyle = '#ecd9cc'; ctx.fillRect(119, Math.floor(ly) - 4, 4, 3); ctx.fillRect(126, Math.floor(ly) + 2, 5, 4);
    ctx.drawImage(I.montes, 0, Math.floor(138 + cam * .10)); if (cam > 100) { ctx.fillStyle = '#453c7d'; ctx.fillRect(0, Math.floor(228 + cam * .1), W, 20); }
    for (let i = 0; i < 6; i++) { const y = ((i * 71 + cam * (.16 + i % 3 * .05)) % 330) - 40, x = ((i * 83 + T * (3 + i)) % 230) - 60; ctx.globalAlpha = .3 + i % 3 * .16; ctx.drawImage(I.nube, Math.floor(x), Math.floor(y)); }
    ctx.globalAlpha = 1; const py = Math.floor(172 + cam * .25); ctx.fillStyle = '#141c40'; ctx.fillRect(0, py + 44, W, 80); ctx.drawImage(I.pinos, 0, py);
    const Y = (y) => Math.round(H - (y - cam));
    for (const a of plats) {
      const x = Math.round(a.x), y = Y(a.y);
      if (y > H + 20 || y < -20) continue;
      if (a.t === 'suelo') { for (let k = 0; k < W; k += 30) ctx.drawImage(s, 0, 18, 30, 9, k, y, 30, 9); ctx.fillStyle = '#4f2d27'; ctx.fillRect(0, y + 8, W, 20); } else if (a.t === 'madera') ctx.drawImage(s, a.e * 30, 27, 30, 14, x, y - 1, 30, 14); else ctx.drawImage(s, a.t === 'hielo' ? 30 : 0, 18, 30, 9, x, y, 30, 9);
    }
    for (const c of cosas) {
      const b = Math.round(Math.sin(T * 3 + c.x) * (NU.calma.matches ? 0 : 1.5));
      if (c.t === 'resorte') { const x = c.pl.x + c.dx; ctx.drawImage(s, c.usado ? 12 : 0, 41, 12, 11, Math.round(x), Y(c.pl.y) - 11, 12, 11); } else if (c.t === 'corazon') ctx.drawImage(s, 24, 43, 10, 9, Math.round((c.pl ? c.pl.x + c.dx : c.x) - 5), Y(c.y) - 4 + b, 10, 9); else ctx.drawImage(s, 35, 40, 16, 16, Math.round(c.x - 8), Y(c.y) - 8 + b, 16, 16);
    }
    for (const c of chispas) { ctx.globalAlpha = 1 - c.v / c.d; ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Y(c.y), 2, 2); }
    ctx.globalAlpha = 1;
    /* el mundo se amplía a la pantalla y encima va el personaje con todo su detalle */
    ajustar();
    const k = lienzo.width / W;
    pant.setTransform(1, 0, 0, 1, 0, 0); pant.imageSmoothingEnabled = false; pant.drawImage(ctx.canvas, 0, 0, lienzo.width, lienzo.height);
    pant.imageSmoothingEnabled = true; pant.imageSmoothingQuality = 'high';
    const est = p.golpe > 0 ? p.golpe / .13 : 0, sube = est ? 0 : Math.max(0, Math.min(1, p.vy / 300));
    const ex = 1 + .18 * est - .07 * sube, ey = 1 - .20 * est + .08 * sube;
    pant.setTransform(k, 0, 0, k, p.x * k, (H - (p.y - cam)) * k);
    pant.globalAlpha = .62; pant.drawImage(I.halo, -19, -PJH / 2 - 19, 38, 38); pant.globalAlpha = 1;      // para que no se pierda en la noche
    pant.scale(ex * p.dir, ey); pant.drawImage(I.pj, -PJ / 2, -PJH, PJ, PJH);
    if (modo === 'juega') { texto($('jg-metros'), metros() + ' m'); texto($('jg-cora'), cora); }
  }

  /* ---- sonidos ---- */
  let ac = null;
  function nota(tipo, f0, f1, dur, vol, cuando = 0) {
    const t = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  function son(q) {
    if (!ac || (NU.audio && NU.audio.silencio)) return;
    if (q === 'salto') nota('square', 260, 520, .1, .035);
    if (q === 'resorte') nota('square', 240, 1100, .26, .05);
    if (q === 'corazon') { nota('triangle', 780, 790, .1, .10); nota('triangle', 1170, 1180, .16, .10, .07); }
    if (q === 'estrella') [520, 660, 780, 1040, 1320].forEach((f, i) => nota('triangle', f, f * 1.01, .18, .10, i * .06));
    if (q === 'crujido') { nota('sawtooth', 190, 60, .13, .06); nota('square', 120, 45, .18, .05, .09); }
    if (q === 'fin') [520, 440, 350, 260].forEach((f, i) => nota('triangle', f, f * .97, .22, .09, i * .13));
  }

  /* ---- estados ---- */
  function tarjeta(t, txt, boton) {
    const c = $('juego-tarjeta'); if (c) c.hidden = false;
    texto($('jg-titulo'), t); texto($('jg-texto'), txt); texto($('jg-mejor'), 'Mejor: ' + mejor + ' m'); texto($('jg-jugar'), boton);
    if ($('juego-hud')) $('juego-hud').style.visibility = 'hidden';
    if ($('jg-jugar')) $('jg-jugar').focus({ preventScroll: true });
  }
  const tactil = () => matchMedia('(pointer: coarse)').matches;
  J.abrir = async () => {
    const r = $('juego'), c = $('juego-lienzo');
    if (!r || !c || J.abierto) return;
    J.abierto = true; volver = document.activeElement;
    try { await cargar(); } catch (e) { J.abierto = false; console.warn(e.message); return; }
    lienzo = c; pant = c.getContext('2d', { alpha: false }); ctx = NU.lienzo(W, H).getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled = false;
    if (NU.interior) { NU.interior.pausar(); } if ($('interior')) $('interior').inert = true;
    r.hidden = false; modo = 'inicio'; nueva();
    tarjeta('Salto al cielo', tactil() ? 'Toca a la izquierda o a la derecha para moverte.' : 'Muévete con ← → o con A y D.', 'Jugar');
    bucle.iniciar();
  };
  function jugar() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* sin audio */ } } else if (ac.state === 'suspended') ac.resume();
    nueva(); teclas.izq = teclas.der = false; dedos.clear(); modo = 'juega';
    if ($('juego-tarjeta')) $('juego-tarjeta').hidden = true; if ($('juego-hud')) $('juego-hud').style.visibility = '';
  }
  function fin() {
    modo = 'fin'; son('fin');
    const m = metros(), rec = m > mejor;
    if (rec) { mejor = m; NU.guardar('nu_best', mejor); }
    tarjeta('¡Qué altura!', `${m} m y ${cora} ${cora === 1 ? 'corazón' : 'corazones'}` + (rec ? '. ¡Nuevo récord!' : ''), 'Otra vez');
  }
  J.cerrar = () => {
    if (!J.abierto) return;
    J.abierto = false; bucle.parar(); if (ac) ac.suspend();
    if (modo === 'juega' && metros() > mejor) { mejor = metros(); NU.guardar('nu_best', mejor); }
    modo = 'inicio'; $('juego').hidden = true; if ($('interior')) $('interior').inert = false;
    if (NU.interior) NU.interior.reanudar();
    if (volver && volver.isConnected) volver.focus({ preventScroll: true });
  };
  on($('jg-jugar'), 'click', jugar); on($('jg-salir'), 'click', J.cerrar); on($('jg-cerrar'), 'click', J.cerrar);
  const tecla = (v) => (e) => {
    if (!J.abierto) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') teclas.izq = v; else if (k === 'arrowright' || k === 'd') teclas.der = v; else return;
    e.preventDefault();
  };
  on(window, 'keydown', tecla(true)); on(window, 'keyup', tecla(false)); on(window, 'blur', () => { teclas.izq = teclas.der = false; dedos.clear(); });
  const lado = (e) => (e.clientX < innerWidth / 2 ? -1 : 1);
  on($('juego'), 'pointerdown', (e) => { if (modo === 'juega' && !e.target.closest('button')) { e.preventDefault(); dedos.set(e.pointerId, lado(e)); } });
  on(window, 'pointermove', (e) => { if (dedos.has(e.pointerId)) dedos.set(e.pointerId, lado(e)); });
  for (const ev of ['pointerup', 'pointercancel']) on(window, ev, (e) => dedos.delete(e.pointerId));
  J.estado = () => ({ modo, metros: p ? metros() : 0, cora, mejor, x: p && p.x, y: p && p.y, vy: p && p.vy, cam, plats: plats && plats.map((a) => ({ ...a })) });
  J._probar = { poner: (o) => Object.assign(p, o), plataforma: (a) => plats.push(a), cosa: (c) => cosas.push(c) };
})();
