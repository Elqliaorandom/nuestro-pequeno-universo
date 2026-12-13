/* ============================================================
   SORPRESAS — textos y fechas de los extras. Edítalo a tu gusto.
   Igual que en config.js: cuida las comas y las comillas.
   ============================================================ */
window.SORPRESAS = {

  /* Días especiales. "desde" y "hasta" van como mes-día.
     efectos: 'fuegos' (fuegos artificiales), 'nieve', 'corazones', 'guirnalda' (luces de colores)
     anio (opcional): año en que empezó. Si lo pones, {n} en el mensaje se cambia por los años cumplidos.
     Para verlo antes de la fecha, abre la página con ?dia=12-10 al final de la dirección. */
  dias: [
    { desde: '12-10', hasta: '12-10', efectos: ['fuegos', 'corazones'], mensaje: '¡Feliz aniversario, mi amor!' },
    // Con años:  { desde: '12-10', hasta: '12-10', anio: 2024, efectos: ['fuegos', 'corazones'], mensaje: '¡Feliz aniversario! {n} años contigo.' },
    { desde: '12-11', hasta: '12-25', efectos: ['nieve', 'guirnalda'], mensaje: 'Feliz Navidad, Antonia' },
    { desde: '12-18', hasta: '12-30', efectos: ['nieve', 'guirnalda'], mensaje: '' },
    { desde: '12-31', hasta: '01-01', efectos: ['fuegos'], mensaje: 'Feliz año nuevo, juntos' },
    { desde: '02-14', hasta: '02-14', efectos: ['corazones'], mensaje: 'Feliz día de los enamorados' },
    { desde: '05-31', hasta: '05-31', efectos: ['fuegos', 'corazones'], mensaje: '¡Feliz cumpleaños, Antonia!' },
  ],

  /* Lo que deja el conejo: uno por día, en orden, y luego vuelve a empezar.
     dibujo: trebol, galleta, flor, piedra, hoja, bufanda, llave, concha, frutilla, grulla, campana, zanahoria, regalo */
  regalos: [
    { dibujo: 'trebol', nombre: 'Un trébol de cuatro hojas', texto: 'Para que hoy algo te salga bien.' },
    { dibujo: 'galleta', nombre: 'Una galleta con forma de corazón', texto: 'La trajo entera. Casi.' },
    { dibujo: 'flor', nombre: 'Una flor del prado', texto: 'Eligió la más linda que encontró.' },
    { dibujo: 'piedra', nombre: 'Una piedrita de luna', texto: 'Dice que de noche brilla si la miras con cariño.' },
    { dibujo: 'hoja', nombre: 'Una hoja de otoño', texto: 'La guardó todo el año para ti.' },
    { dibujo: 'bufanda', nombre: 'Una bufanda chiquita', texto: 'Es talla conejo, pero la intención abriga.' },
    { dibujo: 'llave', nombre: 'Una llave antigua', texto: 'No abre ninguna puerta. Aquí ya entras cuando quieras.' },
    { dibujo: 'concha', nombre: 'Una conchita', texto: 'Acércala al oído: suena a vacaciones.' },
    { dibujo: 'frutilla', nombre: 'Una frutilla', texto: 'Resistió la tentación todo el camino.' },
    { dibujo: 'grulla', nombre: 'Una grulla de papel', texto: 'Pide un deseo. No se lo digas a nadie, salvo a mí.' },
    { dibujo: 'campana', nombre: 'Una campanita', texto: 'Suena cada vez que alguien piensa en ti. No para nunca.' },
    { dibujo: 'zanahoria', nombre: 'Una zanahoria mordida', texto: 'Para un conejo, esto es amor verdadero.' },
  ],

  /* Papelitos de las botellas que salen al pescar. */
  botellas: [
    'Si encontraste esto, te debo un abrazo largo.',
    'Vale por una tarde sin hacer nada, juntos.',
    'Hoy también me gustas mucho.',
    'Vale por tu comida favorita. Presenta este papel.',
    'Ojalá hoy hayas tomado agüita y descansado un poco.',
    'De todos los lugares, me quedo con cualquiera donde estés tú.',
  ],

  /* Mensajes del jardín: uno cada vez que florece una flor, en orden.
     El jardín está en la jardinera frente a la ventana izquierda de la cabaña. */
  jardin: [
    'Las cosas lindas crecen así: de a poquito, con cariño, todos los días.',
    'Esta flor existe porque tú la cuidaste. Como tantas cosas buenas.',
    'Dicen que las plantas crecen mejor cuando les hablan bonito. Tú sabes de eso.',
    'Una flor nueva en el jardín. Y el jardín más lindo es el que tiene a su jardinera.',
    'Tú cuidas lo que quieres, y se nota.',
    'Si alguna vez dudas de lo que puedes hacer crecer, mira este jardín.',
  ],

  /* Cuántas luciérnagas llenan el frasco. */
  luciernagasDelFrasco: 20,
};
