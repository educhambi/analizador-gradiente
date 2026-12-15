/* =====================================================================
   MODO AVANZADO
   Dos tipos de problema:
     comb → inversión inicial + pagos iguales + gradiente geométrico (+ salvamento)
     cmp  → ingresos (gradiente geométrico) contra egresos (geométricos, constantes o aritméticos)

   Las matemáticas están en js/formulas.js (GGF). Este archivo lee el formulario,
   llama a GGF y arma lo que se ve en cada pestaña con el mismo estilo del modo simple.
   app.js solo usa tres funciones:  leer(), calcular() y vistas().
   Para agregar otro tipo de problema: una función en GGF + un caso en estas tres funciones.
   ===================================================================== */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const ARIT = (typeof ARITMETICA === 'undefined') ? true : ARITMETICA;
const near = (a, b) => Math.abs(a - b) < 1e-10;

/* =====================  1. lectura y validación  ===================== */
function leer(tipo, U) {
  const bad = (field, error) => ({ error, field });
  const rd = id => $(id).value;
  const opt = id => rd(id).trim() === '' ? 0 : U.num(rd(id));
  const raw = {}; document.querySelectorAll('#panAvz input[type=text]').forEach(e => { raw[e.id] = e.value; });
  const unit = rd('a_unidad');

  const iP = U.num(rd('a_i'));
  if (!isFinite(iP)) return bad('a_i', 'Revisa la tasa de interés i: escribe un número válido.');
  if (iP <= 0) return bad('a_i', 'La tasa de interés i debe ser mayor que 0.');
  const i = iP / 100;
  const revisarG = (id, g, up, de) => {
    if (!isFinite(g)) return bad(id, 'Revisa el gradiente g' + (de || '') + ': escribe un número válido.');
    if (g < 0) return bad(id, 'Escribe g como número positivo. Para que la serie baje elige «Decreciente».');
    if (!up && g >= 100) return bad(id, 'En una serie decreciente g debe ser menor que 100 %.');
    return null;
  };

  if (tipo === 'comb') {
    const I0 = opt('c_i0'), Ac = opt('c_ac'), sv = opt('c_sv');
    const ini = U.num(rd('c_s')), N = U.num(rd('c_n')), A1 = U.num(rd('c_a1')), g = U.num(rd('c_g'));
    const up = U.val('cdir') === 'cre';
    const campos = [['c_i0', I0, 'la inversión inicial'], ['c_ac', Ac, 'los pagos iguales'], ['c_sv', sv, 'el valor de salvamento'],
                    ['c_s', ini, 'el período s'], ['c_n', N, 'el último período N'], ['c_a1', A1, 'el primer término A₁']];
    for (const [id, v, nm] of campos) if (!isFinite(v)) return bad(id, 'Revisa ' + nm + ': escribe un número válido.');
    const eg = revisarG('c_g', g, up); if (eg) return eg;
    if (I0 < 0 || Ac < 0 || sv < 0) return bad(I0 < 0 ? 'c_i0' : Ac < 0 ? 'c_ac' : 'c_sv', 'La inversión inicial, los pagos iguales y el salvamento no pueden ser negativos.');
    if (!Number.isInteger(ini) || ini < 1) return bad('c_s', 'El período s donde empieza el gradiente debe ser un entero desde 1.');
    if (!Number.isInteger(N) || N < ini || N > 600) return bad('c_n', 'El último período N debe ser un entero entre s y 600.');
    if (A1 <= 0) return bad('c_a1', 'El primer término del gradiente A₁ debe ser mayor que 0.');
    if (ini === 1 && Ac > 0) return bad('c_ac', 'Hay pagos iguales, pero el gradiente empieza en el período 1. Usa s mayor que 1 o deja ese campo vacío.');
    return { s: { tipo, i, g: g / 100, up, I0, Ac, ini, N, A1, sv }, unit, raw };
  }

  /* tipo === 'cmp' */
  const n = U.num(rd('m_n')), iA = U.num(rd('m_ia')), ig = U.num(rd('m_ig')), eA = U.num(rd('m_ea'));
  const et = rd('m_et'), iup = U.val('idir') === 'cre', eup = U.val('edir') === 'cre';
  if (!Number.isInteger(n) || n < 1 || n > 600) return bad('m_n', 'El número de períodos n debe ser un entero entre 1 y 600.');
  if (!isFinite(iA) || iA <= 0) return bad('m_ia', 'El ingreso inicial A₁ debe ser un número mayor que 0.');
  const e1 = revisarG('m_ig', ig, iup, ' de los ingresos'); if (e1) return e1;
  if (!isFinite(eA) || eA <= 0) return bad('m_ea', 'El egreso inicial debe ser un número mayor que 0.');
  let eg = 0, G = 0;
  if (et === 'geo') { eg = U.num(rd('m_eg')); const e2 = revisarG('m_eg', eg, eup, ' de los egresos'); if (e2) return e2; }
  if (et === 'arit') {
    if (!ARIT) return bad('m_et', 'La opción de gradiente aritmético está desactivada.');
    G = U.num(rd('m_gar'));
    if (!isFinite(G)) return bad('m_gar', 'Revisa el aumento fijo G: escribe un número válido.');
    if (eA + (n - 1) * G < 0) return bad('m_gar', 'Con ese aumento fijo los egresos se vuelven negativos.');
  }
  return { s: { tipo, i, n, iA, ig: ig / 100, iup, et, eA, eg: eg / 100, eup, G }, unit, raw };
}

