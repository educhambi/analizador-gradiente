/* =====================================================================
   FÓRMULAS (solo matemática, sin pantalla ni DOM)
   Se usa desde el navegador (window.GGF) y desde Node (tests/pruebas.js).

   1. factors() y calc()   motor del MODO SIMPLE (es el original de app.js, sin cambios)
   2. resolverN()          despeja el número de períodos n (modo simple)
   3. combinado()          inversión inicial + pagos iguales + gradiente + salvamento (modo avanzado)
   4. comparacion()        ingresos vs egresos (modo avanzado)

   Convención: "gg" es g con signo (creciente +, decreciente −).
   ===================================================================== */
(function (root) {
'use strict';
const eq = (i, g) => Math.abs(i - g) < 1e-10;

/* ---------- 1. Motor del modo simple (original) ---------- */
function factors(i,g,m,up){
  if(up && Math.abs(i-g)<1e-12) return {eq:true,Fp:m/(1+i),Ff:m*Math.pow(1+i,m-1)};
  const gg = up ? g : -g, d = i-gg;
  return {eq:false,gg,d,
    Fp:(1-Math.pow(1+gg,m)*Math.pow(1+i,-m))/d,
    Ff:(Math.pow(1+i,m)-Math.pow(1+gg,m))/d};
}

function calc(s){
  const {up,mode,amt,g,i,n,k,i0,sv,hoy}=s;
  const gg=up?g:-g, m=n-k;
  const f=factors(i,g,m,up);
  const sh=hoy?(1+i):1;
  const partsP=A=>{ const Cc=k>0?A*(1+gg):A; const Pu=k>0?A*(1-Math.pow(1+i,-k))/i:0; const Pg=Cc*f.Fp*Math.pow(1+i,-k); return {C:Cc,Pu,Pg}; };
  const partsF=A=>{ const Cc=k>0?A*(1+gg):A; const Fu=k>0?A*(Math.pow(1+i,k)-1)/i*Math.pow(1+i,m):0; const Fg=Cc*f.Ff; return {C:Cc,Fu,Fg}; };
  const q=partsP(1);
  const K=sh*(q.Pu+q.Pg);
  const v=Math.pow(1+i,-n), sP=sv*v;
  let A,PT,FT,Pser;
  if(mode==='A'){ A=amt; const p=partsP(A); Pser=sh*(p.Pu+p.Pg); PT=i0+Pser-sP; FT=PT*Math.pow(1+i,n); }
  else if(mode==='P'){ PT=amt; Pser=PT-i0+sP; A=Pser/K; FT=PT*Math.pow(1+i,n); }
  else { FT=amt; PT=FT*v; Pser=PT-i0+sP; A=Pser/K; }
  const pP=partsP(A), pF=partsF(A);
  const Fser=sh*(pF.Fu+pF.Fg);
  const Aeq=PT*i/(1-Math.pow(1+i,-n));
  const pays=[];
  for(let j=1;j<=n;j++){
    const x=j<=k?A:(k>0?A*Math.pow(1+gg,j-k):A*Math.pow(1+gg,j-1));
    pays.push({j,t:hoy?j-1:j,x});
  }
  return {f,gg,m,sh,K,v,sP,A,PT,FT,Pser,Fser,pP,pF,Aeq,pays,
    Ku:q.Pu, Kg:q.Pg};
}

/* ---------- utilidades comunes (g con signo) ---------- */
const aeq = (P, i, n) => P * i / (1 - Math.pow(1 + i, -n));
const fP = (i, g, n) => eq(i, g) ? n / (1 + i) : (1 - Math.pow((1 + g) / (1 + i), n)) / (i - g);
const fF = (i, g, n) => eq(i, g) ? n * Math.pow(1 + i, n - 1) : (Math.pow(1 + i, n) - Math.pow(1 + g, n)) / (i - g);

/* ---------- 2. Hallar n (modo simple) ----------
   o = { base:'P'|'F', i, gg, A, target, hoy }
   Con P se despeja con logaritmos; con F no hay despeje directo y se usa bisección. */
function resolverN(o) {
  const { base, i, gg, A, target, hoy } = o, tg = target / (hoy ? 1 + i : 1);
  let n;
  if (base === 'P') {
    if (eq(i, gg)) n = tg * (1 + i) / A;
    else {
      const x = 1 - tg * (i - gg) / A;
      if (x <= 0) return { error: 'Con esos datos el valor presente no se alcanza con ningún número de pagos. Revisa A₁ y P.' };
      n = Math.log(x) / Math.log((1 + gg) / (1 + i));
    }
  } else {
    const f = x => A * fF(i, gg, x);
    let hi = 1; while (f(hi) < tg && hi < 1e4) hi *= 2;
    if (f(hi) < tg) return { error: 'No se encontró un número de pagos que alcance ese valor futuro. Revisa los datos.' };
    let lo = 0; for (let j = 0; j < 200; j++) { const m = (lo + hi) / 2; f(m) < tg ? lo = m : hi = m; }
    n = (lo + hi) / 2;
  }
  if (!isFinite(n) || n <= 0) return { error: 'No se pudo calcular n con esos datos.' };
  return { exacto: n, n: Math.max(1, Math.ceil(n - 1e-9)) };
}

/* ---------- 3. Combinado (modo avanzado) ----------
   o = { i, gg, I0, Ac, ini, N, A1, sv }
   Período 0: inversión I0.  Períodos 1 a ini-1: pago constante Ac.
   Períodos ini a N: gradiente que empieza en A1.  Período N: se recibe el salvamento sv. */
function combinado(o) {
  const { i, gg, I0, Ac, ini, N, A1, sv } = o;
  const k = ini - 1, n = N - ini + 1;
  const fp = fP(i, gg, n), Pg0 = A1 * fp, Pg = Pg0 / Math.pow(1 + i, k);
  const Pc = (k > 0 && Ac > 0) ? Ac * (1 - Math.pow(1 + i, -k)) / i : 0;
  const Psv = sv / Math.pow(1 + i, N);
  const P = I0 + Pc + Pg - Psv, F = P * Math.pow(1 + i, N), Aeq = aeq(P, i, N);
  const filas = [];
  for (let t = 0; t <= N; t++) {
    const egr = t === 0 ? I0 : (t < ini ? Ac : A1 * Math.pow(1 + gg, t - ini));
    const ing = t === N ? sv : 0;
    if (egr > 0 || ing > 0) filas.push({ t, egr, ing });
  }
  return { tipo: 'comb', k, n, gg, fp, Pg0, Pg, Pc, Psv, P, F, Aeq, N, filas };
}

/* ---------- 4. Ingresos vs egresos (modo avanzado) ----------
   o = { i, n, iA, ggI, et:'geo'|'const'|'arit', eA, ggE, G }
   Ingresos: gradiente geométrico. Egresos: geométrico, constantes o aritmético (A + (j-1)·G). */
function comparacion(o) {
  const { i, n, iA, ggI, et, eA, ggE, G } = o;
  const q = Math.pow(1 + i, n), ffI = fF(i, ggI, n), FI = iA * ffI;
  let FE, egr, ffE = null, GG = 0;
  if (et === 'geo') { ffE = fF(i, ggE, n); FE = eA * ffE; egr = j => eA * Math.pow(1 + ggE, j - 1); }
  else {
    GG = et === 'arit' ? G : 0;
    FE = eA * (q - 1) / i + (GG ? GG / i * ((q - 1) / i - n) : 0);
    egr = j => eA + (j - 1) * GG;
  }
  const D = FI - FE, filas = [];
  for (let j = 1; j <= n; j++) filas.push({ t: j, ing: iA * Math.pow(1 + ggI, j - 1), egr: egr(j) });
  return { tipo: 'cmp', q, ffI, FI, ffE, FE, D, Dp: D / q, GG, n, N: n, filas };
}

const GGF = { eq, factors, calc, aeq, fP, fF, resolverN, combinado, comparacion };
if (typeof module !== 'undefined' && module.exports) module.exports = GGF;
root.GGF = GGF;
})(typeof window !== 'undefined' ? window : globalThis);
