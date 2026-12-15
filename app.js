/* Analizador de Gradiente Geométrico
   Sin dependencias ni base de datos. Todo se calcula en el navegador.
   El procedimiento queda en memoria (y en sessionStorage de la pestaña) hasta que se presione «Limpiar». */
'use strict';
(function () {

/* =====================  utilidades  ===================== */
const $ = id => document.getElementById(id);
const C = { navy:'#12304f', teal:'#0e7c86', amber:'#c98200', grey:'#8793a1', line:'#d8dee6', ink:'#1b2733', soft:'#eef2f6' };
const UNITS = { 'año':['año','años'], 'mes':['mes','meses'], 'trimestre':['trimestre','trimestres'], 'semestre':['semestre','semestres'] };
const STORE_KEY = 'gradiente_geometrico_sesion';
const state = { res: null };
/* grupos de botones de opción (radios) que se guardan y se limpian */
const GRUPOS = ['modo','dir','hallar','base','tim','avz','cdir','idir','edir'];

/* Lee un número escrito por una persona. Acepta: 1900 · 1 900 · 1.900 · 1.900,50 · 1,900.50 · 12,5 · 12.5
   Un punto con grupos de 3 cifras (130.000) se toma como separador de miles; si no, coma o punto son decimales.
   Rechaza texto raro como 1e3 o 0x10. */
function num(v){
  if(v==null) return NaN;
  v=String(v).trim().replace(/\s/g,'');
  if(v==='') return NaN;
  if(/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(v)) v=v.replace(/\./g,'').replace(',','.');      // 1.900,50 · 130.000
  else if(/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(v)) v=v.replace(/,/g,'');                       // 1,900.50
  else v=v.replace(',','.');
  return /^-?\d+(\.\d+)?$/.test(v)?Number(v):NaN;
}
function fmt(x,d=2){
  if(!isFinite(x)) return '—';
  const neg = x<0 && Math.abs(x)>=Math.pow(10,-d)/2;
  const s = Math.abs(x).toFixed(d); const parts = s.split('.');
  const a = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,' ');
  return (neg?'−':'')+a+(parts[1]?','+parts[1]:'');
}
function dec(x){ let s=x.toFixed(5); while(s.endsWith('0') && s.split('.')[1].length>2) s=s.slice(0,-1); return s.replace('.',','); }
function fr(a,b){ return '<span class="fr"><span>'+a+'</span><span>'+b+'</span></span>'; }
function br(inner){ return '<span class="br">[</span>'+inner+'<span class="br">]</span>'; }
function pw(base,e){ return '('+base+')<sup>'+e+'</sup>'; }
function esc(t){ return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function fechaLarga(iso){ if(!iso) return ''; const p=iso.split('-'); return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:iso; }
function money(meta,x,d=2){ return meta.cur+' '+fmt(x,d); }

/* =====================  motor de cálculo  ===================== */
/* El motor del modo simple (factors y calc) está en js/formulas.js, sin cambios. */
const { calc } = GGF;

/* =====================  lectura y validación  ===================== */
function val(name){ return document.querySelector('input[name="'+name+'"]:checked').value; }
function readMeta(unit){
  const g = id => $(id).value;
  return { empresa:g('empresa').trim(), proyecto:g('proyecto').trim(), analista:g('analista').trim(),
           fecha:g('fecha'), cur:(g('moneda').trim()||'$'), unit };
}
/* Devuelve {tipo, s, meta, raw} o {error, field}. tipo: 'simple' | 'comb' | 'cmp' */
function readForm(){
  const tipo = val('modo')==='simple' ? 'simple' : val('avz');
  if(tipo!=='simple'){
    const rd = GGAvanzado.leer(tipo, UI);
    if(rd.error) return rd;
    return { tipo, s:rd.s, meta:readMeta(rd.unit), raw:rd.raw };
  }
  const rd = readSimple();
  if(rd.error) return rd;
  return { tipo, s:rd.s, meta:readMeta($('unidad').value), raw:rd.raw };
}
/* Modo simple: se elige qué hallar (P, F, A₁ o n). El motor calc() siempre parte del primer pago
   (mode 'A') o de P / F conocidos; para hallar n se despeja primero n con GGF.resolverN. */
function readSimple(){
  const g = id => $(id).value, bad=(field,error)=>({error,field});
  const up=val('dir')==='cre', hallar=val('hallar'), base=val('base'), hoy=val('tim')==='hoy';
  const T = base==='P' ? 'el valor presente P' : 'el valor futuro F';
  const names={amt:hallar==='A'?T:'el primer pago A₁', amt2:T, g:'el gradiente g', i:'la tasa de interés i', n:'el número de pagos n'};
  const raw = { amt:num(g('amt')), amt2:num(g('amt2')), g:num(g('g')), i:num(g('i')), n:num(g('n')) };
  for(const key of ['amt','g','i'].concat(hallar==='n'?['amt2']:['n'])){
    if(!isFinite(raw[key])) return bad(key,'Revisa '+names[key]+': escribe un número válido.');
  }
  if(raw.amt<=0) return bad('amt','El dato conocido debe ser mayor que 0.');
  if(hallar==='n' && raw.amt2<=0) return bad('amt2','El valor conocido ('+T+') debe ser mayor que 0.');
  if(hallar!=='n' && (!Number.isInteger(raw.n)||raw.n<1||raw.n>600)) return bad('n','El número de pagos n debe ser un entero entre 1 y 600.');
  if(raw.i<=0) return bad('i','La tasa de interés i debe ser mayor que 0.');
  if(raw.g<0) return bad('g','Escribe g como número positivo. Para que la serie baje elige «Decreciente».');
  if(!up && raw.g>=100) return bad('g','En una serie decreciente g debe ser menor que 100 %.');
  const s = { up, hoy, g:raw.g/100, i:raw.i/100, k:0, i0:0, sv:0, foco:hallar };
  if(hallar==='n'){
    const rn = GGF.resolverN({ base, i:s.i, gg:up?s.g:-s.g, A:raw.amt, target:raw.amt2, hoy });
    if(rn.error) return bad('amt2',rn.error);
    if(rn.n>600) return bad('amt2','Se necesitarían más de 600 pagos. Revisa los datos.');
    Object.assign(s,{ mode:'A', amt:raw.amt, n:rn.n, nSolve:{ base, target:raw.amt2, exacto:rn.exacto } });
  } else {
    Object.assign(s,{ mode:hallar==='A'?base:'A', amt:raw.amt, n:raw.n });
  }
  return { s, raw:{ amt:g('amt'), amt2:g('amt2'), g:g('g'), i:g('i'), n:g('n') } };
}

/* =====================  textos y etiquetas  ===================== */
function uS(meta){ return UNITS[meta.unit][0]; }
function uP(meta){ return UNITS[meta.unit][1]; }
function cap(t){ return t.charAt(0).toUpperCase()+t.slice(1); }

/* =====================  diagrama de flujo (SVG)  ===================== */
function diagram(s,r,meta){
  const {n,k,i0,sv,mode,amt,hoy,up}=s, pays=r.pays;
  const W=700,H=250,x0=50,x1=590,y0=96;
  const xs=t=>x0+(t/n)*(x1-x0);
  const mx=Math.max(...pays.map(p=>p.x),i0,1);
  const len=x=>26+84*(x/mx);
  const T=(x,y,t,a,extra)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+(a||'middle')+'" font-size="12" fill="'+C.ink+'" '+(extra||'')+'>'+t+'</text>';
  let o='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Diagrama de flujo de la serie" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;max-width:760px">';
  o+='<line x1="'+(x0-14)+'" y1="'+y0+'" x2="'+(x1+24)+'" y2="'+y0+'" stroke="'+C.ink+'" stroke-width="1.5"/>';
  const step=n<=16?1:Math.ceil(n/12);
  for(let t=0;t<=n;t++){
    if(t%step===0||t===n){
      const edge=(t===0||t===n);
      o+='<line x1="'+xs(t)+'" y1="'+(y0-4)+'" x2="'+xs(t)+'" y2="'+(y0+4)+'" stroke="'+C.ink+'"/>';
      o+=T(xs(t)+(edge?10:0),y0-9,t,edge?'start':'middle');
    }
  }
  o+=T(x1+28,y0+4,uP(meta),'start','fill-opacity=".7"');
  const dn=(x,y2)=>'<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+(y2-6)+'" stroke="'+C.teal+'" stroke-width="2"/><polygon points="'+(x-4.5)+','+(y2-7)+' '+(x+4.5)+','+(y2-7)+' '+x+','+y2+'" fill="'+C.teal+'"/>';
  const upA=(x,y2)=>'<line x1="'+x+'" y1="'+y0+'" x2="'+x+'" y2="'+(y2+6)+'" stroke="'+C.navy+'" stroke-width="2"/><polygon points="'+(x-4.5)+','+(y2+7)+' '+(x+4.5)+','+(y2+7)+' '+x+','+y2+'" fill="'+C.navy+'"/>';
  const lb=(x,y,t,a)=>T(x,y,t,a,'font-weight="700"');
  pays.forEach(p=>{ o+=dn(xs(p.t),y0+len(p.x)); });
  const gm=up?'(1+g)':'(1−g)';
  const sym=j=>{
    if(k>0){ if(j<=k) return j===1?'A':''; return j===k+1?'A'+gm:(j===n?'A'+gm+'<tspan dy="-5" font-size="9">'+(n-k)+'</tspan>':''); }
    if(j===1) return 'A₁'; if(j===2) return 'A₁'+gm; if(j===n) return 'A₁'+gm+'<tspan dy="-5" font-size="9">'+(n-1)+'</tspan>'; return '';
  };
  pays.forEach(p=>{ const t=sym(p.j); if(t&&(n<=24||p.j<=2||p.j===n)) o+=lb(xs(p.t),y0+len(p.x)+17,t); });
  if(i0){ const xx=xs(0)+(hoy?-12:0); o+=dn(xx,y0+len(i0)); o+=lb(xx,y0+len(i0)+17,'I₀'); }
  const xn=xs(n)+(sv?20:0);
  if(sv){ o+=upA(xs(n),y0-62); o+=lb(xs(n),y0-70,'S'); }
  const pl={A:'P = ?',P:'P = '+fmt(amt,0),F:'P'}[mode], fl={A:'F = ?',P:'F',F:'F = '+fmt(amt,0)}[mode];
  o+=upA(xs(0),y0-62); o+=lb(xs(0),y0-70,pl);
  o+=upA(xn,y0-62);   o+=lb(xn,y0-70,fl);
  if(k>0){
    const a=xs(hoy?0:1), b=xs(hoy?k-1:k);
    o+='<line x1="'+a+'" y1="'+(H-24)+'" x2="'+b+'" y2="'+(H-24)+'" stroke="'+C.grey+'" stroke-width="2"/>'+T((a+b)/2,H-8,k+' pagos iguales','middle','fill-opacity=".8"');
  }
  o+='</svg>';
  return o;
}

/* =====================  gráficas (SVG)  ===================== */
function niceScale(max){
  if(max<=0) return {max:1,step:0.2};
  const raw=max/5, p=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/p;
  let st=f<=1?1:f<=2?2:f<=5?5:10; st*=p;
  return {step:st,max:Math.ceil(max/st-1e-9)*st};
}
function short(x){ return fmt(Math.round(x),0); }

function chartBars(s,r,meta){
  const pays=r.pays, n=pays.length, k=s.k;
  const W=700,H=320,L=78,R=18,Tp=26,B=50, pw_=W-L-R, ph=H-Tp-B;
  const sc=niceScale(Math.max(...pays.map(p=>p.x)));
  const y=v=>Tp+ph-(v/sc.max)*ph;
  const slot=pw_/n, bw=Math.min(54,slot*0.64);
  let o='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Pagos por período" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">';
  for(let v=0;v<=sc.max+1e-9;v+=sc.step){
    o+='<line x1="'+L+'" y1="'+y(v)+'" x2="'+(W-R)+'" y2="'+y(v)+'" stroke="'+C.line+'"/><text x="'+(L-8)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="11" fill="'+C.grey+'">'+short(v)+'</text>';
  }
  const lab=Math.ceil(n/14);
  pays.forEach((p,idx)=>{
    const cx=L+slot*idx+slot/2, col=(p.j<=k)?C.grey:C.teal;
    o+='<rect x="'+(cx-bw/2)+'" y="'+y(p.x)+'" width="'+bw+'" height="'+(Tp+ph-y(p.x))+'" fill="'+col+'" rx="2"/>';
    if(n<=12) o+='<text x="'+cx+'" y="'+(y(p.x)-6)+'" text-anchor="middle" font-size="11" font-weight="600" fill="'+C.ink+'">'+short(p.x)+'</text>';
    if(idx%lab===0||idx===n-1) o+='<text x="'+cx+'" y="'+(H-B+16)+'" text-anchor="middle" font-size="11" fill="'+C.ink+'">'+p.t+'</text>';
  });
  o+='<line x1="'+L+'" y1="'+(Tp+ph)+'" x2="'+(W-R)+'" y2="'+(Tp+ph)+'" stroke="'+C.ink+'"/>';
  o+='<text x="'+(L+pw_/2)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="'+C.grey+'">'+cap(uS(meta))+' del pago</text>';
  o+='<text transform="translate(14 '+(Tp+ph/2)+') rotate(-90)" text-anchor="middle" font-size="12" fill="'+C.grey+'">Pago ('+esc(meta.cur)+')</text>';
  if(k>0){ o+='<rect x="'+(W-190)+'" y="4" width="10" height="10" fill="'+C.grey+'"/><text x="'+(W-176)+'" y="13" font-size="11" fill="'+C.ink+'">Pagos iguales</text><rect x="'+(W-92)+'" y="4" width="10" height="10" fill="'+C.teal+'"/><text x="'+(W-78)+'" y="13" font-size="11" fill="'+C.ink+'">Gradiente</text>'; }
  o+='</svg>';
  return o;
}

function chartCum(s,r,meta){
  const pays=r.pays, i=s.i, n=s.n;
  const pts=[]; let acc=0;
  pays.forEach(p=>{ acc+=p.x*Math.pow(1+i,-p.t); pts.push({t:p.t,v:acc}); });
  const W=700,H=320,L=78,R=34,Tp=26,B=50, pw_=W-L-R, ph=H-Tp-B;
  const sc=niceScale(Math.max(acc,1));
  const tmax=Math.max(...pays.map(p=>p.t)), tmin=Math.min(...pays.map(p=>p.t));
  const X=t=>L+((t-tmin)/Math.max(tmax-tmin,1))*pw_;
  const Y=v=>Tp+ph-(v/sc.max)*ph;
  let o='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Valor presente acumulado" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">';
  for(let v=0;v<=sc.max+1e-9;v+=sc.step){
    o+='<line x1="'+L+'" y1="'+Y(v)+'" x2="'+(W-R)+'" y2="'+Y(v)+'" stroke="'+C.line+'"/><text x="'+(L-8)+'" y="'+(Y(v)+4)+'" text-anchor="end" font-size="11" fill="'+C.grey+'">'+short(v)+'</text>';
  }
  const line=pts.map(p=>X(p.t)+','+Y(p.v)).join(' ');
  o+='<polygon points="'+X(pts[0].t)+','+(Tp+ph)+' '+line+' '+X(pts[pts.length-1].t)+','+(Tp+ph)+'" fill="'+C.teal+'" fill-opacity=".12"/>';
  o+='<polyline points="'+line+'" fill="none" stroke="'+C.teal+'" stroke-width="2.5" stroke-linejoin="round"/>';
  const lab=Math.ceil(pts.length/14);
  pts.forEach((p,idx)=>{
    o+='<circle cx="'+X(p.t)+'" cy="'+Y(p.v)+'" r="3.5" fill="'+C.teal+'"/>';
    if(idx%lab===0||idx===pts.length-1) o+='<text x="'+X(p.t)+'" y="'+(H-B+16)+'" text-anchor="middle" font-size="11" fill="'+C.ink+'">'+p.t+'</text>';
  });
  const last=pts[pts.length-1];
  o+='<text x="'+(X(last.t)-6)+'" y="'+(Y(last.v)-10)+'" text-anchor="end" font-size="12" font-weight="700" fill="'+C.navy+'">'+esc(meta.cur)+' '+fmt(last.v)+'</text>';
  o+='<line x1="'+L+'" y1="'+(Tp+ph)+'" x2="'+(W-R)+'" y2="'+(Tp+ph)+'" stroke="'+C.ink+'"/>';
  o+='<text x="'+(L+pw_/2)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="'+C.grey+'">'+cap(uS(meta))+'</text>';
  o+='<text transform="translate(14 '+(Tp+ph/2)+') rotate(-90)" text-anchor="middle" font-size="12" fill="'+C.grey+'">Valor presente acumulado ('+esc(meta.cur)+')</text>';
  o+='</svg>';
  return o;
}

/* =====================  tabla de flujos  ===================== */
function tableRows(s,r){
  const n=s.n,i=s.i; let acc=0;
  return r.pays.map(p=>{
    const fac=Math.pow(1+i,-p.t), pv=p.x*fac, fu=p.x*Math.pow(1+i,n-p.t); acc+=pv;
    return {t:p.t,x:p.x,fac,pv,fu,acc};
  });
}
function buildTable(s,r,meta){
  const rows=tableRows(s,r); let sx=0,sp=0,sf=0;
  let h='<div class="tw"><table><thead><tr><th>'+cap(uS(meta))+'</th><th>Pago ('+esc(meta.cur)+')</th><th>Factor (1+i)<sup>−t</sup></th><th>Valor presente</th><th>Valor futuro (período '+s.n+')</th><th>V. presente acumulado</th></tr></thead><tbody>';
  rows.forEach(w=>{ sx+=w.x;sp+=w.pv;sf+=w.fu;
    h+='<tr><td>'+w.t+'</td><td>'+fmt(w.x)+'</td><td>'+fmt(w.fac,5)+'</td><td>'+fmt(w.pv)+'</td><td>'+fmt(w.fu)+'</td><td>'+fmt(w.acc)+'</td></tr>'; });
  h+='</tbody><tfoot><tr><td>Σ</td><td>'+fmt(sx)+'</td><td></td><td>'+fmt(sp)+'</td><td>'+fmt(sf)+'</td><td></td></tr></tfoot></table></div>';
  h+='<p class="note">La suma de los valores presentes y futuros debe coincidir con los de la serie ('+fmt(r.Pser)+' y '+fmt(r.Fser)+').</p>';
  return h;
}

/* =====================  fórmulas del procedimiento  ===================== */
function geoP(Cs,s,r,rep){
  const {up,i,g}=s, f=r.f, m=r.m, sg=up?'−':'+';
  if(f.eq) return rep? fr(m+' · '+Cs,'1 + '+dec(i)) : fr('m · C','1 + i');
  const gm=up?'(1+g)':'(1−g)';
  if(!rep) return br(fr('1 − '+gm+'<sup>m</sup> (1+i)<sup>−m</sup>','i '+sg+' g'));
  return Cs+' '+br(fr('1 − '+pw(dec(1+r.gg),m)+' '+pw(dec(1+i),'−'+m),dec(i)+' '+sg+' '+dec(g)));
}
function geoF(Cs,s,r,rep){
  const {up,i,g}=s, f=r.f, m=r.m, sg=up?'−':'+';
  if(f.eq) return rep? Cs+' · '+m+' · '+pw(dec(1+i),m-1) : 'm · C · (1+i)<sup>m−1</sup>';
  const gm=up?'(1+g)':'(1−g)';
  if(!rep) return br(fr('(1+i)<sup>m</sup> − '+gm+'<sup>m</sup>','i '+sg+' g'));
  return Cs+' '+br(fr(pw(dec(1+i),m)+' − '+pw(dec(1+r.gg),m),dec(i)+' '+sg+' '+dec(g)));
}

function pasoN(s,meta){
  const nv=s.nSolve, i=s.i, gg=s.up?s.g:-s.g, sg=s.up?'−':'+', gm=s.up?'(1+g)':'(1−g)';
  const T=nv.base, tg=nv.target/(s.hoy?1+i:1);
  let h='<div class="step"><div class="t">Hallar n</div>';
  if(s.hoy) h+='<p class="note">Los pagos son al inicio de cada período, por eso se usa '+T+'/(1+i) = '+fmt(tg)+'.</p>';
  if(Math.abs(i-gg)<1e-10){
    h+='<div class="math">n = '+fr(T+' (1 + i)','A₁')+' = '+fr(fmt(tg)+' · '+dec(1+i),fmt(s.amt))+'</div>';
  } else if(T==='P'){
    h+='<div class="math">n = '+fr('ln '+br('1 − '+T+' (i '+sg+' g) / A₁'),'ln '+br(gm+' / (1+i)'))+'</div>';
    h+='<div class="math">n = '+fr('ln '+br('1 − '+fmt(tg)+' ('+dec(i)+' '+sg+' '+dec(s.g)+') / '+fmt(s.amt)),'ln '+br(dec(1+gg)+' / '+dec(1+i)))+'</div>';
  } else {
    h+='<p class="note">Con el valor futuro no se puede despejar n con una fórmula directa. Se prueba con distintos n (bisección) hasta que A₁ '+br(fr('(1+i)<sup>n</sup> − '+gm+'<sup>n</sup>','i '+sg+' g'))+' = F = '+fmt(tg)+'.</p>';
  }
  h+='<div class="math">n = '+fmt(nv.exacto,4)+' &nbsp;→&nbsp; se redondea hacia arriba: <span class="badge">n = '+s.n+' pagos</span></div></div>';
  return h;
}

function buildProcedure(s,r,meta,withDiagram){
  const {up,mode,hoy,g,i,n,k,i0,sv}=s;
  const {f,gg,m,A,PT,FT,Pser,Fser,pP,pF,Aeq}=r;
  const gP=g*100, iP=i*100;
  const caso=f.eq?'i = g':(up?'i ≠ g · G.G.C.':'i ≠ g · G.G.D.');
  const hasExtra=i0!==0||sv!==0, gseg=k>0, Asym=gseg?'A':'A₁', Csym=gseg?'C':'A₁';
  const shS=hoy?' (1+i)':'', sf=hoy?' '+pw(dec(1+i),'1'):'';
  let h='';
  if(hoy) h+='<p class="warn">Primer pago hoy: los pagos caen en los períodos 0 a '+(n-1)+'. Se multiplica por (1+i) lo calculado para pagos al final de cada período. El valor futuro queda en el período '+n+'.</p>';

  h+='<div class="step"><div class="t">Datos</div><div class="data">';
  if(mode==='A') h+='<span>'+Asym+' = '+fmt(A)+' '+esc(meta.cur)+'</span>';
  if(s.nSolve) h+='<span>'+s.nSolve.base+' = '+fmt(s.nSolve.target)+' '+esc(meta.cur)+'</span>';
  if(mode==='P') h+='<span>P = '+fmt(PT)+' '+esc(meta.cur)+'</span>';
  if(mode==='F') h+='<span>F = '+fmt(FT)+' '+esc(meta.cur)+'</span>';
  h+='<span>g = '+dec(gP)+' % '+(up?'(creciente)':'(decreciente)')+'</span><span>i = '+dec(iP)+' %</span><span>n = '+n+(s.nSolve?' (calculado)':'')+'</span>';
  if(gseg) h+='<span>k = '+k+' pagos iguales</span><span>m = n − k = '+m+'</span>';
  if(i0) h+='<span>I₀ = '+fmt(i0)+' '+esc(meta.cur)+'</span>';
  if(sv) h+='<span>S = '+fmt(sv)+' '+esc(meta.cur)+'</span>';
  h+='</div></div>';

  if(withDiagram) h+='<div class="step"><div class="t">Diagrama de flujo</div><div class="diagram">'+diagram(s,r,meta)+'</div></div>';

  if(s.nSolve) h+=pasoN(s,meta);
  h+='<div class="step"><div class="t">1° Comparar g con i</div><div class="math">g = '+dec(gP)+' % '+(f.eq?'=':'≠')+' i = '+dec(iP)+' % &nbsp;<span class="badge">'+caso+'</span></div></div>';

  let fP,fF;
  if(gseg){
    fP='P = ['+Asym+' '+br(fr('1 − (1+i)<sup>−k</sup>','i'))+' + '+(f.eq?'':Csym+' ')+geoP(Csym,s,r,false)+' (1+i)<sup>−k</sup>]'+shS;
    fF='F = ['+Asym+' '+br(fr('(1+i)<sup>k</sup> − 1','i'))+' (1+i)<sup>m</sup> + '+(f.eq?'':Csym+' ')+geoF(Csym,s,r,false)+']'+shS;
  } else {
    const sw=t=>t.replace(/<sup>m<\/sup>/g,'<sup>n</sup>').replace(/<sup>−m<\/sup>/g,'<sup>−n</sup>');
    fP='P = '+(f.eq?fr('n · A₁','1 + i'):'A₁ '+sw(geoP('A₁',s,r,false)))+shS;
    fF='F = '+(f.eq?'n · A₁ · (1+i)<sup>n−1</sup>':'A₁ '+sw(geoF('A₁',s,r,false)))+shS;
  }
  h+='<div class="step"><div class="t">2° Fórmulas</div>';
  if(gseg) h+='<p class="note">C = '+Asym+(up?'(1+g)':'(1−g)')+' es el primer pago con gradiente (período '+(k+1)+'); m = n − k.</p>';
  h+='<div class="math">'+fP+'</div><div class="math">'+fF+'</div></div>';

  h+='<div class="step"><div class="t">3° Reemplazo</div>';
  if(mode==='F') h+='<div class="math">P<sub>total</sub> = '+fr('F','(1+i)<sup>n</sup>')+' = '+fr(fmt(FT),pw(dec(1+i),n))+' = '+fmt(PT)+'</div>';
  if(mode!=='A' && hasExtra) h+='<div class="math">P<sub>serie</sub> = P<sub>total</sub> − I₀ + '+fr('S','(1+i)<sup>n</sup>')+' = '+fmt(PT)+' − '+fmt(i0)+' + '+fr(fmt(sv),pw(dec(1+i),n))+' = '+fmt(Pser)+'</div>';
  if(mode==='A'){
    if(gseg){
      h+='<div class="math">C = '+fmt(A)+' '+pw(dec(1+gg),'1')+' = '+fmt(pP.C)+'</div>';
      h+='<div class="math">P<sub>iguales</sub> = '+fmt(A)+' '+br(fr('1 − '+pw(dec(1+i),'−'+k),dec(i)))+' = '+fmt(pP.Pu)+'</div>';
      h+='<div class="math">P<sub>gradiente</sub> = '+geoP(fmt(pP.C),s,r,true)+' '+pw(dec(1+i),'−'+k)+' = '+fmt(pP.C)+' ('+fmt(f.Fp,5)+') '+pw(dec(1+i),'−'+k)+' = '+fmt(pP.Pg)+'</div>';
      h+='<div class="math">P = '+(hoy?'(':'')+fmt(pP.Pu)+' + '+fmt(pP.Pg)+(hoy?')'+sf:'')+' = '+fmt(Pser)+'</div>';
      h+='<div class="math">F<sub>iguales</sub> = '+fmt(A)+' '+br(fr(pw(dec(1+i),k)+' − 1',dec(i)))+' '+pw(dec(1+i),m)+' = '+fmt(pF.Fu)+'</div>';
      h+='<div class="math">F<sub>gradiente</sub> = '+geoF(fmt(pF.C),s,r,true)+' = '+fmt(pF.C)+' ('+fmt(f.Ff,5)+') = '+fmt(pF.Fg)+'</div>';
      h+='<div class="math">F = '+(hoy?'(':'')+fmt(pF.Fu)+' + '+fmt(pF.Fg)+(hoy?')'+sf:'')+' = '+fmt(Fser)+'</div>';
    } else if(f.eq){
      h+='<div class="math">P = '+fr(n+' · '+fmt(A),'1 + '+dec(i))+sf+' = '+fmt(Pser)+'</div>';
      h+='<div class="math">F = '+n+' · '+fmt(A)+' · '+pw(dec(1+i),n-1)+sf+' = '+fmt(Fser)+'</div>';
    } else {
      const sg=up?'−':'+', dn=dec(i)+' '+sg+' '+dec(g), b1=dec(1+gg);
      h+='<div class="math">P = '+fmt(A)+' '+br(fr('1 − '+pw(b1,n)+' '+pw(dec(1+i),'−'+n),dn))+sf+' = '+fmt(A)+' ('+fmt(f.Fp,5)+')'+sf+' = '+fmt(Pser)+'</div>';
      h+='<div class="math">F = '+fmt(A)+' '+br(fr(pw(dec(1+i),n)+' − '+pw(b1,n),dn))+sf+' = '+fmt(A)+' ('+fmt(f.Ff,5)+')'+sf+' = '+fmt(Fser)+'</div>';
    }
  } else {
    if(gseg){
      h+='<div class="math">Coeficiente de A: K = '+(hoy?'(':'')+fmt(r.Ku,5)+' + '+fmt(r.Kg,5)+(hoy?')'+sf:'')+' = '+fmt(r.K,5)+'</div>';
      h+='<p class="note">con K<sub>iguales</sub> = '+fr('1 − '+pw(dec(1+i),'−'+k),dec(i))+' y K<sub>gradiente</sub> = (1'+(up?'+':'−')+'g) · '+fmt(f.Fp,5)+' · '+pw(dec(1+i),'−'+k)+'.</p>';
    } else {
      h+='<div class="math">Coeficiente de A₁: K = '+(f.eq?fr(n,'1 + '+dec(i)):'factor P/A₁ = '+fmt(f.Fp,5))+(hoy?' · '+pw(dec(1+i),'1'):'')+' = '+fmt(r.K,5)+'</div>';
    }
    h+='<div class="math">'+Asym+' = '+fr('P<sub>serie</sub>','K')+' = '+fr(fmt(Pser),fmt(r.K,5))+' = '+fmt(A)+'</div>';
  }
  h+='</div>';

  if(mode==='A' && hasExtra){
    h+='<div class="step"><div class="t">4° Total (con pago inicial y salvamento)</div><div class="math">P<sub>T</sub> = I₀ + P − '+fr('S','(1+i)<sup>n</sup>')+' = '+fmt(i0)+' + '+fmt(Pser)+' − '+fmt(r.sP)+' = '+fmt(PT)+'</div></div>';
  }

  h+='<div class="step"><div class="t">Resultado</div>';
  const res=(l,v)=>'<div class="res"><span class="l">'+l+'</span><span class="v">'+esc(meta.cur)+' '+v+'</span></div>';
  if(mode==='A'){
    h+=res('Valor presente '+(hasExtra?'total P<sub>T</sub>':'P'),fmt(PT));
    h+=res('Valor futuro '+(hasExtra?'total F<sub>T</sub>':'F'),fmt(FT));
  } else {
    h+=res(gseg?'Pago uniforme A':'Primer pago A₁',fmt(A));
    h+=res('Último pago',fmt(r.pays[n-1].x));
    h+= mode==='P'? res('Valor futuro equivalente',fmt(FT)) : res('Valor presente equivalente',fmt(PT));
  }
  h+=res('Anualidad uniforme equivalente A (por '+uS(meta)+')',fmt(Aeq));
  h+='<p class="note">A = P<sub>T</sub> · '+fr('i','1 − (1+i)<sup>−n</sup>')+' = '+fmt(PT)+' · '+fr(dec(i),'1 − '+pw(dec(1+i),'−'+n))+' = '+fmt(Aeq)+'. Es la cuota fija en los períodos 1 a n que equivale a toda la serie.</p></div>';
  return h;
}

/* =====================  resumen, KPI, informe  ===================== */
function buildKPIs(s,r,meta){
  const hasExtra=s.i0!==0||s.sv!==0, fo=s.foco||'P';
  const card=(cls,l,v,sub)=>'<div class="kpi '+cls+'"><div class="l">'+l+'</div><div class="v">'+v+'</div>'+(sub?'<div class="s">'+sub+'</div>':'')+'</div>';
  let h='';
  if(s.nSolve) h+=card('main','Número de pagos n',s.n+' '+(s.n===1?uS(meta):uP(meta)),'exacto: '+dec(s.nSolve.exacto)+', se redondea hacia arriba');
  h+=card(fo==='P'?'main':'','Valor presente'+(hasExtra?' total':''),money(meta,r.PT),'en el período 0');
  h+=card(fo==='F'?'main':'','Valor futuro'+(hasExtra?' total':''),money(meta,r.FT),'en el período '+s.n);
  h+=card('','Anualidad equivalente',money(meta,r.Aeq),'por '+uS(meta)+', '+s.n+' pagos');
  h+=card(fo==='A'?'main':'',s.k>0?'Pago uniforme A':'Primer pago A₁',money(meta,r.A),s.mode==='A'?'dato del ejercicio':'resultado');
  h+=card('','Último pago',money(meta,r.pays[s.n-1].x),'período '+r.pays[s.n-1].t);
  return h;
}
function summaryText(s,r,meta){
  const tipo=s.up?'creciente':'decreciente';
  let t='Se analizó una serie de <strong>'+s.n+' pagos</strong> con gradiente geométrico <strong>'+tipo+' de '+dec(s.g*100)+' %</strong> por '+uS(meta)+', evaluada a una tasa de interés de <strong>'+dec(s.i*100)+' %</strong> por '+uS(meta)+'.';
  if(s.k>0) t+=' Los primeros '+s.k+' pagos son iguales y el gradiente comienza después.';
  t+=' El primer pago es de <strong>'+money(meta,r.pays[0].x)+'</strong> y el último de <strong>'+money(meta,r.pays[s.n-1].x)+'</strong>.';
  if(s.i0) t+=' Incluye un pago inicial de '+money(meta,s.i0)+'.';
  if(s.sv) t+=' Se considera un valor de salvamento de '+money(meta,s.sv)+' al final.';
  t+='<br>El valor presente '+((s.i0||s.sv)?'total ':'')+'equivalente es <strong>'+money(meta,r.PT)+'</strong> y el valor futuro, <strong>'+money(meta,r.FT)+'</strong>. Equivale a pagar una cuota fija de <strong>'+money(meta,r.Aeq)+'</strong> por '+uS(meta)+' durante '+s.n+' '+uP(meta)+'.';
  if(s.nSolve) t+=' El número de pagos se obtuvo despejando n: se necesitan <strong>'+fmt(s.nSolve.exacto,4)+'</strong> '+uP(meta)+', es decir, <strong>'+s.n+'</strong> pagos enteros para alcanzar '+(s.nSolve.base==='P'?'un valor presente':'un valor futuro')+' de '+money(meta,s.nSolve.target)+'.';
  return t;
}
function inputsTable(s,r,meta){
  const rows=[
    ['Tipo de gradiente',s.up?'Creciente (G.G.C.)':'Decreciente (G.G.D.)'],
    ['Dato conocido',{A:'Primer pago A₁',P:'Valor presente P',F:'Valor futuro F'}[s.mode]+' = '+money(meta,s.amt)],
    ['Gradiente g',dec(s.g*100)+' % por '+uS(meta)],
    ['Tasa de interés i',dec(s.i*100)+' % por '+uS(meta)],
    ['Número de pagos n',s.n+' '+uP(meta)+(s.nSolve?' (calculado)':'')],
    ['Primer pago',s.hoy?'Hoy (período 0)':'Al final del período 1']
  ];
  if(s.nSolve) rows.splice(2,0,[(s.nSolve.base==='P'?'Valor presente P':'Valor futuro F')+' (objetivo)',money(meta,s.nSolve.target)]);
  if(s.k>0) rows.push(['Pagos iguales previos',s.k+' períodos']);
  if(s.i0) rows.push(['Pago inicial',money(meta,s.i0)]);
  if(s.sv) rows.push(['Valor de salvamento',money(meta,s.sv)]);
  return '<table class="kv"><tbody>'+rows.map(a=>'<tr><th>'+a[0]+'</th><td>'+esc(a[1]).replace(/&amp;nbsp;/g,' ')+'</td></tr>').join('')+'</tbody></table>';
}

/* Cada tipo de problema entrega lo mismo: kpis, texto, datos, diagrama, proc(), graf, tabla y csv().
   Pantalla, informe, impresión y CSV solo leen esto, sin saber qué modo se usó. */
function vistas(){
  const {tipo,s,r,meta}=state.res;
  if(tipo!=='simple') return GGAvanzado.vistas(state.res,UI);
  return {
    kpis:buildKPIs(s,r,meta), texto:summaryText(s,r,meta), datos:inputsTable(s,r,meta), diagrama:diagram(s,r,meta),
    proc:w=>buildProcedure(s,r,meta,w),
    graf:'<h3>Pagos por '+uS(meta)+'</h3><div class="chart">'+chartBars(s,r,meta)+'</div><h3>Valor presente acumulado</h3><div class="chart">'+chartCum(s,r,meta)+'</div>',
    tabla:buildTable(s,r,meta),
    csv:()=>{ const rows=tableRows(s,r), c=x=>String(x.toFixed(6)).replace('.',','); let t='Periodo;Pago;Factor;Valor presente;Valor futuro;VP acumulado\r\n';
      rows.forEach(w=>{ t+=[w.t,c(w.x),c(w.fac),c(w.pv),c(w.fu),c(w.acc)].join(';')+'\r\n'; }); return t; },
    titulo:'Serie con gradiente geométrico', metodo:'Gradiente geométrico (valor del dinero en el tiempo)'
  };
}

function buildReport(){
  const {meta}=state.res, v=vistas();
  const hoy=fechaLarga(meta.fecha);
  let h='<div class="doc-head"><div class="doc-brand"><svg width="30" height="30" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="'+C.teal+'"/><rect x="6" y="19" width="4" height="7" fill="#fff"/><rect x="12" y="15" width="4" height="11" fill="#fff"/><rect x="18" y="10" width="4" height="16" fill="#fff"/><rect x="24" y="5" width="4" height="21" fill="#f2b84b"/></svg><span>Informe de evaluación económica</span></div>';
  h+='<h1>'+(meta.proyecto?esc(meta.proyecto):v.titulo)+'</h1>';
  h+='<div class="meta">';
  if(meta.empresa) h+='<div><span>Empresa / cliente</span>'+esc(meta.empresa)+'</div>';
  if(meta.analista) h+='<div><span>Elaborado por</span>'+esc(meta.analista)+'</div>';
  if(hoy) h+='<div><span>Fecha</span>'+hoy+'</div>';
  h+='<div><span>Método</span>'+v.metodo+'</div></div></div>';
  h+='<h2>1. Resumen ejecutivo</h2><div class="kpis-r">'+v.kpis+'</div><p class="lead">'+v.texto+'</p>';
  h+='<h2>2. Datos del ejercicio</h2>'+v.datos;
  h+='<h2>3. Diagrama de flujo</h2><div class="diagram">'+v.diagrama+'</div>';
  h+='<h2 class="pb">4. Procedimiento</h2>'+v.proc(false);
  h+='<h2 class="pb">5. Gráficas</h2>'+v.graf;
  h+='<h2 class="pb">6. Tabla de flujos</h2>'+v.tabla;
  h+='<p class="foot">Documento generado con el Analizador de Gradiente Geométrico'+(hoy?' · '+hoy:'')+'. Los valores se calcularon con precisión completa y se muestran redondeados.</p>';
  return h;
}

const REPORT_CSS = `
.rep{font-family:"Segoe UI",system-ui,-apple-system,Arial,sans-serif;color:#1b2733;font-size:14px;line-height:1.5}
.rep *{box-sizing:border-box}
.rep h1{font-size:1.7rem;color:#12304f;margin:8px 0 10px;line-height:1.2}
.rep h2{font-size:1.1rem;color:#12304f;border-bottom:2px solid #0e7c86;padding-bottom:4px;margin:24px 0 12px}
.rep h3{font-size:.95rem;color:#0a626a;margin:14px 0 6px}
.rep .doc-head{border-bottom:4px solid #12304f;padding-bottom:12px;margin-bottom:6px}
.rep .doc-brand{display:flex;align-items:center;gap:10px;font-weight:700;color:#0e7c86;letter-spacing:.03em;text-transform:uppercase;font-size:.82rem}
.rep .meta{display:flex;flex-wrap:wrap;gap:6px 28px;font-size:.92rem}
.rep .meta span{display:block;font-size:.7rem;color:#5f6c7b;text-transform:uppercase;letter-spacing:.05em}
.rep .kpis-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}
.rep .kpi{border:1px solid #d8dee6;border-left:5px solid #0e7c86;border-radius:8px;padding:8px 12px;background:#fff}
.rep .kpi.main{border-left-color:#f2b84b;background:#fffbf1}
.rep .kpi .l{font-size:.68rem;color:#5f6c7b;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.rep .kpi .v{font-size:1.15rem;font-weight:700;color:#12304f;font-variant-numeric:tabular-nums}
.rep .kpi .s{font-size:.72rem;color:#5f6c7b}
.rep .lead{font-size:.98rem;margin:8px 0}
.rep table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:.86rem}
.rep th,.rep td{padding:6px 10px;border-bottom:1px solid #d8dee6;text-align:right;white-space:nowrap}
.rep th:first-child,.rep td:first-child{text-align:center}
.rep thead th{background:#eef2f6;color:#12304f;font-weight:700}
.rep tfoot td{font-weight:700;color:#12304f;border-top:2px solid #12304f;border-bottom:0}
.rep table.kv th{text-align:left;background:#f6f8fb;color:#5f6c7b;width:42%;font-weight:600}
.rep table.kv td{text-align:left;white-space:normal}
.rep .tw{overflow-x:auto;border:1px solid #d8dee6;border-radius:8px}
.rep .step{margin:0 0 14px;break-inside:avoid}
.rep .step .t{font-size:.76rem;font-weight:700;color:#0e7c86;text-transform:uppercase;letter-spacing:.07em;margin-bottom:3px}
.rep .data{display:flex;flex-wrap:wrap;gap:4px 18px;color:#1f3fa8;font-weight:600}
.rep .math{color:#1f3fa8;font-size:1.02rem;padding:5px 2px;overflow-x:auto;white-space:nowrap}
.rep .fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 .2em}
.rep .fr>span:first-child{border-bottom:1.5px solid currentColor;padding:0 .35em .12em}
.rep .fr>span:last-child{padding:.12em .35em 0}
.rep .br{font-size:2.3em;font-weight:200;line-height:1;vertical-align:middle;display:inline-block;transform:scaleY(1.05)}
.rep .badge{display:inline-block;background:#e8edfb;color:#1f3fa8;border-radius:5px;padding:1px 8px;font-size:.78rem;font-weight:700}
.rep .res{border:2px solid #0e7c86;background:#e6f4f5;border-radius:8px;padding:8px 14px;margin-top:8px;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;break-inside:avoid}
.rep .res .l{color:#0a626a;font-weight:700;font-size:.88rem}
.rep .res .v{color:#12304f;font-weight:700;font-size:1.3rem;font-variant-numeric:tabular-nums}
.rep .note{color:#5f6c7b;font-size:.82rem;margin:6px 0}
.rep .warn{background:#fff4e0;color:#8a5a00;border-radius:6px;padding:7px 11px;font-size:.84rem;margin:0 0 10px}
.rep .diagram,.rep .chart{border:1px solid #d8dee6;border-radius:8px;padding:6px;background:#fff;break-inside:avoid}
.rep svg{display:block;margin:0 auto}
.rep sup{font-size:.7em}
.rep .foot{margin-top:26px;border-top:1px solid #d8dee6;padding-top:8px;color:#5f6c7b;font-size:.76rem}
@media print{.rep .pb{break-before:page}.rep tr{break-inside:avoid}.rep .tw{overflow:visible}.rep .math{overflow:visible}}
`;

/* =====================  pantalla  ===================== */
function setTab(name){
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===name?'true':'false'));
  ['resumen','proc','graf','tabla'].forEach(t=>{ $('tab-'+t).hidden=(t!==name); });
}
function renderAll(){
  const v=vistas();
  $('kpis').innerHTML=v.kpis;
  $('tab-resumen').innerHTML='<div class="rep"><h3>Resumen</h3><p class="lead">'+v.texto+'</p><h3>Datos del ejercicio</h3>'+v.datos+'<h3>Diagrama de flujo</h3><div class="diagram">'+v.diagrama+'</div></div>';
  $('tab-proc').innerHTML='<div class="rep">'+v.proc(true)+'</div>';
  $('tab-graf').innerHTML='<div class="rep">'+v.graf+'</div>';
  $('tab-tabla').innerHTML='<div class="rep">'+v.tabla+'</div>';
  $('empty').hidden=true; $('results').hidden=false;
  ['btnProc','btnPrint'].forEach(id=>$(id).disabled=false);
  $('sumDl').setAttribute('aria-disabled','false');
}
function showMsg(t,field){
  const m=$('msg'); m.textContent=t; m.hidden=false;
  document.querySelectorAll('input.bad').forEach(e=>e.classList.remove('bad'));
  if(field && $(field)){ $(field).classList.add('bad'); $(field).focus(); }
}
function clearMsg(){ const m=$('msg'); m.hidden=true; m.textContent=''; document.querySelectorAll('input.bad').forEach(e=>e.classList.remove('bad')); }
let toastT;
function toast(t){ const el=$('toast'); el.textContent=t; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{el.hidden=true;},2600); }

