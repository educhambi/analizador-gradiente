/* Inicio: ingresar enunciado o ver ejemplos.
   Archivo NUEVO. No modifica app.js ni estilos.css. */
(function () {
'use strict';
const $ = id => document.getElementById(id);

/* =============== EJERCICIOS DEL GRUPO =============== */
const EJERCICIOS = [
  {
    id: 'ej-17',
    titulo: 'Ej. 17: Anualidad equivalente (Depósitos)',
    enunciados: ['Una persona deposita hoy $ 500 e incrementa cada depósito sucesivo en 20 %. ¿Qué anualidad acumulará la misma cantidad durante un período de 8 años, cuando los depósitos ganan 10 % anual?'],
    datos: { modo:'simple', dir:'cre', hallar:'P', amt:'500', g:'20', i:'10', n:'8', tim:'hoy', unidad:'año', proyecto:'Ejercicio 17' }
  },
  {
    id: 'ej-18',
    titulo: 'Ej. 18: Deporte acuático (Valor presente)',
    enunciados: ['Los ingenieros de una división de la dirección nacional del deporte, desarrollaron una innovación en un deporte acuático existente para hacerlo más excitante... costo de mantenimiento sea de $ 1 900 el año, y aumente 11 % anual... valor de salvamento de $ 1 500... inicial 9 000... 12 % anual.'],
    datos: { modo:'avanzado', avz:'comb', cdir:'cre', c_i0:'9000', c_s:'1', c_n:'8', c_a1:'1900', c_g:'11', c_sv:'1500', a_i:'12', a_unidad:'año', proyecto:'Ejercicio 18' }
  },
  {
    id: 'ej-19',
    titulo: 'Ej. 19: Valor futuro (G.G. creciente)',
    enunciados: ['Calcule el valor futuro de una serie gradiente geométrico de pagos donde la cantidad en el año 1 sea $ 7 000 y cada cantidad siguiente aumente 5 % anual. Utilice una tasa de interés de 15 % anual y un período de tiempo de 10 años.'],
    datos: { modo:'simple', dir:'cre', hallar:'F', amt:'7000', g:'5', i:'15', n:'10', tim:'fin', unidad:'año', proyecto:'Ejercicio 19' }
  },
  {
    id: 'ej-20',
    titulo: 'Ej. 20: Ahorro consultoría (Valor futuro)',
    enunciados: ['Suponga que su firma de consultoría quiere comenzar a ahorrar dinero para el reemplazo de los servidores de la red. Si su compañía invierte $ 2 500 al final del año 1 y aumenta los ahorros en 6 % cada año, ¿cuánto habrá en la cuenta dentro de 10 años si ésta gana interés a una tasa de 7 % anual?'],
    datos: { modo:'simple', dir:'cre', hallar:'F', amt:'2500', g:'6', i:'7', n:'10', tim:'fin', unidad:'año', proyecto:'Ejercicio 20' }
  },
  {
    id: 'gg-1',
    titulo: 'G.G. 1: Depósitos para acumular $30,000',
    enunciados: ['Una compañía planea hacer depósitos de manera que cada uno sea un 15 % mayor que el anterior. ¿Cuál será el valor del primer depósito (al final del año 1) si la compañía desea acumular $ 30 000 al final del año 16? Suponga que la tasa de interés de la compañía es 10 % anual.'],
    datos: { modo:'simple', dir:'cre', hallar:'A', base:'F', amt:'30000', g:'15', i:'10', n:'16', tim:'fin', unidad:'año', proyecto:'Gradiente 1' }
  },
  {
    id: 'gg-2',
    titulo: 'G.G. 2: Tiempo de ahorro (hallar n)',
    enunciados: ['¿Cuánto tiempo le tomaría a una cuenta de ahorros el acumular $ 30 000 si se depositan $ 1 500 al final del año 1 y la cantidad depositada va aumentando un 15 % cada año? Asuma que la tasa de interés es 10 % anual.'],
    datos: { modo:'simple', dir:'cre', hallar:'n', base:'F', amt:'1500', amt2:'30000', g:'15', i:'10', tim:'fin', unidad:'año', proyecto:'Gradiente 2: hallar n' }
  },
  {
    id: 'gg-3',
    titulo: 'G.G. 3: Materiales (G.G. decreciente)',
    enunciados: ['El precio de los materiales de un proceso es de $ 130.000 el primer año y disminuye 3 % cada año. La tasa de interés es de 12 % anual durante 8 años. Calcule el valor presente del suministro.'],
    datos: { modo:'simple', dir:'dec', hallar:'P', amt:'130000', g:'3', i:'12', n:'8', tim:'fin', unidad:'año', proyecto:'Gradiente 3' }
  },
  {
    id: 'gg-4',
    titulo: 'G.G. 4: Aditivo químico (Con pagos iguales)',
    enunciados: ['Los ingenieros químicos en un laboratorio han determinado que un aditivo químico aumentará la repelencia del agua en 20 %... compra de 5 años a $ 9 000 por año... aumentará en 20 % por año durante los siguientes 8 años... inversión inicial de $ 45 000... tasa de 10 %.'],
    datos: { modo:'avanzado', avz:'comb', cdir:'cre', c_i0:'45000', c_ac:'9000', c_s:'6', c_n:'13', c_a1:'10800', c_g:'20', a_i:'10', a_unidad:'año', proyecto:'Gradiente 4' }
  },
  {
    id: 'gg-5',
    titulo: 'G.G. 5: Costo de máquina (Con pagos iguales)',
    enunciados: ['Calcule el valor actual de una máquina que tiene un costo inicial de $ 35 000, una vida de 10 años y un costo de operación anual de $ 14 900 durante los primeros 4 años, aumentando en 12 % anual a partir de entonces. Utilice una tasa de interés de 18 % anual.'],
    datos: { modo:'avanzado', avz:'comb', cdir:'cre', c_i0:'35000', c_ac:'14900', c_s:'5', c_n:'10', c_a1:'16688', c_g:'12', a_i:'18', a_unidad:'año', proyecto:'Gradiente 5' }
  },
  {
    id: 'gg-6',
    titulo: 'G.G. 6: Fondo universitario (Teórico)',
    enunciados: ['El día que nació su hijo, su padre decidió abrir una cuenta de ahorros... 8 % anual. Hará una serie de depósitos de cantidades iguales en cada cumpleaños... hasta el decimocuarto... cuatro retiros anuales de 20 000 dólares... ¿Cuáles de los siguientes cinco enunciados son correctos para calcular el depósito anual requerido? (Ejercicio teórico)'],
    datos: { modo:'simple', proyecto:'Gradiente 6' } 
  }
];

/* =============== OTROS EJEMPLOS (libro y pizarra) ===============
   Tienen su enunciado completo, igual que los del grupo, así que también se reconocen al pegar el texto.
   (Solo «Inversión de $45,000» no tiene enunciado y muestra una descripción.)
   Cada ejemplo se clasifica por su modo (datos.modo): 'simple' o 'avanzado'.
   «prefijo» es el número con que aparece en el libro (1., 2., 16.-): si se pega con ese número, también se reconoce. */
const OTROS_EJEMPLOS = [
  { id: 'x-lib1', titulo: 'Libro 1: Planta de energía (Valor presente)',
    enunciados: ['Una planta municipal de energía espera generar un ingreso neto de $ 500 000 al final de su primer año y que esta cantidad anual aumente en un 8 % cada año durante los próximos 5 años. Para financiar un nuevo proyecto de construcción, el gobierno municipal quiere emitir un bono exento de impuestos que pague un interés del 6 % anual. (Un bono es un pagaré a largo plazo emitido por una empresa o unidad gubernamental). La cantidad del financiamiento por bonos dependerá del valor actual equivalente de las ganancias que se espera tenga en el futuro dicha planta de energía, las cuales se usarán para pagar los bonos. ¿Cuál sería la cantidad máxima de financiamiento por bonos que podría asegurarse?'], prefijo: '1.',
    datos: { modo:'simple', dir:'cre', hallar:'P', amt:'500000', g:'8', i:'6', n:'5', tim:'fin', unidad:'año', proyecto:'Libro, ejercicio 1: planta de energía' } },
  { id: 'x-lib2', titulo: 'Libro 2: Cuenta de jubilación (Primer pago)',
    enunciados: ['Jimmy Campero, quien trabaja de manera independiente, decide abrir una cuenta de jubilación en el banco. Su objetivo es acumular 1 millón de dólares en ella para cuando deje de trabajar, dentro de 20 años. Un banco local está dispuesto a abrir dicha cuenta de retiro pagando un interés compuesto anual del 8 % durante 20 años. Jimmy espera que sus ingresos anuales aumenten en un 6 % durante su período de trabajo. Desea iniciar con un depósito al final del año 1 (A1) e incrementar este depósito a una tasa del 6 % cada año subsecuente. ¿Cuál debe ser la magnitud de su primer depósito (A1)? El primer depósito tendrá lugar al concluir el primer año y los depósitos subsecuentes se efectuarán al finalizar cada año. El último depósito se hará al terminar el año 20.'], prefijo: '2.',
    datos: { modo:'simple', dir:'cre', hallar:'A', base:'F', amt:'1000000', g:'6', i:'8', n:'20', tim:'fin', unidad:'año', proyecto:'Libro, ejercicio 2: cuenta de jubilación' } },
  { id: 'x-bonos', titulo: 'Bonos: 2 % de las ventas (Valor presente)',
    enunciados: ['Una compañía pequeña de internet planea ofrecer a sus empleados un paquete de mejoras salariales, el cual tiene el reparto de utilidades como su componente principal. Específicamente, la compañía apartará 2 % de las ventas totales para bonos de fin de año para todos sus empleados. Se espera que las ventas sean de $ 5 millones el primer año, $ 6 millones el segundo año y cantidades crecientes en 20 % cada año, durante los siguientes 5 años. A una tasa de interés de 12 % anual, ¿cuál es el valor presente del paquete de bonos?'],
    datos: { modo:'simple', dir:'cre', hallar:'P', amt:'100000', g:'20', i:'12', n:'7', tim:'fin', unidad:'año', proyecto:'Bonos: 2 % de las ventas' } },
  { id: 'x-p45', titulo: 'Inversión de $45,000: Gradiente (Valor presente)',
    descripcion: 'Inversión inicial 45 000 y 8 pagos con gradiente: primer pago 9 000, crece 20 % anual; tasa 10 % anual. Modo avanzado, combinado.',
    datos: { modo:'avanzado', avz:'comb', cdir:'cre', c_i0:'45000', c_s:'1', c_n:'8', c_a1:'9000', c_g:'20', a_i:'10', a_unidad:'año', proyecto:'Inversión inicial con gradiente' } },
  { id: 'x-adit', titulo: 'Aditivo químico: Variante i = g (Con pagos iguales)',
    enunciados: ['Unos ingenieros químicos en un laboratorio han determinado que un aditivo químico aumentará la repelencia del agua en 20 %. El gerente del laboratorio ha negociado la compra del aditivo en un contrato a 5 años a $ 7 000 por año, iniciando dentro de un año. Él espera que el precio anual aumente en 15 % por año desde entonces y durante los siguientes 8 años. De manera adicional, se realiza ahora una inversión inicial de $ 39 000 para preparar un sitio adecuado para que el proveedor entregue el aditivo. Utilice una tasa de interés del 15 % para determinar el valor actual total equivalente.'],
    datos: { modo:'avanzado', avz:'comb', cdir:'cre', c_i0:'39000', c_ac:'7000', c_s:'5', c_n:'13', c_a1:'7000', c_g:'15', a_i:'15', a_unidad:'año', proyecto:'Aditivo químico' } },
  { id: 'x-olivares', titulo: 'Sr. Olivares: Becas (Con pagos iguales)',
    enunciados: ['El Señor Olivares planea hacer una contribución a la universidad de la cual es egresado. La donación a efectuar apoyaría la enseñanza de cinco estudiantes este año y durante los 20 años siguientes (es decir, 21 años de apoyo de becas). El costo de la enseñanza en la universidad es de $ 5 500 anuales y se espera que se mantenga en esa cantidad durante 3 primeros años. Después de ese momento, sin embargo, el costo de la enseñanza aumentará en 12 % por año. Si la universidad puede depositar la donación y obtener un interés a una tasa de 9 % anual, ¿cuánto debe donar ahora el Sr. Olivares?'], prefijo: '16.-',
    datos: { modo:'avanzado', avz:'comb', cdir:'cre', c_ac:'27500', c_s:'3', c_n:'21', c_a1:'27500', c_g:'12', a_i:'9', a_unidad:'año', proyecto:'Sr. Olivares: becas' } },
  { id: 'x-ingeg', titulo: 'Ingresos vs egresos: Valor futuro (Mensual)', soloAritmetica: true,
    enunciados: ['Una empresa obtiene ingresos así: el primer mes recibe $ 30 000 y de allí en adelante los ingresos aumentan en el 3 % cada mes; a su vez, la empresa tiene unos gastos de $ 15 000 el primer mes, $ 16 000 el segundo mes, $ 17 000 el tercer mes, y así sucesivamente. Si en estas condiciones la empresa operó durante cuatro años. Halle al final de este tiempo la diferencia entre el valor futuro de los ingresos y el valor futuro de los egresos, para una tasa del 1 % mensual.'],
    datos: { modo:'avanzado', avz:'cmp', idir:'cre', m_n:'48', m_ia:'30000', m_ig:'3', m_et:'arit', m_ea:'15000', m_gar:'1000', a_i:'1', a_unidad:'mes', proyecto:'Ingresos vs egresos (mensual)' } }
].filter(e => !(e.soloAritmetica && typeof ARITMETICA !== 'undefined' && !ARITMETICA));
OTROS_EJEMPLOS.forEach(e => { if (e.prefijo && e.enunciados) e.enunciados.push(e.prefijo + ' ' + e.enunciados[0]); });
const TODOS = EJERCICIOS.concat(OTROS_EJEMPLOS);
const textoDe = e => (e.enunciados && e.enunciados[0]) || e.descripcion || '';

/* =============== reconocer el ejercicio (texto) =============== */
function limpio(t){ return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function palabras(t){ return new Set(t.match(/[a-z]{3,}/g) || []); }
function numeros(t){
  const s = t.replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
  const out = new Set();
  (s.match(/\d+(?:[.,]\d+)*/g) || []).forEach(x => {
    if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, '').replace(',', '.');
    else x = x.replace(',', '.');
    out.add(String(Number(x)));
  });
  return out;
}
function puntaje(texto, enun){
  const a = limpio(texto), b = limpio(enun);
  const Wa = palabras(a), Wb = palabras(b), Na = numeros(a), Nb = numeros(b);
  let w = 0, n = 0, extra = 0;
  Wb.forEach(x => { if (Wa.has(x)) w++; });
  Nb.forEach(x => { if (Na.has(x)) n++; });
  Na.forEach(x => { if (!Nb.has(x)) extra++; });
  return { pal: Wb.size ? w / Wb.size : 0, num: Nb.size ? n / Nb.size : 0, extra };
}
function buscar(texto){
  let mejor = null;
  TODOS.forEach(e => (e.enunciados || []).forEach(en => {
    const p = puntaje(texto, en);
    const ok = (p.pal >= 0.85 && p.num === 1 && p.extra === 0);
    if (ok && (!mejor || p.pal + p.num > mejor.s)) mejor = { e, s: p.pal + p.num };
  }));
  return mejor ? mejor.e : null;
}

/* =============== usar el formulario de app.js =============== */
function resolverConEjercicio(e){
  if (e.id === 'gg-6') {
    alert('El ejercicio G.G. 6 es una pregunta teórica sobre fórmulas. Revisa la teoría en tu libro.');
    return;
  }
  /* Los datos usan el mismo formato que los ejemplos de app.js (modo simple o avanzado).
     GGApp.aplicarDatos limpia el formulario, lo llena, cambia de modo y calcula. */
  window.GGApp.aplicarDatos(e.datos);
}

/* =============== construir la pantalla de inicio =============== */
const empty = $('empty');
if (!empty) return;
empty.classList.add('ini-activo');

const iconos = {
  texto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
  ejemplo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg>'
};

const ini = document.createElement('div');
ini.className = 'ini';
ini.id = 'ini';
ini.innerHTML =
  '<div class="ini-head">' +
    '<div>' +
      '<h2 class="ini-h">Resuelve tus <em>ejercicios</em></h2>' +
      '<p class="ini-sub">Selecciona un ejercicio de la lista o ingresa el enunciado para usar la calculadora.</p>' +
    '</div>' +
    '<div class="ini-tema">' +
      '<div>' +
        '<h2>Gradiente Geométrico</h2>' +
        '<div class="cad">A<sub>1</sub> → A<sub>2</sub> → A<sub>3</sub> → ··· → A<sub>n</sub></div>' +
        '<small>g: crecimiento constante · i: tasa de interés · n: períodos</small>' +
      '</div>' +
      '<svg viewBox="0 0 74 50" aria-hidden="true"><rect x="2" y="34" width="10" height="14" fill="#0e7c86" opacity=".55"/><rect x="16" y="26" width="10" height="22" fill="#0e7c86" opacity=".75"/><rect x="30" y="18" width="10" height="30" fill="#0e7c86"/><rect x="44" y="10" width="10" height="38" fill="#0e7c86"/><rect x="58" y="2" width="10" height="46" fill="#f2b84b"/></svg>' +
    '</div>' +
  '</div>' +

  '<div class="ini-card">' +
    '<div class="ini-tabs" role="tablist" aria-label="Cómo ingresar el ejercicio">' +
      '<button type="button" class="on" data-t="texto">' + iconos.texto + 'Ingresar enunciado</button>' +
      '<button type="button" data-t="ejemplo">' + iconos.ejemplo + 'Ver ejemplos</button>' +
    '</div>' +
    '<div class="ini-cuerpo">' +
      '<div>' +
        '<div data-p="texto"><label for="iniTexto" class="sr" style="margin:0;position:absolute;left:-9999px">Enunciado del ejercicio</label>' +
          '<textarea id="iniTexto" placeholder="Escribe aquí el enunciado de tu ejercicio..."></textarea></div>' +
        '<div data-p="ejemplo" hidden><div class="ini-ejemplo">' +
          '<label for="iniLista" style="font-weight:600;font-size:0.9rem;margin-bottom:8px;display:block;color:var(--navy)">Elige el ejercicio:</label>' +
          '<select id="iniLista" class="ini-select"></select>' +
          '<p id="iniTextoEjemplo" class="ini-texto-ejemplo"></p>' +
        '</div></div>' +
      '</div>' +
      '<div class="ini-botones">' +
        '<button type="button" class="btn primary" id="iniResolver">Resolver ejercicio →</button>' +
        '<button type="button" class="btn ghost dark" id="iniLimpiar">Limpiar</button>' +
      '</div>' +
    '</div>' +
    '<div class="msg" id="iniMsg" role="alert" hidden></div>' +
    '<div class="ini-info" id="iniInfo" role="status" hidden></div>' +
  '</div>';

empty.insertBefore(ini, empty.firstChild);

// Llenar la lista de selección
const listaSelect = $('iniLista');
/* La lista se divide por modo de cálculo. Dentro de cada modo van primero los ejercicios del grupo y luego los demás. */
[['Modo simple', 'simple'], ['Modo avanzado', 'avanzado']].forEach(([nombre, modo]) => {
    const lista = TODOS.filter(e => e.datos.modo === modo);
    if (!lista.length) return;
    const g = document.createElement('optgroup');
    g.label = nombre;
    lista.forEach(e => {
        const o = document.createElement('option');
        o.value = e.id;
        o.textContent = e.titulo;
        g.appendChild(o);
    });
    listaSelect.appendChild(g);
});
$('iniTextoEjemplo').textContent = textoDe(EJERCICIOS[0]);

/* =============== comportamiento =============== */
let pestana = 'texto';

function mostrarPestana(t){
  pestana = t;
  ini.querySelectorAll('.ini-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  ini.querySelectorAll('[data-p]').forEach(p => { p.hidden = (p.dataset.p !== t); });
  avisar();
}
function avisar(error, info){
  const m = $('iniMsg'), i = $('iniInfo');
  m.hidden = !error; m.textContent = error || '';
  i.hidden = !info; i.textContent = info || '';
}
function reiniciar(){
  $('iniTexto').value = '';
  mostrarPestana('texto');
}

async function resolver(){
  avisar();
  if (pestana === 'texto') {
    const texto = $('iniTexto').value;
    if (!texto.trim()) { avisar('Escribe el enunciado del ejercicio.'); return; }
    const e = buscar(texto);
    if (e) { resolverConEjercicio(e); return; }
    mostrarPestana('ejemplo');   // primero se cambia de pestaña (esto borra avisos) y después se muestra el aviso
    avisar('No reconocí el texto exacto. Elige tu ejercicio de la lista.');
    return;
  }
  
  if (pestana === 'ejemplo') {
    const e = TODOS.find(x => x.id === listaSelect.value);
    if (e) { resolverConEjercicio(e); }
    return;
  }
}

// Eventos
ini.querySelectorAll('.ini-tabs button').forEach(b => b.addEventListener('click', () => mostrarPestana(b.dataset.t)));
$('iniResolver').addEventListener('click', resolver);
$('iniLimpiar').addEventListener('click', reiniciar);
$('iniTexto').addEventListener('input', () => avisar());

// Actualizar texto al cambiar de opción en la lista
listaSelect.addEventListener('change', () => {
    const ej = TODOS.find(x => x.id === listaSelect.value);
    if (ej) $('iniTextoEjemplo').textContent = textoDe(ej);
});

/* Cuando su botón «Limpiar» deja otra vez a la vista este bloque, se empieza de cero */
new MutationObserver(() => { if (!empty.hidden) reiniciar(); }).observe(empty, { attributes: true, attributeFilter: ['hidden'] });

})();