/* =====================  2. cálculo  ===================== */
function calcular(tipo, s) {
  if (tipo === 'comb') {
    const r = GGF.combinado({ i: s.i, gg: s.up ? s.g : -s.g, I0: s.I0, Ac: s.Ac, ini: s.ini, N: s.N, A1: s.A1, sv: s.sv });
    if (![r.P, r.F, r.Aeq].every(isFinite)) return { error: 'Con esos datos el cálculo no es posible. Revisa los valores ingresados.', field: 'c_a1' };
    return r;
  }
  const r = GGF.comparacion({ i: s.i, n: s.n, iA: s.iA, ggI: s.iup ? s.ig : -s.ig, et: s.et, eA: s.eA, ggE: s.eup ? s.eg : -s.eg, G: s.G });
  if (![r.FI, r.FE, r.D].every(isFinite)) return { error: 'Con esos datos el cálculo no es posible. Revisa los valores ingresados.', field: 'm_ia' };
  return r;
}

/* =====================  3. vistas (lo que se muestra)  ===================== */
function vistas(res, U) {
  const c = { s: res.s, r: res.r, meta: res.meta, U };
  const comb = res.s.tipo === 'comb';
  return {
    kpis: kpis(c), texto: texto(c), datos: datos(c), diagrama: diagrama(c),
    proc: w => comb ? procComb(c, w) : procCmp(c, w),
    graf: '<h3>Flujos por ' + U.uS(c.meta) + '</h3><div class="chart">' + barras(c) + '</div><h3>Valor presente acumulado</h3><div class="chart">' + acumulado(c) + '</div>',
    tabla: tabla(c), csv: () => csv(c),
    titulo: comb ? 'Proyecto con gradiente geométrico' : 'Ingresos y egresos con gradiente geométrico',
    metodo: 'Gradiente geométrico · modo avanzado (' + (comb ? 'inversión, pagos iguales y gradiente' : 'ingresos vs egresos') + ')'
  };
}

const card = (cls, l, v, sub) => '<div class="kpi ' + cls + '"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';

function kpis(c) {
  const { s, r, meta, U } = c, m = x => U.money(meta, x);
  if (s.tipo === 'comb') {
    return card('main', 'Valor presente total', m(r.P), 'en el período 0')
      + card('', 'Valor futuro total', m(r.F), 'en el período ' + s.N)
      + card('', 'Anualidad equivalente', m(r.Aeq), 'por ' + U.uS(meta) + ', ' + s.N + ' pagos')
      + card('', 'VP de los pagos iguales', m(r.Pc), r.k > 0 && s.Ac ? r.k + ' ' + (r.k === 1 ? U.uS(meta) : U.uP(meta)) : 'sin pagos iguales')
      + card('', 'VP del gradiente', m(r.Pg), r.n + ' ' + (r.n === 1 ? U.uS(meta) : U.uP(meta)) + ', en el período 0');
  }
  return card('main', 'Diferencia (valor futuro)', m(r.D), 'ingresos − egresos, período ' + s.n)
    + card('', 'Valor futuro de los ingresos', m(r.FI), 'período ' + s.n)
    + card('', 'Valor futuro de los egresos', m(r.FE), 'período ' + s.n)
    + card('', 'Diferencia en el presente', m(r.Dp), 'período 0');
}