function run(silent){
  const rd=readForm();
  if(rd.error){ showMsg(rd.error,rd.field); return false; }
  clearMsg();
  let r;
  if(rd.tipo==='simple'){
    r=calc(rd.s);
    if(![r.f.Fp,r.f.Ff,r.K,r.A,r.PT,r.FT].every(isFinite)||r.A<=0){
      showMsg('Con esos datos el cálculo no es posible (el primer pago resultante no es positivo). Revisa los valores ingresados.','amt'); return false;
    }
  } else {
    r=GGAvanzado.calcular(rd.tipo,rd.s);
    if(r.error){ showMsg(r.error,r.field); return false; }
  }
  state.res={tipo:rd.tipo,s:rd.s,r,meta:rd.meta,raw:rd.raw};
  renderAll(); saveTemp();
  if(!silent){ setTab('resumen'); if(window.matchMedia('(max-width:900px)').matches) $('results').scrollIntoView({behavior:'smooth'}); }
  return true;
}

/* =====================  guardado temporal  ===================== */
function saveTemp(){
  try{
    const form={}; document.querySelectorAll('#frm input[type=text],#frm input[type=date],#frm select').forEach(e=>{form[e.id]=e.value;});
    GRUPOS.forEach(n=>{form['r_'+n]=val(n);});
    sessionStorage.setItem(STORE_KEY,JSON.stringify({form,calculado:true}));
  }catch(e){}
}
function loadTemp(){
  try{
    const raw=sessionStorage.getItem(STORE_KEY); if(!raw) return false;
    const d=JSON.parse(raw); if(!d||!d.form) return false;
    Object.keys(d.form).forEach(id=>{ if(id.startsWith('r_')) return; const el=$(id); if(el) el.value=d.form[id]; });
    GRUPOS.forEach(n=>{ const v=d.form['r_'+n]; if(v){ const el=document.querySelector('input[name="'+n+'"][value="'+v+'"]'); if(el) el.checked=true; } });
    syncLabels();
    return d.calculado?run(true):false;
  }catch(e){ return false; }
}

