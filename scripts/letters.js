/* Cartas: cartas.json guarda los textos; el navegador solo recuerda cuáles se leyeron. */
(function () {
  'use strict';
  const NU = window.NU, { $, on, texto } = NU, C = window.CONFIG || {};
  const L = NU.cartas = { lista: [], abierta: false };
  let leidas = new Set([].concat(NU.leer('nu_leidas', []))), reloj = 0, pasos = [], volver = null, completar = null;
  const fechaDe = (c) => { const m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(c.fecha || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const fechaTxt = (c) => { const d = fechaDe(c); return d ? d.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : c.fecha || ''; };

  L.cargar = async () => {
    let datos;
    try { datos = await NU.json('cartas.json'); } catch (e) {
      try { datos = await NU.json('cartas.ejemplo.json'); } catch (e2) { datos = []; }
      if (e instanceof SyntaxError) { L.error = 'cartas.json tiene un error de escritura (¿una coma o comilla?). ' + e.message; datos = []; console.warn(L.error); }
    }
    const arr = Array.isArray(datos) ? datos : (datos && datos.cartas) || [];
    L.lista = arr.filter((c) => c && c.mensaje).map((c, i) => ({ ...c, id: String(c.id || 'carta-' + i), i }))
      .sort((a, b) => (fechaDe(b) || 0) - (fechaDe(a) || 0) || b.i - a.i);
    pintar();
  };
  const sinLeer = () => L.lista.filter((c) => !leidas.has(c.id));
  const bienvenida = () => L.lista.find((c) => c.primera === true) || L.lista.find((c) => c.id === C.cartaDeBienvenida) || L.lista[L.lista.length - 1];
  /* Primero la de bienvenida; después, la más reciente que falte por leer; si ya leyó todas, la más reciente. */
  L.siguiente = () => {
    const pendientes = sinLeer();
    if (!pendientes.length) return L.lista[0];
    const b = bienvenida();
    return pendientes.includes(b) ? b : pendientes[0];
  };

  function pintar() {
    const n = sinLeer().length, b = $('cartas-num'), s = $('sobre-flotante');
    if (b) { b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', n + (n === 1 ? ' carta nueva' : ' cartas nuevas')); }
    if (s) s.hidden = !n;
    texto($('sobre-num'), n);
    const h = $('hit-buzon'); if (h) h.setAttribute('aria-label', n ? `Abrir el buzón: ${n} ${n === 1 ? 'carta nueva' : 'cartas nuevas'}` : 'Abrir el buzón');
    if (NU.scene) NU.scene.sinLeer(n);
    const ul = $('cartas-lista'); if (!ul) return;
    ul.textContent = '';
    if (!L.lista.length) { const li = document.createElement('li'); li.className = L.error ? 'aviso' : 'vacio'; li.textContent = L.error || 'El buzón está vacío por ahora.'; ul.append(li); return; }
    const primera = leidas.size ? null : bienvenida();
    const orden = primera ? [primera, ...L.lista.filter((c) => c !== primera)] : L.lista;
    orden.forEach((c) => {
      const li = document.createElement('li'), bt = document.createElement('button'), sp = document.createElement('span'), sm = document.createElement('small'), ic = document.createElement('i');
      bt.type = 'button'; ic.className = 'ico i-cartas'; sp.textContent = c.titulo || 'Sin título'; sm.textContent = fechaTxt(c); sp.append(sm); bt.append(ic, sp);
      if (!leidas.has(c.id)) { const nv = document.createElement('b'); nv.className = 'nueva'; nv.textContent = 'Nueva'; bt.append(nv); }
      on(bt, 'click', () => L.abrir(c)); li.append(bt); ul.append(li);
    });
  }

  const luego = (f, ms) => pasos.push(setTimeout(f, NU.calma.matches ? Math.min(ms, 60) : ms));
  L.abrir = (c) => {
    const v = $('carta');
    if (!v || !c || L.abierta) return;
    L.abierta = true; volver = document.activeElement;
    if (NU.cerrarPaneles) NU.cerrarPaneles();
    texto($('carta-titulo'), c.titulo || ''); texto($('carta-fecha'), fechaTxt(c));
    const f = $('carta-firma'); texto(f, c.firma || C.firmaPredeterminada || ''); if (f) f.classList.remove('ver');
    const caja = $('carta-texto'); if (caja) caja.textContent = '';
    v.className = ''; v.hidden = false;
    if ($('carta-hoja')) $('carta-hoja').scrollTop = 0;
    NU.inerte(true, v);
    luego(() => v.classList.add('abre'), 650);
    luego(() => { v.classList.add('lee'); escribir(caja, String(c.mensaje), f); const b = $('carta-cerrar'); if (b) b.focus({ preventScroll: true }); }, 1250);
    leidas.add(c.id); NU.guardar('nu_leidas', [...leidas]);
  };
  /* Máquina de escribir: el texto ocupa su lugar desde el inicio, así nada salta. */
  function escribir(caja, msg, firma) {
    if (!caja) return;
    const oculto = document.createElement('span'), ya = document.createElement('span'), falta = document.createElement('span');
    oculto.className = 'sr'; oculto.textContent = msg; ya.ariaHidden = falta.ariaHidden = 'true'; falta.className = 'falta';
    ya.textContent = ''; falta.textContent = msg; caja.replaceChildren(oculto, ya, falta);
    let i = 0;
    completar = () => { clearInterval(reloj); ya.textContent = msg; falta.textContent = ''; completar = null; if (firma) firma.classList.add('ver'); };
    if (NU.calma.matches) { completar(); return; }
    const letras = Array.from(msg); let pausa = 0;
    reloj = setInterval(() => {
      if (pausa-- > 0) return;
      const ch = letras[i]; i += 1; pausa = /[.!?…\n]/.test(ch) ? 8 : ch === ',' ? 3 : 0;
      ya.textContent = letras.slice(0, i).join(''); falta.textContent = letras.slice(i).join('');
      if (i >= letras.length && completar) completar();
    }, 30);
  }
  L.cerrar = () => {
    const v = $('carta'); if (!v || !L.abierta) return;
    pasos.forEach(clearTimeout); pasos = []; clearInterval(reloj); completar = null;
    v.hidden = true; v.className = ''; L.abierta = false; NU.inerte(false); pintar();
    const s = $('sobre-flotante'); if (s) s.classList.remove('sube');
    if (volver && volver.isConnected && volver.offsetParent !== null) volver.focus({ preventScroll: true });
  };
  on($('carta-cerrar'), 'click', (e) => { e.stopPropagation(); L.cerrar(); });
  on($('carta-papel'), 'click', () => { if (completar) completar(); });
  on($('carta'), 'click', (e) => { if (e.target.id === 'carta' && $('carta').classList.contains('lee')) L.cerrar(); });

  let subiendo = false;
  on($('hit-buzon'), 'click', () => {
    if (subiendo || L.abierta) return;
    if (!L.lista.length) { if (NU.abrirPanel) NU.abrirPanel('cartas'); return; }
    const s = $('sobre-flotante');
    subiendo = true;
    if (s) { s.hidden = false; s.classList.remove('sube'); void s.offsetWidth; s.classList.add('sube'); }
    setTimeout(() => { subiendo = false; if (s) s.classList.remove('sube'); pintarSobre(); L.abrir(L.siguiente()); }, NU.calma.matches ? 80 : 1400);
  });
  const pintarSobre = () => { const s = $('sobre-flotante'); if (s) s.hidden = !sinLeer().length; };
  L.estado = () => ({ total: L.lista.length, sinLeer: sinLeer().length, abierta: L.abierta });
})();