function texto(c) {
  const { s, r, meta, U } = c, m = x => U.money(meta, x), dec = U.dec, u = U.uS(meta), up = U.uP(meta);
  const tasa = 'a una tasa de interés de <strong>' + dec(s.i * 100) + ' %</strong> por ' + u;
  if (s.tipo === 'comb') {
    let t = 'Se analizó un proyecto de <strong>' + s.N + ' ' + up + '</strong>, evaluado ' + tasa + '.';
    if (s.I0) t += ' Incluye una inversión inicial de ' + m(s.I0) + ' en el período 0.';
    if (r.k > 0 && s.Ac) t += ' Durante los primeros ' + r.k + ' ' + up + ' se paga una cantidad constante de ' + m(s.Ac) + '.';
    t += ' Del período ' + s.ini + ' al ' + s.N + ' los pagos siguen un gradiente geométrico <strong>' + (s.up ? 'creciente' : 'decreciente') + ' de ' + dec(s.g * 100) + ' %</strong> por ' + u + ', con primer término ' + m(s.A1) + '.';
    if (s.sv) t += ' Al final se recibe un valor de salvamento de ' + m(s.sv) + '.';
    return t + '<br>El valor presente total equivalente es <strong>' + m(r.P) + '</strong> y el valor futuro, <strong>' + m(r.F) + '</strong>. Equivale a pagar una cuota fija de <strong>' + m(r.Aeq) + '</strong> por ' + u + ' durante ' + s.N + ' ' + up + '.';
  }
  let t = 'Se comparan <strong>' + s.n + ' ' + up + '</strong> de ingresos y egresos, ' + tasa + '. Los ingresos empiezan en ' + m(s.iA) + ' y siguen un gradiente geométrico <strong>' + (s.iup ? 'creciente' : 'decreciente') + ' de ' + dec(s.ig * 100) + ' %</strong> por ' + u + '.';
  if (s.et === 'geo') t += ' Los egresos empiezan en ' + m(s.eA) + ' con un gradiente geométrico ' + (s.eup ? 'creciente' : 'decreciente') + ' de ' + dec(s.eg * 100) + ' %.';
  else if (s.et === 'const') t += ' Los egresos son constantes de ' + m(s.eA) + ' por ' + u + '.';
  else t += ' Los egresos empiezan en ' + m(s.eA) + ' y cambian ' + m(s.G) + ' cada ' + u + ' (gradiente aritmético).';
  return t + '<br>El valor futuro de los ingresos es <strong>' + m(r.FI) + '</strong> y el de los egresos, <strong>' + m(r.FE) + '</strong>. La diferencia es <strong>' + m(r.D) + '</strong> en el período ' + s.n + ', que equivale a <strong>' + m(r.Dp) + '</strong> en el presente.';
}

function datos(c) {
  const { s, meta, U } = c, m = x => U.money(meta, x), dec = U.dec, u = U.uS(meta), up = U.uP(meta);
  const tg = (u_, g) => (u_ ? 'Creciente' : 'Decreciente') + ', g = ' + dec(g * 100) + ' % por ' + u;
  let rows;
  if (s.tipo === 'comb') {
    rows = [['Tipo de problema', 'Combinado: inversión, pagos iguales y gradiente'], ['Inversión inicial (período 0)', m(s.I0)]];
    if (s.Ac) rows.push(['Pagos iguales (períodos 1 a ' + (s.ini - 1) + ')', m(s.Ac)]);
    rows.push(['El gradiente empieza en el período', String(s.ini)], ['Último período N', s.N + ' ' + up], ['Primer término del gradiente A₁', m(s.A1)], ['Tipo de gradiente', tg(s.up, s.g)]);
    if (s.sv) rows.push(['Valor de salvamento (período ' + s.N + ')', m(s.sv)]);
  } else {
    rows = [['Tipo de problema', 'Ingresos vs egresos'], ['Número de períodos n', s.n + ' ' + up], ['Ingreso inicial A₁', m(s.iA)], ['Ingresos', tg(s.iup, s.ig)],
      ['Egresos', { geo: 'Gradiente geométrico', const: 'Constantes', arit: 'Gradiente aritmético' }[s.et]], ['Egreso inicial', m(s.eA)]];
    if (s.et === 'geo') rows.push(['Gradiente de los egresos', tg(s.eup, s.eg)]);
    if (s.et === 'arit') rows.push(['Aumento fijo G por ' + u, m(s.G)]);
  }
  rows.push(['Tasa de interés i', dec(s.i * 100) + ' % por ' + u], ['Pagos', 'Al final de cada período']);
  return '<table class="kv"><tbody>' + rows.map(a => '<tr><th>' + a[0] + '</th><td>' + U.esc(a[1]).replace(/&amp;nbsp;/g, ' ') + '</td></tr>').join('') + '</tbody></table>';
}