/* =====================  limpiar  ===================== */
function resetCampos(){
  document.querySelectorAll('#panSimple input[type=text],#panAvz input[type=text]').forEach(e=>{e.value='';});
  const def={dir:'cre',hallar:'P',base:'P',tim:'fin',avz:'comb',cdir:'cre',idir:'cre',edir:'cre'};
  Object.keys(def).forEach(n=>{ document.querySelector('input[name="'+n+'"][value="'+def[n]+'"]').checked=true; });
  $('unidad').value='año'; $('a_unidad').value='año'; $('m_et').value='geo';
}
function hayDatos(){ return Array.from(document.querySelectorAll('#panSimple input[type=text],#panAvz input[type=text]')).some(e=>e.value.trim()!==''); }
function limpiar(todo){
  resetCampos(); $('ejemplo').value='';
  if(todo){ ['empresa','proyecto','analista'].forEach(id=>{$(id).value='';}); $('moneda').value='$'; $('fecha').value=hoyISO(); }
  state.res=null;
  ['kpis','tab-resumen','tab-proc','tab-graf','tab-tabla'].forEach(id=>{$(id).innerHTML='';});
  $('printArea').innerHTML='';
  $('results').hidden=true; $('empty').hidden=false;
  ['btnProc','btnPrint'].forEach(id=>$(id).disabled=true);
  $('sumDl').setAttribute('aria-disabled','true'); $('menuDl').open=false;
  clearMsg(); setTab('resumen'); syncLabels();
  try{ sessionStorage.removeItem(STORE_KEY); }catch(e){}
  window.scrollTo({top:0,behavior:'smooth'});
  $(val('modo')==='simple'?'amt':(val('avz')==='comb'?'c_i0':'m_n')).focus();
  toast('Listo para un nuevo ejercicio');
}

