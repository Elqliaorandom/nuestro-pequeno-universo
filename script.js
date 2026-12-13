/* Arranque, paneles, barra, ajustes y teclado. */
(function () {
  'use strict';
  const NU = window.NU, C = window.CONFIG;
  if (!C) { if (!NU.fallo) NU.aviso(NU.sinConfig); return; }
  const { $, on, texto } = NU;
  document.title = C.tituloPagina || document.title;

  /* Deja fuera de alcance lo que queda detrás de un diálogo. */
  NU.inerte = (v, salvo) => { for (const e of document.body.children) if (e !== salvo && e.tagName !== 'SCRIPT') { if (v) { e.dataset.in = e.inert ? 1 : ''; e.inert = true; } else if ('in' in e.dataset) { e.inert = !!e.dataset.in; delete e.dataset.in; } } };

  /* ---- paneles ---- */
  const nombres = ['musica', 'bosque', 'cartas'];
  let panel = null;
  const ponerPanel = (n) => {
    const antes = panel; panel = n;
    nombres.forEach((k) => { const p = $('panel-' + k), b = $('btn-' + k); if (p) p.hidden = k !== n; if (b) { b.setAttribute('aria-expanded', k === n); b.classList.remove('hint'); } });
    if (n) { menu(false); if (n === 'musica' && NU.audio) NU.audio.abrirPanel(); const c = $('panel-' + n) && $('panel-' + n).querySelector('.cerrar'); if (c) c.focus({ preventScroll: true }); }
    return antes;
  };
  NU.abrirPanel = (n) => ponerPanel(n);
  NU.cerrarPaneles = () => { ponerPanel(null); menu(false); };
  const cerrarPanel = () => { const a = ponerPanel(null), b = a && $('btn-' + a); if (b) b.focus({ preventScroll: true }); };
  nombres.forEach((k) => {
    on($('btn-' + k), 'click', () => (panel === k ? cerrarPanel() : ponerPanel(k)));
    const p = $('panel-' + k); if (p) on(p.querySelector('.cerrar'), 'click', cerrarPanel);
  });
  on($('mundo'), 'pointerdown', () => NU.cerrarPaneles());

  /* ---- barra plegable ---- */
  let visible = NU.leer('nu_hud', true) !== false;
  function barra(v) {
    visible = v; NU.guardar('nu_hud', v);
    const h = $('hud'), b = $('hud-barra'), p = $('hud-plegar');
    if (h) h.classList.toggle('plegado', !v); if (b) b.hidden = !v;
    if (p) { p.setAttribute('aria-expanded', v); p.setAttribute('aria-label', v ? 'Ocultar la barra' : 'Mostrar la barra'); }
    const a = $('aj-ocultar'); if (a) texto(a.querySelector('span'), v ? 'Ocultar controles' : 'Mostrar controles');
    if (!v) ponerPanel(null);
  }
  on($('hud-plegar'), 'click', () => barra(!visible));

  /* ---- ajustes ---- */
  function menu(v) { const m = $('menu-ajustes'), b = $('btn-ajustes'); if (m) m.hidden = !v; if (b) b.setAttribute('aria-expanded', v); }
  const menuAbierto = () => !!($('menu-ajustes') && !$('menu-ajustes').hidden);
  on($('btn-ajustes'), 'click', () => { const v = !menuAbierto(); if (v) ponerPanel(null); menu(v); });
  on($('aj-ocultar'), 'click', () => { menu(false); barra(!visible); const p = $('hud-plegar'); if (p) p.focus({ preventScroll: true }); });
  const raiz = document.documentElement, pedir = raiz.requestFullscreen || raiz.webkitRequestFullscreen, ap = $('aj-pantalla');
  if (ap && !pedir) ap.hidden = true;                                   // iPhone no lo permite
  on(ap, 'click', () => { menu(false); if (document.fullscreenElement) document.exitFullscreen(); else if (pedir) Promise.resolve(pedir.call(raiz)).catch(() => {}); });
  on(document, 'fullscreenchange', () => { if (ap) texto(ap.querySelector('span'), document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'); });

  on($('hit-cabana'), 'click', () => NU.interior && NU.interior.abrir());

  /* ---- teclado ---- */
  on(window, 'keydown', (e) => { if (e.key === 'Tab') document.body.classList.add('con-tab'); }, true);
  on(window, 'pointerdown', () => document.body.classList.remove('con-tab'), true);
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const carta = NU.cartas && NU.cartas.abierta, juego = NU.juego && NU.juego.abierto, dentro = NU.interior && NU.interior.abierto;
    if (e.key === 'Escape') {
      if (carta) NU.cartas.cerrar(); else if (NU.tarjeta && NU.tarjeta.abierta) NU.tarjeta.cerrar(); else if (NU.pesca && NU.pesca.abierta) NU.pesca.cerrar(); else if (juego) NU.juego.cerrar(); else if (dentro) { if (NU.interior.cajaAbierta()) NU.interior.cerrarCaja(); else NU.interior.cerrar(); } else if (menuAbierto()) { menu(false); if ($('btn-ajustes')) $('btn-ajustes').focus(); } else if (panel) cerrarPanel();
      return;
    }
    if (e.key === 'Enter' && NU.scene && !NU.scene.estado().introLista) { NU.scene.saltarIntro(); return; }
    if (carta || juego || (NU.tarjeta && NU.tarjeta.abierta) || (NU.pesca && NU.pesca.abierta) || (e.target.matches && e.target.matches('input, textarea'))) return;
    const d = e.key === 'ArrowLeft' ? -90 : e.key === 'ArrowRight' ? 90 : 0;
    if (d) { e.preventDefault(); (dentro ? NU.interior : NU.scene).mover(d); }
    if (e.key.toLowerCase() === 'h' && !dentro && !e.repeat) barra(!visible);
  });

  /* ---- arranque ---- */
  NU.scene.onIntroDone = () => {
    const h = $('hud'), r = $('redondos'), m = $('mensaje');
    if (h) h.hidden = false; if (r) r.hidden = false; barra(visible);
    const fiesta = NU.fiesta && NU.fiesta.mensaje();
    if (m && (fiesta || C.mensajePrincipal)) { m.textContent = fiesta || C.mensajePrincipal; requestAnimationFrame(() => m.classList.add('ver')); setTimeout(() => m.classList.remove('ver'), 1000 * (fiesta ? 16 : +C.segundosMensajePrincipal || 8)); }
    ['btn-musica', 'btn-bosque'].forEach((id) => { const e = $(id); if (e) { e.classList.add('hint'); setTimeout(() => e.classList.remove('hint'), 7000); } });
    setTimeout(() => { if (NU.interior) NU.interior.precargar(); }, 1500);
  };
  on($('mundo'), 'click', (e) => { if (!NU.scene.estado().introLista) { e.stopPropagation(); NU.scene.saltarIntro(); } }, true);

  (async () => {
    try {
      await NU.scene.cargar();
      if (NU.cartas) await NU.cartas.cargar();
      for (const f of NU.alCargar || []) { try { await f(); } catch (e) { console.warn('Un extra no se pudo cargar: ' + e.message); } }
    } catch (e) {
      NU.aviso(location.protocol === 'file:' ? 'Esta página necesita un servidor. En la carpeta del proyecto ejecuta: python3 -m http.server  y abre http://localhost:8000' : 'No se pudo encender el paisaje: ' + e.message + '. Prueba recargar con Ctrl+F5.');
      console.error(e); return;
    }
    NU.listo = true;
    NU.scene.empezar();
    const c = $('carga'); if (c) { c.classList.add('fuera'); setTimeout(() => { c.hidden = true; }, 700); }
  })();
})();