/* ----- diagrama de flujo de efectivo ----- */
function diagrama(c) {
  const { s, r, meta, U } = c, C = U.C, F = r.filas, N = r.N, comb = s.tipo === 'comb';
  const W = 700, H = 260, x0 = 50, x1 = 590;
  const xs = t => x0 + (t / N) * (x1 - x0);
  const hasUp = F.some(f => f.ing > 0), y0 = hasUp ? 128 : 66;
  const mx = Math.max(1, ...F.map(f => Math.max(f.ing, f.egr))), len = x => 22 + 62 * x / mx;
  const T = (x, y, t, a, ex) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || 'middle') + '" font-size="12" fill="' + C.ink + '" ' + (ex || '') + '>' + t + '</text>';
  let o = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagrama de flujo de efectivo" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;max-width:760px">';
  o += '<line x1="' + (x0 - 14) + '" y1="' + y0 + '" x2="' + (x1 + 24) + '" y2="' + y0 + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
  const step = N <= 16 ? 1 : Math.ceil(N / 12);
  for (let t = 0; t <= N; t++) if (t % step === 0 || t === N) {
    o += '<line x1="' + xs(t) + '" y1="' + (y0 - 4) + '" x2="' + xs(t) + '" y2="' + (y0 + 4) + '" stroke="' + C.ink + '"/>' + T(xs(t), H - 6, t, 'middle', 'fill-opacity=".75"');
  }
  o += T(x1 + 28, y0 + 4, U.uP(meta), 'start', 'fill-opacity=".7"');
  const dn = (x, l) => '<line x1="' + x + '" y1="' + y0 + '" x2="' + x + '" y2="' + (y0 + l - 6) + '" stroke="' + C.teal + '" stroke-width="2"/><polygon points="' + (x - 4.5) + ',' + (y0 + l - 7) + ' ' + (x + 4.5) + ',' + (y0 + l - 7) + ' ' + x + ',' + (y0 + l) + '" fill="' + C.teal + '"/>';
  const upA = (x, l) => '<line x1="' + x + '" y1="' + y0 + '" x2="' + x + '" y2="' + (y0 - l + 6) + '" stroke="' + C.navy + '" stroke-width="2"/><polygon points="' + (x - 4.5) + ',' + (y0 - l + 7) + ' ' + (x + 4.5) + ',' + (y0 - l + 7) + ' ' + x + ',' + (y0 - l) + '" fill="' + C.navy + '"/>';
  const many = F.length > 14;
  F.forEach((f, idx) => {
    const x = xs(f.t), lab = !many || idx === 0 || idx === F.length - 1 || f.t === 0;
    if (f.egr > 0) { o += dn(x, len(f.egr)); if (lab) o += T(x, y0 + len(f.egr) + 14, U.short(f.egr), 'middle', 'font-weight="700"'); }
    if (f.ing > 0) { o += upA(x, len(f.ing)); if (lab) o += T(x, y0 - len(f.ing) - 6, U.short(f.ing), 'middle', 'font-weight="700"'); }
  });
  const leg = (x, col, txt) => '<rect x="' + x + '" y="4" width="10" height="10" fill="' + col + '"/><text x="' + (x + 14) + '" y="13" font-size="11" fill="' + C.ink + '">' + txt + '</text>';
  o += leg(W - 210, C.teal, comb ? 'Pagos' : 'Egresos');
  if (hasUp) o += leg(W - 120, C.navy, comb ? 'Salvamento' : 'Ingresos');
  return o + '</svg>';
}