/* =====================  imprimir y descargar  ===================== */
function imprimir(){
  if(!state.res){ toast('Primero calcula un ejercicio'); return; }
  $('printArea').innerHTML='<div class="rep">'+buildReport()+'</div>';
  const t=document.title; document.title=(state.res.meta.proyecto||'Informe gradiente geométrico');
  const done=()=>{ document.title=t; $('printArea').innerHTML=''; window.removeEventListener('afterprint',done); };
  window.addEventListener('afterprint',done);
  window.print();
}
function baja(nombre,contenido,tipo){
  const blob=new Blob([contenido],{type:tipo});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function nombreBase(){
  const p=(state.res.meta.proyecto||'gradiente-geometrico').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return 'informe-'+(p||'gradiente');
}
function descargarHTML(){
  if(!state.res){ toast('Primero calcula un ejercicio'); return; }
  const doc='<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(state.res.meta.proyecto||'Informe de gradiente geométrico')+'</title><style>body{margin:0;padding:24px;background:#fff}.rep{max-width:900px;margin:0 auto}@page{size:A4;margin:14mm}'+REPORT_CSS+'</style></head><body><div class="rep">'+buildReport()+'</div></body></html>';
  baja(nombreBase()+'.html',doc,'text/html;charset=utf-8'); toast('Informe descargado');
}
function descargarCSV(){
  if(!state.res){ toast('Primero calcula un ejercicio'); return; }
  baja(nombreBase()+'-tabla.csv','\ufeff'+vistas().csv(),'text/csv;charset=utf-8'); toast('Tabla descargada');
}

/* =====================  ejemplos y conversor  ===================== */
const EJ={
  /* ----- modo simple ----- */
  lib1:{modo:'simple',dir:'cre',hallar:'P',amt:'500000',g:'8',i:'6',n:'5',tim:'fin',proyecto:'Libro, ejercicio 1: planta de energía'},
  lib2:{modo:'simple',dir:'cre',hallar:'A',base:'F',amt:'1000000',g:'6',i:'8',n:'20',tim:'fin',proyecto:'Libro, ejercicio 2: cuenta de jubilación'},
  ej17:{modo:'simple',dir:'cre',hallar:'P',amt:'500',g:'20',i:'10',n:'8',tim:'fin',proyecto:'Ejercicio 17, pág. 27'},
  ej19:{modo:'simple',dir:'cre',hallar:'F',amt:'7000',g:'5',i:'15',n:'10',tim:'fin',proyecto:'Ejercicio 19'},
  pag42:{modo:'simple',dir:'cre',hallar:'A',base:'F',amt:'30000',g:'15',i:'10',n:'16',tim:'fin',proyecto:'Pág. 42, ejercicio 1'},
  prop2:{modo:'simple',dir:'cre',hallar:'n',base:'F',amt:'1500',amt2:'30000',g:'15',i:'10',tim:'fin',proyecto:'Pág. 42, ejercicio 2: ¿cuánto tiempo?'},
  dec:{modo:'simple',dir:'dec',hallar:'P',amt:'130000',g:'3',i:'12',n:'8',tim:'fin',proyecto:'Gradiente decreciente'},
  bonos:{modo:'simple',dir:'cre',hallar:'P',amt:'100000',g:'20',i:'12',n:'7',tim:'fin',proyecto:'Bonos: 2 % de las ventas'},
  /* ----- modo avanzado: combinado ----- */
  ej18:{modo:'avanzado',avz:'comb',cdir:'cre',c_i0:'9000',c_s:'1',c_n:'8',c_a1:'1900',c_g:'11',c_sv:'1500',a_i:'12',proyecto:'Ejercicio 18, pág. 27'},
  maq:{modo:'avanzado',avz:'comb',cdir:'cre',c_i0:'35000',c_ac:'14900',c_s:'5',c_n:'10',c_a1:'16688',c_g:'12',a_i:'18',proyecto:'Máquina, ejercicio 5 del libro'},
  p45:{modo:'avanzado',avz:'comb',cdir:'cre',c_i0:'45000',c_s:'1',c_n:'8',c_a1:'9000',c_g:'20',a_i:'10',proyecto:'Inversión inicial con gradiente'},
  adit:{modo:'avanzado',avz:'comb',cdir:'cre',c_i0:'39000',c_ac:'7000',c_s:'5',c_n:'13',c_a1:'7000',c_g:'15',a_i:'15',proyecto:'Aditivo químico'},
  olivares:{modo:'avanzado',avz:'comb',cdir:'cre',c_ac:'27500',c_s:'3',c_n:'21',c_a1:'27500',c_g:'12',a_i:'9',proyecto:'Sr. Olivares: becas'},
  /* ----- modo avanzado: ingresos vs egresos ----- */
  ingeg:{modo:'avanzado',avz:'cmp',idir:'cre',m_n:'48',m_ia:'30000',m_ig:'3',m_et:'arit',m_ea:'15000',m_gar:'1000',a_i:'1',a_unidad:'mes',proyecto:'Ingresos vs egresos (mensual)'}
};
function cargarEjemplo(key){ aplicarDatos(EJ[key]); }
/* Llena el formulario con un objeto de datos (mismo formato que EJ) y calcula.
   También lo usa la pantalla de inicio (inicio.js) a través de window.GGApp. */
function aplicarDatos(p){
  if(!p) return;
  resetCampos();
  Object.keys(p).forEach(k=>{
    if(GRUPOS.includes(k)){ const el=document.querySelector('input[name="'+k+'"][value="'+p[k]+'"]'); if(el) el.checked=true; }
    else if($(k)) $(k).value=p[k];
  });
  if(p.modo==='simple') $('unidad').value='año';
  syncLabels(); run();
}
function conv(){
  const ta=num($('ta').value), p=+$('tp').value, tn=num($('tn').value), mm=+$('tm').value;
  const a=isFinite(ta)&&ta>-100?(Math.pow(1+ta/100,1/p)-1)*100:NaN;
  $('ta_out').textContent=isFinite(a)?'Tasa efectiva por período = '+fmt(a,4)+' %':'—';
  const per=isFinite(tn)?tn/mm:NaN, ef=isFinite(tn)?(Math.pow(1+tn/100/mm,mm)-1)*100:NaN;
  $('tn_out').textContent=isFinite(per)?'Por período = '+fmt(per,4)+' % · efectiva anual = '+fmt(ef,4)+' %':'—';
  conv.a=a; conv.per=per;
}
function useRate(v){ if(isFinite(v)){ const id=val('modo')==='simple'?'i':'a_i'; $(id).value=String(+v.toFixed(6)).replace('.',','); toast('Tasa i actualizada'); $(id).focus(); } }

function syncLabels(){
  const simple=val('modo')==='simple';
  $('panSimple').hidden=!simple; $('panAvz').hidden=simple;
  if(simple){
    const h=val('hallar'), b=val('base');
    const P='Valor presente total P (período 0)', F='Valor futuro total F (período n)';
    $('fsBase').hidden=!(h==='A'||h==='n');
    $('amtLbl').textContent=h==='A'?(b==='P'?P:F):'Primer pago A₁';
    $('amt2Wrap').hidden=h!=='n'; $('amt2Lbl').textContent=b==='P'?P:F;
    $('nWrap').hidden=h==='n';
  } else {
    const t=val('avz'), et=$('m_et').value;
    $('avComb').hidden=t!=='comb'; $('avCmp').hidden=t!=='cmp';
    $('wEgGeo').hidden=et!=='geo'; $('wEgAr').hidden=et!=='arit';
  }
}
function hoyISO(){ const d=new Date(); const p=x=>String(x).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }

/* =====================  eventos  ===================== */
const st=document.createElement('style'); st.id='repStyle'; st.textContent=REPORT_CSS; document.head.appendChild(st);
$('fecha').value=hoyISO();

$('frm').addEventListener('submit',e=>{ e.preventDefault(); run(); });
['modo','hallar','base','avz'].forEach(n=>document.querySelectorAll('input[name="'+n+'"]').forEach(e=>e.addEventListener('change',syncLabels)));
$('m_et').addEventListener('change',syncLabels);
$('ejemplo').addEventListener('change',e=>{ if(e.target.value) cargarEjemplo(e.target.value); });
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
$('btnProc').addEventListener('click',()=>{ setTab('proc'); $('tab-proc').scrollIntoView({behavior:'smooth',block:'start'}); });
$('btnPrint').addEventListener('click',imprimir);
$('dlHtml').addEventListener('click',()=>{ $('menuDl').open=false; descargarHTML(); });
$('dlCsv').addEventListener('click',()=>{ $('menuDl').open=false; descargarCSV(); });
$('sumDl').addEventListener('click',e=>{ if(!state.res){ e.preventDefault(); toast('Primero calcula un ejercicio'); } });
document.addEventListener('click',e=>{ const m=$('menuDl'); if(m.open && !m.contains(e.target)) m.open=false; });
$('btnClear').addEventListener('click',()=>{
  if(!state.res && !hayDatos()){ limpiar(false); return; }
  $('chkAll').checked=false; $('dlgClear').showModal();
});
$('dlgClear').addEventListener('close',()=>{ if($('dlgClear').returnValue==='ok') limpiar($('chkAll').checked); });
document.querySelectorAll('#boxConv input').forEach(e=>e.addEventListener('input',conv));
document.querySelectorAll('#boxConv select').forEach(e=>e.addEventListener('change',conv));
$('ta_use').addEventListener('click',()=>useRate(conv.a));
$('tn_use').addEventListener('click',()=>useRate(conv.per));
document.querySelectorAll('#frm input').forEach(e=>e.addEventListener('input',()=>{ e.classList.remove('bad'); }));

/* Funciones de apoyo que usa el modo avanzado (js/modo-avanzado.js) para dibujar con el mismo estilo */
const UI={num,fmt,dec,fr,br,pw,esc,cap,money,niceScale,short,C,uS,uP,val};
/* Punto de entrada para la pantalla de inicio (inicio.js) */
window.GGApp={ aplicarDatos };
/* Versión sin gradiente aritmético: js/config.js → ARITMETICA = false */
if(typeof ARITMETICA!=='undefined' && !ARITMETICA){
  $('m_et').querySelector('option[value="arit"]').remove();
  const o=$('optIngEg'); if(o) o.remove();
}

conv(); syncLabels(); loadTemp();

})();