/* ----- gráficas ----- */
function barras(c) {
  const { s, r, meta, U } = c, C = U.C, F = r.filas, N = r.N, comb = s.tipo === 'comb';
  const W = 700, H = 320, L = 78, R = 18, Tp = 26, B = 50, pw_ = W - L - R, ph = H - Tp - B;
  const sc = U.niceScale(Math.max(...F.map(f => Math.max(f.ing, f.egr))));
  const y = v => Tp + ph - (v / sc.max) * ph;
  const slot = pw_ / (N + 1), bw = Math.min(26, slot * 0.4), lab = Math.ceil((N + 1) / 14), conRot = N + 1 <= 12;
  let o = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Flujos por período" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">';
  for (let v = 0; v <= sc.max + 1e-9; v += sc.step) o += '<line x1="' + L + '" y1="' + y(v) + '" x2="' + (W - R) + '" y2="' + y(v) + '" stroke="' + C.line + '"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="' + C.grey + '">' + U.short(v) + '</text>';
  const bar = (cx, v, col) => { let b = '<rect x="' + (cx - bw / 2) + '" y="' + y(v) + '" width="' + bw + '" height="' + (Tp + ph - y(v)) + '" fill="' + col + '" rx="2"/>'; if (conRot) b += '<text x="' + cx + '" y="' + (y(v) - 6) + '" text-anchor="middle" font-size="11" font-weight="600" fill="' + C.ink + '">' + U.short(v) + '</text>'; return b; };
  F.forEach(f => {
    const cx = L + slot * f.t + slot / 2;
    if (f.egr > 0) o += bar(cx - (f.ing > 0 ? bw / 2 : 0), f.egr, comb ? (f.t === 0 ? C.navy : f.t < s.ini ? C.grey : C.teal) : C.amber);
    if (f.ing > 0) o += bar(cx + (f.egr > 0 ? bw / 2 : 0), f.ing, comb ? C.amber : C.teal);
  });
  for (let t = 0; t <= N; t++) if (t % lab === 0 || t === N) o += '<text x="' + (L + slot * t + slot / 2) + '" y="' + (H - B + 16) + '" text-anchor="middle" font-size="11" fill="' + C.ink + '">' + t + '</text>';
  o += '<line x1="' + L + '" y1="' + (Tp + ph) + '" x2="' + (W - R) + '" y2="' + (Tp + ph) + '" stroke="' + C.ink + '"/>';
  o += '<text x="' + (L + pw_ / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="' + C.grey + '">' + U.cap(U.uS(meta)) + '</text>';
  o += '<text transform="translate(14 ' + (Tp + ph / 2) + ') rotate(-90)" text-anchor="middle" font-size="12" fill="' + C.grey + '">Flujo (' + U.esc(meta.cur) + ')</text>';
  const leg = (x, col, txt) => '<rect x="' + x + '" y="4" width="10" height="10" fill="' + col + '"/><text x="' + (x + 14) + '" y="13" font-size="11" fill="' + C.ink + '">' + txt + '</text>';
  if (comb) { let x = W - 330; if (s.I0) { o += leg(x, C.navy, 'Inversión'); x += 82; } if (s.Ac && r.k > 0) { o += leg(x, C.grey, 'Pagos iguales'); x += 100; } o += leg(x, C.teal, 'Gradiente'); if (s.sv) o += leg(W - 90, C.amber, 'Salvamento'); }
  else o += leg(W - 190, C.teal, 'Ingresos') + leg(W - 100, C.amber, 'Egresos');
  return o + '</svg>';
}

function filasTabla(c) {
  const { s, r } = c, i = s.i, N = r.N, comb = s.tipo === 'comb'; let acc = 0;
  return r.filas.map(f => {
    const a = comb ? f.egr : f.ing, b = comb ? f.ing : f.egr, neto = a - b;
    const fac = Math.pow(1 + i, -f.t), vp = neto * fac, vf = neto * Math.pow(1 + i, N - f.t); acc += vp;
    return { t: f.t, a, b, neto, fac, vp, vf, acc };
  });
}
function acumulado(c) {
  const { s, r, meta, U } = c, C = U.C, rows = filasTabla(c), N = r.N, comb = s.tipo === 'comb';
  const mapa = {}; rows.forEach(w => { mapa[w.t] = w.vp; });
  const pts = []; let acc = 0; for (let t = 0; t <= N; t++) { acc += mapa[t] || 0; pts.push({ t, v: acc }); }
  const lo = Math.min(0, ...pts.map(p => p.v)), hi = Math.max(0, ...pts.map(p => p.v));
  const st = U.niceScale(hi - lo || 1).step, tl = Math.floor(lo / st - 1e-9) * st, th = Math.max(Math.ceil(hi / st - 1e-9) * st, tl + st);
  const W = 700, H = 320, L = 78, R = 34, Tp = 26, B = 50, pw_ = W - L - R, ph = H - Tp - B;
  const X = t => L + (t / Math.max(N, 1)) * pw_, Y = v => Tp + ph - ((v - tl) / (th - tl)) * ph;
  let o = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Valor presente acumulado" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">';
  for (let v = tl; v <= th + 1e-9; v += st) o += '<line x1="' + L + '" y1="' + Y(v) + '" x2="' + (W - R) + '" y2="' + Y(v) + '" stroke="' + C.line + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="' + C.grey + '">' + U.short(v) + '</text>';
  const line = pts.map(p => X(p.t) + ',' + Y(p.v)).join(' ');
  o += '<polygon points="' + X(0) + ',' + Y(0) + ' ' + line + ' ' + X(N) + ',' + Y(0) + '" fill="' + C.teal + '" fill-opacity=".12"/>';
  o += '<polyline points="' + line + '" fill="none" stroke="' + C.teal + '" stroke-width="2.5" stroke-linejoin="round"/>';
  const lab = Math.ceil((N + 1) / 14);
  pts.forEach(p => { if (N <= 60) o += '<circle cx="' + X(p.t) + '" cy="' + Y(p.v) + '" r="3.5" fill="' + C.teal + '"/>'; if (p.t % lab === 0 || p.t === N) o += '<text x="' + X(p.t) + '" y="' + (H - B + 16) + '" text-anchor="middle" font-size="11" fill="' + C.ink + '">' + p.t + '</text>'; });
  const last = pts[pts.length - 1];
  o += '<text x="' + (X(last.t) - 6) + '" y="' + (Y(last.v) - 10) + '" text-anchor="end" font-size="12" font-weight="700" fill="' + C.navy + '">' + U.esc(meta.cur) + ' ' + U.fmt(last.v) + '</text>';
  o += '<line x1="' + L + '" y1="' + Y(0) + '" x2="' + (W - R) + '" y2="' + Y(0) + '" stroke="' + C.ink + '"/>';
  o += '<text x="' + (L + pw_ / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="' + C.grey + '">' + U.cap(U.uS(meta)) + '</text>';
  o += '<text transform="translate(14 ' + (Tp + ph / 2) + ') rotate(-90)" text-anchor="middle" font-size="12" fill="' + C.grey + '">' + (comb ? 'Costo' : 'Neto') + ' acumulado en valor presente (' + U.esc(meta.cur) + ')</text>';
  return o + '</svg>';
}

/* ----- tabla de flujos y CSV ----- */
const cabezas = s => s.tipo === 'comb' ? ['Pago', 'Salvamento', 'Costo neto'] : ['Ingresos', 'Egresos', 'Neto'];
function tabla(c) {
  const { s, r, meta, U } = c, rows = filasTabla(c), hd = cabezas(s), cur = U.esc(meta.cur); let sa = 0, sb = 0, sn = 0, sp = 0, sf = 0;
  let h = '<div class="tw"><table><thead><tr><th>' + U.cap(U.uS(meta)) + '</th><th>' + hd[0] + ' (' + cur + ')</th><th>' + hd[1] + ' (' + cur + ')</th><th>' + hd[2] + '</th><th>Factor (1+i)<sup>−t</sup></th><th>Valor presente</th><th>Valor futuro (período ' + r.N + ')</th><th>V. presente acumulado</th></tr></thead><tbody>';
  rows.forEach(w => { sa += w.a; sb += w.b; sn += w.neto; sp += w.vp; sf += w.vf;
    h += '<tr><td>' + w.t + '</td><td>' + U.fmt(w.a) + '</td><td>' + U.fmt(w.b) + '</td><td>' + U.fmt(w.neto) + '</td><td>' + U.fmt(w.fac, 5) + '</td><td>' + U.fmt(w.vp) + '</td><td>' + U.fmt(w.vf) + '</td><td>' + U.fmt(w.acc) + '</td></tr>'; });
  h += '</tbody><tfoot><tr><td>Σ</td><td>' + U.fmt(sa) + '</td><td>' + U.fmt(sb) + '</td><td>' + U.fmt(sn) + '</td><td></td><td>' + U.fmt(sp) + '</td><td>' + U.fmt(sf) + '</td><td></td></tr></tfoot></table></div>';
  const P = s.tipo === 'comb' ? r.P : r.Dp, F = s.tipo === 'comb' ? r.F : r.D;
  return h + '<p class="note">La suma de los valores presentes y futuros debe coincidir con los del resultado (' + U.fmt(P) + ' y ' + U.fmt(F) + ').</p>';
}
function csv(c) {
  const { s, r } = c, hd = cabezas(s), n = x => String(x.toFixed(6)).replace('.', ',');
  let t = 'Periodo;' + hd.join(';') + ';Factor;Valor presente;Valor futuro;VP acumulado\r\n';
  filasTabla(c).forEach(w => { t += [w.t, n(w.a), n(w.b), n(w.neto), n(w.fac), n(w.vp), n(w.vf), n(w.acc)].join(';') + '\r\n'; });
  return t;
}

/* ----- procedimiento paso a paso ----- */
const caso = (up, i, gg) => near(i, gg) ? 'i = g' : (up ? 'i ≠ g · G.G.C.' : 'i ≠ g · G.G.D.');
// Fórmula del gradiente geométrico (kind 'P' o 'F'), simbólica (rep=false) o con números (rep=true).
function geo(U, kind, up, i, g, n, txtA, rep) {
  const { fr, br, pw, dec } = U, gg = up ? g : -g, sg = up ? '−' : '+', gm = up ? '(1+g)' : '(1−g)', dn = dec(i) + ' ' + sg + ' ' + dec(g);
  if (kind === 'P') {
    if (near(i, gg)) return rep ? fr(n + ' · ' + txtA, '1 + ' + dec(i)) : fr('n · A₁', '1 + i');
    return rep ? txtA + ' ' + br(fr('1 − ' + pw(dec(1 + gg), n) + ' ' + pw(dec(1 + i), '−' + n), dn)) : 'A₁ ' + br(fr('1 − ' + gm + '<sup>n</sup> (1+i)<sup>−n</sup>', 'i ' + sg + ' g'));
  }
  if (near(i, gg)) return rep ? txtA + ' · ' + n + ' · ' + pw(dec(1 + i), n - 1) : 'n · A₁ · (1+i)<sup>n−1</sup>';
  return rep ? txtA + ' ' + br(fr(pw(dec(1 + i), n) + ' − ' + pw(dec(1 + gg), n), dn)) : 'A₁ ' + br(fr('(1+i)<sup>n</sup> − ' + gm + '<sup>n</sup>', 'i ' + sg + ' g'));
}
const res = (cur, l, v) => '<div class="res"><span class="l">' + l + '</span><span class="v">' + cur + ' ' + v + '</span></div>';

function procComb(c, withDiagram) {
  const { s, r, meta, U } = c, { fr, br, pw, dec, fmt, esc } = U, cur = esc(meta.cur), i = s.i, k = r.k, n = r.n, N = s.N, gg = r.gg;
  const conIg = k > 0 && s.Ac > 0;
  let h = '<div class="step"><div class="t">Datos</div><div class="data">';
  if (s.I0) h += '<span>I₀ = ' + fmt(s.I0) + ' ' + cur + '</span>';
  if (conIg) h += '<span>A = ' + fmt(s.Ac) + ' ' + cur + ' (pagos iguales, k = ' + k + ')</span>';
  h += '<span>A₁ = ' + fmt(s.A1) + ' ' + cur + '</span><span>g = ' + dec(s.g * 100) + ' % ' + (s.up ? '(creciente)' : '(decreciente)') + '</span><span>i = ' + dec(i * 100) + ' %</span>';
  h += '<span>gradiente: períodos ' + s.ini + ' a ' + N + ' → n = N − s + 1 = ' + n + '</span>';
  if (s.sv) h += '<span>S = ' + fmt(s.sv) + ' ' + cur + ' (período ' + N + ')</span>';
  h += '</div></div>';
  if (withDiagram) h += '<div class="step"><div class="t">Diagrama de flujo</div><div class="diagram">' + diagrama(c) + '</div></div>';
  h += '<div class="step"><div class="t">1° Comparar g con i</div><div class="math">g = ' + dec(s.g * 100) + ' % ' + (near(i, gg) ? '=' : '≠') + ' i = ' + dec(i * 100) + ' % &nbsp;<span class="badge">' + caso(s.up, i, gg) + '</span></div></div>';

  h += '<div class="step"><div class="t">2° Fórmulas</div>';
  if (conIg) h += '<div class="math">P<sub>iguales</sub> = A ' + br(fr('1 − (1+i)<sup>−k</sup>', 'i')) + '</div>';
  h += '<div class="math">P<sub>gradiente</sub> (en el período ' + k + ') = ' + geo(U, 'P', s.up, i, s.g, n, 'A₁', false) + '</div>';
  if (k > 0) h += '<div class="math">P<sub>gradiente</sub> (en el período 0) = ' + fr('P<sub>gradiente</sub>', '(1+i)<sup>k</sup>') + '</div>';
  if (s.sv) h += '<div class="math">VP<sub>salvamento</sub> = ' + fr('S', '(1+i)<sup>N</sup>') + '</div>';
  h += '<div class="math">P = I₀ + P<sub>iguales</sub> + P<sub>gradiente</sub>' + (s.sv ? ' − VP<sub>salvamento</sub>' : '') + ' &nbsp;·&nbsp; F = P (1+i)<sup>N</sup></div></div>';

  h += '<div class="step"><div class="t">3° Reemplazo</div>';
  if (conIg) h += '<div class="math">P<sub>iguales</sub> = ' + fmt(s.Ac) + ' ' + br(fr('1 − ' + pw(dec(1 + i), '−' + k), dec(i))) + ' = ' + fmt(r.Pc) + '</div>';
  h += '<div class="math">P<sub>gradiente</sub> (período ' + k + ') = ' + geo(U, 'P', s.up, i, s.g, n, fmt(s.A1), true) + ' = ' + fmt(s.A1) + ' (' + fmt(r.fp, 5) + ') = ' + fmt(r.Pg0) + '</div>';
  if (k > 0) h += '<div class="math">P<sub>gradiente</sub> (período 0) = ' + fr(fmt(r.Pg0), pw(dec(1 + i), k)) + ' = ' + fmt(r.Pg) + '</div>';
  if (s.sv) h += '<div class="math">VP<sub>salvamento</sub> = ' + fr(fmt(s.sv), pw(dec(1 + i), N)) + ' = ' + fmt(r.Psv) + '</div>';
  h += '<div class="math">P = ' + fmt(s.I0) + ' + ' + fmt(r.Pc) + ' + ' + fmt(r.Pg) + (s.sv ? ' − ' + fmt(r.Psv) : '') + ' = ' + fmt(r.P) + '</div>';
  h += '<div class="math">F = ' + fmt(r.P) + ' ' + pw(dec(1 + i), N) + ' = ' + fmt(r.F) + '</div></div>';

  h += '<div class="step"><div class="t">Resultado</div>' + res(cur, 'Valor presente total P', fmt(r.P)) + res(cur, 'Valor futuro total F', fmt(r.F)) + res(cur, 'Anualidad uniforme equivalente A (por ' + U.uS(meta) + ')', fmt(r.Aeq));
  h += '<p class="note">A = P · ' + fr('i', '1 − (1+i)<sup>−N</sup>') + ' = ' + fmt(r.P) + ' · ' + fr(dec(i), '1 − ' + pw(dec(1 + i), '−' + N)) + ' = ' + fmt(r.Aeq) + '. Es la cuota fija en los períodos 1 a N que equivale a todo el proyecto.</p></div>';
  return h;
}

function procCmp(c, withDiagram) {
  const { s, r, meta, U } = c, { fr, br, pw, dec, fmt, esc } = U, cur = esc(meta.cur), i = s.i, n = s.n;
  const ggI = s.iup ? s.ig : -s.ig, ggE = s.eup ? s.eg : -s.eg, ci = pw(dec(1 + i), n);
  let h = '<div class="step"><div class="t">Datos</div><div class="data">';
  h += '<span>n = ' + n + '</span><span>i = ' + dec(i * 100) + ' %</span><span>Ingresos: A₁ = ' + fmt(s.iA) + ' ' + cur + ', g = ' + dec(s.ig * 100) + ' % ' + (s.iup ? '(creciente)' : '(decreciente)') + '</span>';
  if (s.et === 'geo') h += '<span>Egresos: A₁ = ' + fmt(s.eA) + ' ' + cur + ', g = ' + dec(s.eg * 100) + ' % ' + (s.eup ? '(creciente)' : '(decreciente)') + '</span>';
  if (s.et === 'const') h += '<span>Egresos constantes: A = ' + fmt(s.eA) + ' ' + cur + '</span>';
  if (s.et === 'arit') h += '<span>Egresos: A = ' + fmt(s.eA) + ' ' + cur + ', G = ' + fmt(s.G) + ' ' + cur + ' por ' + U.uS(meta) + '</span>';
  h += '</div></div>';
  if (withDiagram) h += '<div class="step"><div class="t">Diagrama de flujo</div><div class="diagram">' + diagrama(c) + '</div></div>';
  h += '<div class="step"><div class="t">1° Valor futuro de los ingresos</div><div class="math">g = ' + dec(s.ig * 100) + ' % ' + (near(i, ggI) ? '=' : '≠') + ' i = ' + dec(i * 100) + ' % &nbsp;<span class="badge">' + caso(s.iup, i, ggI) + '</span></div>';
  h += '<div class="math">F<sub>I</sub> = ' + geo(U, 'F', s.iup, i, s.ig, n, 'A₁', false) + '</div>';
  h += '<div class="math">F<sub>I</sub> = ' + geo(U, 'F', s.iup, i, s.ig, n, fmt(s.iA), true) + ' = ' + fmt(s.iA) + ' (' + fmt(r.ffI, 5) + ') = ' + fmt(r.FI) + '</div></div>';
  h += '<div class="step"><div class="t">2° Valor futuro de los egresos</div>';
  if (s.et === 'geo') {
    h += '<div class="math">g = ' + dec(s.eg * 100) + ' % ' + (near(i, ggE) ? '=' : '≠') + ' i = ' + dec(i * 100) + ' % &nbsp;<span class="badge">' + caso(s.eup, i, ggE) + '</span></div>';
    h += '<div class="math">F<sub>E</sub> = ' + geo(U, 'F', s.eup, i, s.eg, n, fmt(s.eA), true) + ' = ' + fmt(s.eA) + ' (' + fmt(r.ffE, 5) + ') = ' + fmt(r.FE) + '</div>';
  } else {
    h += '<div class="math">F<sub>E</sub> = A ' + br(fr('(1+i)<sup>n</sup> − 1', 'i')) + (s.et === 'arit' ? ' + ' + fr('G', 'i') + ' ' + br(fr('(1+i)<sup>n</sup> − 1', 'i') + ' − n') : '') + '</div>';
    h += '<div class="math">F<sub>E</sub> = ' + fmt(s.eA) + ' ' + br(fr(ci + ' − 1', dec(i))) + (s.et === 'arit' ? ' + ' + fr(fmt(s.G), dec(i)) + ' ' + br(fr(ci + ' − 1', dec(i)) + ' − ' + n) : '') + ' = ' + fmt(r.FE) + '</div>';
  }
  h += '</div>';
  h += '<div class="step"><div class="t">3° Diferencia</div><div class="math">F = F<sub>I</sub> − F<sub>E</sub> = ' + fmt(r.FI) + ' − ' + fmt(r.FE) + ' = ' + fmt(r.D) + '</div>';
  h += '<div class="math">P = ' + fr('F', '(1+i)<sup>n</sup>') + ' = ' + fr(fmt(r.D), ci) + ' = ' + fmt(r.Dp) + '</div></div>';
  h += '<div class="step"><div class="t">Resultado</div>' + res(cur, 'Valor futuro de los ingresos F<sub>I</sub>', fmt(r.FI)) + res(cur, 'Valor futuro de los egresos F<sub>E</sub>', fmt(r.FE)) + res(cur, 'Diferencia F<sub>I</sub> − F<sub>E</sub>', fmt(r.D)) + res(cur, 'Diferencia en el presente', fmt(r.Dp)) + '</div>';
  return h;
}

window.GGAvanzado = { leer, calcular, vistas };
})();
