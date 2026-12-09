{
const NS='http://www.w3.org/2000/svg';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const f=n=>+n.toFixed(2);
const el=(n,a={})=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
const store={get:(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

/* ======================= MOTOR: de palabras a trazos =======================
   Los números entre corchetes, como [23], son párrafos del manual "Taquigrafía Gregg" en español (1923).
   Coordenadas SVG: x a la derecha, y hacia abajo; el renglón es y = 0.
   Cada signo es un trazo relativo: d (path), e (dónde termina), dir (dirección de salida)
   y turn (hacia dónde gira, si es curva). */
const SIG={
  k:{d:'q 12 -11 18 0',e:[18,0],dir:[6,11],turn:'cw'},
  g:{d:'q 28 -18 40 0',e:[40,0],dir:[12,18],turn:'cw'},
  r:{d:'q 6 11 18 0',e:[18,0],dir:[12,-11],turn:'ccw'},
  l:{d:'q 12 18 40 0',e:[40,0],dir:[28,-18],turn:'ccw'},
  n:{d:'l 16 0',e:[16,0],dir:[1,0]},
  m:{d:'l 38 0',e:[38,0],dir:[1,0]},
  t:{d:'l 13 -9',e:[13,-9],dir:[13,-9]},       // t y d suben acostadas, a unos 35° (tabla de la página 9 del manual)
  d:{d:'l 31 -21',e:[31,-21],dir:[31,-21]},
  y:{d:'q 0 -12 13 -15',e:[13,-15],dir:[13,-3],turn:'cw'},    // y / ll, en sentido horario [27]
  y2:{d:'q 13 -3 13 -15',e:[13,-15],dir:[0,-12],turn:'ccw'},  // y / ll, en sentido contrario [27]
  p:{d:'q -12 9 -7 20',e:[-7,20],dir:[5,11],turn:'ccw'},
  b:{d:'q -20 17 -12 38',e:[-12,38],dir:[8,21],turn:'ccw'},
  f:{d:'q 12 9 -4 20',e:[-4,20],dir:[-16,11],turn:'cw'},
  v:{d:'q 20 17 -8 38',e:[-8,38],dir:[-28,21],turn:'cw'},
  s:{d:'q 7 6 -2 14',e:[-2,14],dir:[-9,8],turn:'cw'},           // s "como una coma" [28]
  s2:{d:'q -7 6 2 14',e:[2,14],dir:[9,8],turn:'ccw'},           // la otra s, espejada [22]
  x:{d:'q 10 4 1 13',e:[1,13],dir:[-9,9],turn:'cw'},
  ch:{d:'l -6 16',e:[-6,16],dir:[-6,16]},
  j:{d:'l -13 32',e:[-13,32],dir:[-13,32]}
};
SIG.rr={...SIG.r,tick:1};SIG['ñ']={...SIG.n,tick:1};
const HOOK={
  o:{d:'c 0 7 7 7 7 0',e:[7,0],dir:[0,-1]},     // parte de abajo de la elipse [16]
  u:{d:'c 0 -7 7 -7 7 0',e:[7,0],dir:[0,1]},    // parte de arriba [19]
  os:{d:'c -7 -3 -7 7 1 4',e:[1,4],dir:[8,-3]}, // o acostada, antes de n, m, r, l [17]
  us:{d:'c 6 0 6 6 0 6',e:[0,6],dir:[-6,0]}     // u acostada, después de n, m [20]
};
const VOW={a:{r:5.2},e:{r:2.6},i:{r:2.6,dot:1},ai:{r:5.2,notch:1},ei:{r:2.6,notch:1}};   // tamaños medidos en los ejemplos del manual
const STRAIGHT=new Set(['n','ñ','m','t','d','ch','j']);
const DOWN=new Set(['p','b','f','v','ch','j']);           // se escriben de arriba hacia abajo [12]
const SDOWN=new Set([...DOWN,'s','s2','x']);
const DIRG={n:'h','ñ':'h',m:'h',t:'u',d:'u',ch:'b',j:'b'}; // rectas que van en la misma dirección
const LINE=64;                                            // distancia entre renglones, en unidades del trazo
const OPT={oFinal:true};

const isIn=(c,set)=>!!c&&set.includes(c);
const norm=v=>{const l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
const sdir=g=>{const m=g.d.match(/-?[\d.]+/g);return[+m[0],+m[1]]};   // dirección con la que empieza un signo
const crs=(a,b)=>a[0]*b[1]-a[1]*b[0];                                // > 0: gira en sentido horario
const ang=(a,b)=>Math.abs(Math.atan2(crs(a,b),a[0]*b[0]+a[1]*b[1]))*180/Math.PI;
const strip=s=>s.toLowerCase().replace(/ñ/g,'#').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/#/g,'ñ').replace(/[^a-zñü]/g,'');

/* Palabra → sonidos. Se escribe lo que suena [1]. */
/* Cada regla aplicada se anota para mostrarla en "Reglas que se usaron" y en el cartelito.
   r: la regla de la sección Reglas de la página donde se explica (su id es "r-" + r). */
const R={
  h:{r:'sonido',t:'La h no se escribe'},
  umuda:{r:'sonido',t:'La u de que, qui, gue, gui no se escribe'},
  k:{r:'signo',t:'ca, co, cu, que, qui se escriben con k'},
  j:{r:'signo',t:'ge, gi se escriben con j'},
  s:{r:'signo',t:'z, ce, ci se escriben con s'},
  ll:{r:'signo',t:'ll e y comparten signo'},
  tick:{r:'rayita',t:'rr y ñ llevan una rayita debajo'},
  ofin:{r:'omite',t:'La o final sin acento no se escribe'},
  al:{r:'omite',t:'Al empezar con al + consonante, no se escribe la l'},
  rev:{r:'reves',t:'Círculo al revés: vale por la r'},
  ia:{r:'juntas',t:'ia: punto dentro del círculo grande'},ea:{r:'juntas',t:'ea: círculo doble'},ie:{r:'juntas',t:'ie: círculo chico con rayita vertical'},
  ai:{r:'juntas',t:'ai, ae: círculo grande modificado'},ei:{r:'juntas',t:'ei: círculo chico modificado'},
  w:{r:'juntas',t:'u antes de otra vocal: rayita debajo de esa vocal'},
  idot:{r:'vocales',t:'La i lleva un punto debajo'},
  os:{r:'ganchos',t:'La o va acostada antes de n, m, r, l'},osx:{r:'ganchos',t:'La o no se acuesta después de un signo que baja'},
  us:{r:'ganchos',t:'La u va acostada después de n o m (o de k, g antes de r, l)'},
  y:{r:'y',t:'y, ll en sentido horario'},y2:{r:'y',t:'y, ll junto a o, r, l: sentido contrario'},
  sy:{r:'s',t:'Palabra de solo s, ll, y con círculos: sentido horario'},
  s28:{r:'s',t:'"so" al principio: la s como una coma'},s29:{r:'s',t:'"us" se escribe sin ángulo'},s25:{r:'s',t:'s junto a ch o j: sentido horario'},
  s23:{r:'s',t:'La s gira igual que la curva vecina'},s24:{r:'s',t:'s junto a t, d, n, m: forma un ángulo agudo'},
  c3:{r:'circulos',t:'Círculo dentro de la curva'},c5:{r:'circulos',t:'Entre dos curvas, el círculo va dentro de la segunda'},
  c4:{r:'circulos',t:'Junto a una recta, el círculo va en sentido horario'},c14:{r:'circulos',t:'Donde dos signos forman ángulo, el círculo va por fuera'},
  base:{r:'direccion',t:'Si empieza con un signo que baja, ese signo termina sobre el renglón'}
};
function phon(word){
  let w=word.toLowerCase().replace(/[^a-záéíóúüñ]/g,'');
  const notes=new Set();
  // [6] La o final sin acento no se escribe (solo en palabras de más de una sílaba).
  if(OPT.oFinal&&/o$/.test(w)&&(w.match(/[aeiouáéíóúü]+/g)||[]).length>1){w=w.slice(0,-1);notes.add(R.ofin)}
  if(/h/.test(w))notes.add(R.h);
  if(/(q|g)u[eéií]/.test(w))notes.add(R.umuda);
  if(/c[aáoóuú]|qu|k|c[^aáeéiíoóuúh]|c$/.test(w))notes.add(R.k);
  if(/g[eéií]/.test(w))notes.add(R.j);
  if(/z|c[eéií]/.test(w))notes.add(R.s);
  if(/ll/.test(w))notes.add(R.ll);
  if(/rr|ñ/.test(w))notes.add(R.tick);
  w=w.replace(/ñ/g,'#').replace(/ü/g,'%').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const V='aeiou',out=[];
  for(let i=0;i<w.length;i++){
    const c=w[i],n=w[i+1]||'',n2=w[i+2]||'';
    if(c==='h')continue;
    if(c==='c'){if(n==='h'){out.push('ch');i++}else out.push(isIn(n,'ei')?'s':'k');continue}
    if(c==='q'){if(n==='u')i++;out.push('k');continue}
    if(c==='g'){if(n==='u'&&isIn(n2,'ei')){out.push('g');i++}else out.push(isIn(n,'ei')?'j':'g');continue}
    if(c==='l'){if(n==='l'){out.push('y');i++}else out.push('l');continue}
    if(c==='r'){if(n==='r'){out.push('rr');i++}else out.push('r');continue}
    if(c==='y'){out.push(isIn(n,V)?'y':'i');continue}
    if(c==='z'){out.push('s');continue}
    if(c==='w'||c==='%'){out.push('u');continue}
    if(c==='#'){out.push('ñ');continue}
    if('bdfjkmnpstvx'.includes(c)||V.includes(c))out.push(c);
  }
  const res=[];
  for(let k=0;k<out.length;k++){
    const t=out[k],n1=out[k+1]||'',n2=out[k+2]||'';
    if(t==='i'&&n1==='a'&&isIn(n2,'ie')){res.push({s:'ai',m:'dotunder',lab:'iai',why:R.ai});k+=2}      // [38] iai
    else if(t==='i'&&n1==='e'&&n2==='i'){res.push({s:'ei',m:'dotunder',lab:'iei',why:R.ei});k+=2}     // [39] iei
    else if(t==='a'&&isIn(n1,'ie')&&n1.length===1){res.push({s:'ai',lab:'a'+n1,why:R.ai});k++}       // [38] ai, ae
    else if(t==='e'&&n1==='i'){res.push({s:'ei',lab:'ei',why:R.ei});k++}                              // [39] ei
    else if(t==='i'&&n1==='a'){res.push({s:'a',m:'dotin',lab:'ia',why:R.ia});k++}                     // [36] ia
    else if(t==='e'&&n1==='a'){res.push({s:'a',m:'inner',lab:'ea',why:R.ea});k++}                     // [36] ea
    else if(t==='i'&&n1==='e'){res.push({s:'e',m:'vbar',lab:'ie',why:R.ie});k++}                      // [36] ie
    else if(t==='u'&&res.length&&isIn(n1,'aeio')&&n1.length===1){res.push({s:n1,m:'under',lab:'u'+n1,why:R.w});k++} // [21]
    else res.push(t==='i'?{s:t,lab:t,why:R.idot}:{s:t,lab:t});
  }
  // [18] En palabras que empiezan con "al" seguido de consonante, se suprime la l.
  if(res.length>2&&res[0].s==='a'&&!res[0].m&&res[1].s==='l'&&SIG[res[2].s]){res.splice(1,1);notes.add(R.al)}
  // [44] a, e, i seguidas de r: el círculo se traza al revés y la r no se escribe.
  //      (a) antes o después de rectas, o entre dos rectas en la misma dirección;
  //      (c) entre un signo que baja y t, d, n, m.
  for(let k=0;k<res.length;k++){
    const t=res[k],nx=res[k+1];
    if(!isIn(t.s,'aei')||t.s.length!==1||t.m||!nx||nx.s!=='r')continue;
    const P=res[k-1]&&res[k-1].s,N=res[k+2]&&res[k+2].s;
    if((P&&!SIG[P])||(N&&!SIG[N]))continue;
    const st=x=>STRAIGHT.has(x);
    const a=(P||N)&&(!P||st(P))&&(!N||st(N))&&(!P||!N||DIRG[P]===DIRG[N]);
    const c=P&&N&&DOWN.has(P)&&['t','d','n','ñ','m'].includes(N);
    if(a||c){res.splice(k+1,1);t.rev=1;t.lab+='r';t.why=R.rev}
  }
  res.notes=[...notes];
  return res;
}

/* Elige la forma de cada signo según sus vecinos: ganchos acostados, las dos s, las dos y/ll. */
function resolve(tk){
  const r=tk.map(t=>({...t}));r.notes=tk.notes||[];
  const cons=(k,step)=>{for(let j=k+step;j>=0&&j<r.length;j+=step){if(!VOW[r[j].s])return r[j].s}return null};
  const onlySY=r.some(t=>VOW[t.s])&&r.every(t=>VOW[t.s]||t.s==='s'||t.s==='y');
  r.forEach((t,k)=>{
    const P=r[k-1]&&r[k-1].s,N=r[k+1]&&r[k+1].s;
    // [17] La o va acostada antes de n, m, r, l, salvo después de un signo que baja.
    if(t.s==='o'&&['n','ñ','m','r','rr','l'].includes(N)){if(SDOWN.has(P))t.why=R.osx;else{t.s='os';t.why=R.os}}
    // [20] La u va acostada después de n o m, y después de k o g seguidas de r o l.
    if(t.s==='u'&&(['n','ñ','m'].includes(P)||(['k','g'].includes(P)&&['r','rr','l'].includes(N)))){t.s='us';t.why=R.us}
  });
  r.forEach((t,k)=>{
    // [26] Palabras de solo s, ll o y con círculos: sentido horario.
    // [27] La ll y la y van en sentido horario, salvo junto a o, r o l.
    if(t.s!=='y')return;
    if(onlySY){t.why=R.sy;return}
    if([cons(k,-1),cons(k,1)].some(x=>['o','os','r','rr','l'].includes(x))){t.s='y2';t.why=R.y2}else t.why=R.y;
  });
  r.forEach((t,k)=>{
    if(t.s!=='s')return;
    const set=(c,why)=>{t.s=c==='ccw'?'s2':'s';if(why)t.why=why};
    const P=cons(k,-1),N=cons(k,1),prev=r[k-1]&&r[k-1].s;
    if(onlySY)return set('cw',R.sy);                                   // [26]
    if(k===0&&r[1]&&['o','os'].includes(r[1].s))return set('cw',R.s28); // [28] "so" al principio: como una coma
    if(prev==='u'||prev==='us'){                                       // [29] "us" sin ángulo
      const b=r[k-2]&&r[k-2].s;
      if(k===1||SDOWN.has(b)||b==='k'||b==='g')return set('cw',R.s29);
    }
    if(['ch','j'].includes(P)||['ch','j'].includes(N))return set('cw',R.s25); // [25]
    const curve=x=>x&&SIG[x]&&SIG[x].turn&&!['s','s2','x'].includes(x);
    // [23] igual dirección que la curva, "para que el movimiento sea uniforme": además se orienta para seguir
    // el trazo de esa curva sin quiebre (en el manual, saber, sépalo y risa forman un solo arco)
    if(curve(P)){t.align={side:'P',to:P};return set(SIG[P].turn,R.s23)}
    if(curve(N)){t.align={side:'N',to:N};return set(SIG[N].turn,R.s23)}
    const ST=['t','d','n','ñ','m'];
    if(ST.includes(P)||ST.includes(N)){                                // [24] con t, d, n, m: ángulo agudo
      const sharp=c=>{const F=SIG[c];return(ST.includes(P)?ang(SIG[P].dir,sdir(F)):0)+(ST.includes(N)?ang(F.dir,sdir(SIG[N])):0)};
      return set(sharp('s')>=sharp('s2')?'cw':'ccw',R.s24);
    }
    set('cw');
  });
  return r;
}

/* Hacia dónde se traza un círculo entre el signo P y el signo N. Devuelve [sentido, regla]. */
function circleTurn(P,N){
  if(P&&N){
    if(ang(P.dir,sdir(N))<30){                                   // no forman ángulo
      if(P.turn&&N.turn)return[N.turn,P.turn===N.turn?R.c3:R.c5]; // [5] entre dos curvas: dentro de la segunda
      if(P.turn||N.turn)return[P.turn||N.turn,R.c3];             // recta y curva: dentro de la curva
      return['cw',R.c4];                                          // [4] dos rectas en la misma dirección
    }
    return[crs(P.dir,sdir(N))>0?'ccw':'cw',R.c14];               // [3, 14] fuera del ángulo
  }
  const X=P||N;
  if(!X)return['cw',null];
  return X.turn?[X.turn,R.c3]:['cw',R.c4];                       // [3] dentro de la curva; [4] junto a una recta
}

/* ---- Que los signos no se pisen ----
   Si dos signos que no son vecinos quedan uno encima del otro, se prueban ajustes que no cambian ninguna regla:
   - girar un poco las curvitas (s, x, y/ll), que conservan su sentido de giro: el manual pide que la s siga
     "el movimiento" del trazo, no una orientación fija [23];
   - apoyar el círculo contra el signo anterior, contra el siguiente o entre los dos, siempre del mismo lado.
   Se elige la variante con más espacio libre, prefiriendo siempre la forma normal. */
const CURV=new Set(['s','s2','x','y','y2']);
const HOLGURA=3.2;   // distancia mínima deseada entre signos que no se tocan, en unidades del trazo
const rotV=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)];
function rotSig(g,deg){
  const a=deg*Math.PI/180,n=g.d.match(/-?[\d.]+/g).map(Number),out=[];
  for(let i=0;i<n.length;i+=2){const r=rotV([n[i],n[i+1]],a);out.push(f(r[0]),f(r[1]))}
  return{...g,d:`${g.d.trim()[0]} ${out.join(' ')}`,e:rotV(g.e,a),dir:rotV(g.dir,a)};
}
/* Puntos a lo largo de un trazo (comandos M, l, q, c, a), para medir distancias. */
function sampleD(d){
  const tok=d.match(/[Mlqca]|-?[\d.]+/g);let i=0,p=[0,0];const pts=[],num=()=>+tok[i++];
  while(i<tok.length){
    const c=tok[i++];
    if(c==='M'){p=[num(),num()];pts.push(p)}
    else if(c==='l'){const e=[p[0]+num(),p[1]+num()];for(let t=1;t<=6;t++)pts.push([p[0]+(e[0]-p[0])*t/6,p[1]+(e[1]-p[1])*t/6]);p=e}
    else if(c==='q'){const a=[p[0]+num(),p[1]+num()],e=[p[0]+num(),p[1]+num()];for(let t=1;t<=10;t++){const u=t/10,v=1-u;pts.push([v*v*p[0]+2*v*u*a[0]+u*u*e[0],v*v*p[1]+2*v*u*a[1]+u*u*e[1]])}p=e}
    else if(c==='c'){const a=[p[0]+num(),p[1]+num()],b=[p[0]+num(),p[1]+num()],e=[p[0]+num(),p[1]+num()];
      for(let t=1;t<=10;t++){const u=t/10,v=1-u;pts.push([v**3*p[0]+3*v*v*u*a[0]+3*v*u*u*b[0]+u**3*e[0],v**3*p[1]+3*v*v*u*a[1]+3*v*u*u*b[1]+u**3*e[1]])}p=e}
    else if(c==='a'){const r=num();num();num();num();const sw=num(),e=[p[0]+num(),p[1]+num()],C=[(p[0]+e[0])/2,(p[1]+e[1])/2],a0=Math.atan2(p[1]-C[1],p[0]-C[0]);
      for(let t=1;t<=10;t++){const an=a0+(sw?1:-1)*Math.PI*t/10;pts.push([C[0]+r*Math.cos(an),C[1]+r*Math.sin(an)])}p=e}
  }
  return pts;
}
/* Espacio libre entre los signos de una palabra (cuanto más chico, más se pisan):
   - entre signos que no son vecinos, la menor distancia. Cuando entre dos signos solo hay círculos, los dos
     se tocan en el punto de unión: ese contacto no cuenta;
   - entre un círculo y el signo de al lado, solo cuenta si el signo lo cruza (lejos del punto donde se unen).
     Se les suma un margen, porque un círculo "dentro de la curva" se apoya pegado a ella sin pisarla. */
function clearance(segs,marks=[]){
  const S=segs.map(s=>{const pts=sampleD(s.d);let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const[x,y]of pts){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    return{pts,a:pts[0],z:pts[pts.length-1],k:s.k,box:[x0,y0,x1,y1]}});
  const closed=s=>Math.hypot(s.a[0]-s.z[0],s.a[1]-s.z[1])<.01;
  const md=(P,Q)=>{let m=Infinity;for(const p of P)for(const q of Q){const dd=Math.hypot(p[0]-q[0],p[1]-q[1]);if(dd<m)m=dd}return m};
  // si los rectángulos de dos signos están lejos, no hace falta medir punto por punto
  const lejos=(A,B)=>Math.max(A.box[0]-B.box[2],B.box[0]-A.box[2],A.box[1]-B.box[3],B.box[1]-A.box[3])>HOLGURA;
  let m=Infinity,worst=null;
  const anota=(d,ka,kb)=>{if(d<m){m=d;worst=[ka,kb]}};
  for(let i=0;i<S.length;i++)for(let j=i+2;j<S.length;j++){
    if(lejos(S[i],S[j]))continue;
    let P=S[i].pts,Q=S[j].pts;
    if(S.slice(i+1,j).every(closed)){const J=S[i].z,far=p=>Math.hypot(p[0]-J[0],p[1]-J[1])>3;P=P.filter(far);Q=Q.filter(far);if(!P.length||!Q.length)continue}
    anota(md(P,Q),S[i].k,S[j].k);
  }
  for(let i=0;i+1<S.length;i++){
    if(closed(S[i])===closed(S[i+1]))continue;   // solo círculo contra signo
    const J=S[i].z,far=p=>Math.hypot(p[0]-J[0],p[1]-J[1])>3.5;
    const P=S[i].pts.filter(far),Q=S[i+1].pts.filter(far);
    if(P.length&&Q.length)anota(md(P,Q)+2,S[i].k,S[i+1].k);
  }
  // el punto de la i no puede tocar ningún signo salvo su propio círculo
  for(const[kind,p,,owner]of marks){
    if(kind!=='dot'||owner===undefined)continue;
    for(const s of S)if(s.k!==owner&&!(p[0]<s.box[0]-HOLGURA||p[0]>s.box[2]+HOLGURA||p[1]<s.box[1]-HOLGURA||p[1]>s.box[3]+HOLGURA))anota(md([p],s.pts),owner,s.k);
  }
  clearance.worst=worst;   // entre qué signos está el peor choque
  return m;
}

/* Giro que necesita una s para continuar sin quiebre la curva vecina con la que gira [23]:
   si la curva viene antes, la s arranca en la dirección en que termina la curva; si viene después,
   la s termina en la dirección en que arranca la curva. */
const deg=v=>Math.atan2(v[1],v[0])*180/Math.PI,n180=a=>((a+540)%360)-180;
function alignRot(t){
  if(!t.align)return 0;
  const g=SIG[t.s],c=SIG[t.align.to];if(!g||!c)return 0;
  return t.align.side==='P'?n180(deg(c.dir)-deg(sdir(g))):n180(deg(sdir(c))-deg(g.dir));
}

/* Une los signos de una palabra en un solo trazo, ajustándola si algo se pisa. */
/* Cada palabra se arma una sola vez: si vuelve a aparecer (al redibujar o en otra sección), se reusa. */
const MEMO=new Map();
function build(tk0){
  const key=tk0.map(t=>[t.s,t.m||'',t.rev?1:0,t.lab].join(',')).join('|')+'#'+(tk0.notes||[]).map(n=>n.t).join(';');
  if(!MEMO.has(key)){if(MEMO.size>800)MEMO.clear();MEMO.set(key,buildRaw(tk0))}
  return MEMO.get(key);
}
function buildRaw(tk0){
  const tk=resolve(tk0);
  const isC=k=>tk[k]&&(SIG[tk[k].s]||HOOK[tk[k].s]);   // vecino con trazo: consonante o gancho
  const vars=[];
  tk.forEach((t,k)=>{
    if(CURV.has(t.s))vars.push({k,key:'rot',opts:[0,-25,25,-50,50,-75,75,-100,100]});   // la s puede seguir el movimiento, aun hacia arriba
    else if(HOOK[t.s])vars.push({k,key:'rot',opts:[0,-30,30,-60,60]});
    // las demás consonantes solo se inclinan un poco, como al escribir a mano, para seguir siendo reconocibles:
    // las rectas, muy poco (una n muy inclinada se confundiría con una t); las curvas, algo más
    else if(STRAIGHT.has(t.s))vars.push({k,key:'rot',opts:[0,-12,12]});
    else if(SIG[t.s])vars.push({k,key:'rot',opts:[0,-12,12,-25,25,-35,35]});
    if(VOW[t.s]&&(isC(k-1)||isC(k+1))){
      if(isC(k-1)&&isC(k+1))vars.push({k,key:'tan',opts:['P','B','N','O']});
      vars.push({k,key:'off',opts:[0,-30,30,-55,55]});
      if(VOW[t.s].dot||t.m==='dotunder')vars.push({k,key:'dot',opts:[0,-40,40,-70,70]});   // el punto, un poco a un costado (siempre debajo)
    }
  });
  // cuánto se aparta de la forma normal: girar una consonante cuesta más que girar una curvita o un gancho
  const soft=k=>CURV.has(tk[k].s)||!!HOOK[tk[k].s];
  const cost=adj=>Object.entries(adj).reduce((s,[k,a])=>s+Math.abs(a.rot||0)/(soft(k)?100:40)+(a.tan==='O'?.05:a.tan&&a.tan!=='P'?.15:0)+Math.abs(a.off||0)/100+Math.abs(a.dot||0)/150,0);
  const score=(g,adj)=>Math.min(g.clear,HOLGURA)-cost(adj)*.5;
  let adj={},cur=geom(tk,adj);cur.clear=clearance(cur.segs,cur.marks);
  if(cur.clear<HOLGURA&&vars.length){
    let best=score(cur,adj);
    const set=(base,v,o)=>({...base,[v.k]:{...(base[v.k]||{}),[v.key]:o}});
    const probar=a=>{const g=geom(tk,a);g.clear=clearance(g.segs,g.marks);const s=score(g,a);if(s>best+1e-6){best=s;adj=a;cur=g;return true}return false};
    // primero, de a un ajuste por vez
    const deAUno=()=>{for(let pass=0;pass<3&&cur.clear<HOLGURA;pass++){let mejoro=false;for(const v of vars)for(const o of v.opts)if(probar(set(adj,v,o)))mejoro=true;if(!mejoro)break}};
    deAUno();
    // si todavía se tocan, de a dos ajustes juntos (algunos casos necesitan mover dos cosas a la vez), solo con los
    // signos cercanos al choque, y otra vuelta de a uno
    if(cur.clear<2.4){
      clearance(cur.segs,cur.marks);const w=clearance.worst||[0,tk.length];
      const lo=Math.min(...w)-2,hi=Math.max(...w)+2,cerca=vars.filter(v=>v.k>=lo&&v.k<=hi);
      for(let i=0;i<cerca.length;i++)for(let j=i+1;j<cerca.length;j++)for(const o1 of cerca[i].opts)for(const o2 of cerca[j].opts)probar(set(set(adj,cerca[i],o1),cerca[j],o2));
      deAUno();
    }
  }
  const{d,marks,ends,segs}=cur;
  // [15] Si la primera consonante se escribe hacia abajo, su base descansa sobre el renglón
  //      (también cuando la precede una s, nota del [23]).
  let base=0;
  const ci=tk.findIndex(t=>SIG[t.s]);
  if(ci>=0){
    if(DOWN.has(tk[ci].s))base=ends[ci];
    else if(['s','s2','x'].includes(tk[ci].s)){const nj=tk.findIndex((t,j)=>j>ci&&SIG[t.s]);if(nj>0&&DOWN.has(tk[nj].s))base=ends[nj]}
  }
  // reglas usadas en la palabra, en el orden en que aparecen
  const notes=new Set(tk.notes);
  if(base)notes.add(R.base);
  tk.forEach(t=>{if(t.why)notes.add(t.why);if(t.cwhy)notes.add(t.cwhy)});
  return{d,marks,base,tk,segs,notes:[...notes],clear:cur.clear};
}

/* Arma el trazo con los ajustes indicados: adj[k] = {rot} para curvitas, {tan, off} para círculos. */
function geom(tk,adj){
  let p=[0,0],dir=[1,0],d='M 0 0';const marks=[],ends=[];
  const segs=[];   // el trazo de cada signo por separado, para señalarlo con el mouse
  const eff=tk.map((t,k)=>{const g=SIG[t.s]||HOOK[t.s];if(!g)return g;const rot=alignRot(t)+(adj[k]&&adj[k].rot||0);return rot?rotSig(g,rot):g});
  tk.forEach((t,k)=>{
    const g=eff[k],d0=d.length,p0=p;
    if(g){
      d+=' '+g.d;
      if(g.tick)marks.push(['tick',[p[0]+g.e[0]/2,p[1]+g.e[1]/2]]);
      if(t.m==='under')marks.push(['under',[p[0]+3.5,p[1]+10]]);
      p=[p[0]+g.e[0],p[1]+g.e[1]];dir=norm(g.dir);
    }else if(VOW[t.s]){
      const v=VOW[t.s],r=v.r,a=adj[k]||{};
      // el lado del círculo lo deciden las reglas, con las formas normales de los vecinos
      const P0=tk[k-1]&&SIG[tk[k-1].s]||null,N0=tk[k+1]&&SIG[tk[k+1].s]||null;
      let[turn,cwhy]=circleTurn(P0,N0);t.cwhy=cwhy;
      if(t.rev)turn=turn==='cw'?'ccw':'cw';
      // dónde se apoya: contra el signo anterior (P), el siguiente (N), entre los dos (B)
      // o del lado de afuera del ángulo (O: el centro del círculo sobre la bisectriz exterior)
      // para apoyarlo cuentan también los ganchos (el lado ya lo decidieron las reglas)
      const hasT=j=>tk[j]&&(SIG[tk[j].s]||HOOK[tk[j].s]),P=hasT(k-1)?eff[k-1]:null,N=hasT(k+1)?eff[k+1]:null;
      let tan=P?norm(P.dir):N?norm(sdir(N)):dir;
      if(a.tan==='N'&&N)tan=norm(sdir(N));
      else if(a.tan==='B'&&P&&N){const u=norm(P.dir),w=norm(sdir(N)),s=[u[0]+w[0],u[1]+w[1]];if(Math.hypot(s[0],s[1])>.3)tan=norm(s)}
      else if(a.tan==='O'&&P&&N){
        const u=norm(P.dir),w=norm(sdir(N)),o=[u[0]-w[0],u[1]-w[1]];
        if(Math.hypot(o[0],o[1])>.3){const on=norm(o);tan=turn==='cw'?[on[1],-on[0]]:[-on[1],on[0]]}
      }
      if(a.off)tan=rotV(tan,(turn==='cw'?-1:1)*a.off*Math.PI/180);
      const n=turn==='cw'?[-tan[1],tan[0]]:[tan[1],-tan[0]];
      const q=[2*r*n[0],2*r*n[1]],sw=turn==='cw'?1:0;
      if(v.notch){const m=[n[0]*r*.75,n[1]*r*.75];d+=` l ${f(m[0])} ${f(m[1])} l ${f(-m[0])} ${f(-m[1])}`} // [38, 39] círculo modificado
      d+=` a ${r} ${r} 0 0 ${sw} ${f(q[0])} ${f(q[1])} a ${r} ${r} 0 0 ${sw} ${f(-q[0])} ${f(-q[1])}`;
      const C=[p[0]+r*n[0],p[1]+r*n[1]];
      if(v.dot||t.m==='dotunder'){const th=(a.dot||0)*Math.PI/180,dr=r+3.4;marks.push(['dot',[C[0]+dr*Math.sin(th),C[1]+dr*Math.cos(th)],null,k])}   // punto debajo [2, 38, 39]
      if(t.m==='dotin')marks.push(['dot',C]);
      if(t.m==='inner')marks.push(['ring',C]);
      if(t.m==='under')marks.push(['under',[C[0],C[1]+r+5]]);
      if(t.m==='vbar')marks.push(['vbar',[C[0],C[1]+r+2.5]]);
    }
    if(d.length>d0)segs.push({d:`M ${f(p0[0])} ${f(p0[1])}${d.slice(d0)}`,t,k});
    ends[k]=p[1];
  });
  return{d,marks,ends,segs};
}
/* ======================= fin del motor ======================= */

function markEl([k,p,ch]){
  const [x,y]=p;
  if(k==='tick')return el('line',{x1:f(x),y1:f(y+8),x2:f(x),y2:f(y+14),class:'ink'});
  if(k==='under')return el('line',{x1:f(x-3),y1:f(y),x2:f(x+3),y2:f(y),class:'ink'});
  if(k==='vbar')return el('line',{x1:f(x),y1:f(y),x2:f(x),y2:f(y+5),class:'ink'});
  if(k==='ring')return el('circle',{cx:f(x),cy:f(y),r:2.4,class:'ink'});
  if(PSIG[k])return el('path',{d:PSIG[k].d(x,y),class:'ink'});
  if(k==='txt'){const t=el('text',{x:f(x),y:f(y+4),class:'pun'});t.textContent=ch;return t}
  return el('circle',{cx:f(x),cy:f(y),r:1.4,class:'dotf'});
}
/* Signos de puntuación propios de Gregg [11], dibujados desde (x, y), con y sobre el renglón. */
const PSIG={
  pt:{n:'Punto',desc:'rayita inclinada',w:7,d:(x,y)=>`M ${f(x)} ${f(y-3)} l 3.5 6`},
  qm:{n:'Interrogación',desc:'una x',w:9,d:(x,y)=>`M ${f(x)} ${f(y-3)} l 5 5 M ${f(x+5)} ${f(y-3)} l -5 5`},
  ap:{n:'Punto y aparte',desc:'un ángulo: >',w:9,d:(x,y)=>`M ${f(x)} ${f(y-7)} l 6 4 l -6 4`},
  gui:{n:'Guion',desc:'dos rayitas oblicuas',w:10,d:(x,y)=>`M ${f(x)} ${f(y+1)} l 3 -5 M ${f(x+4)} ${f(y+1)} l 3 -5`},
  raya:{n:'Raya',desc:'dos rayitas: =',w:12,d:(x,y)=>`M ${f(x)} ${f(y-3)} l 8 0 M ${f(x)} ${f(y+1)} l 8 0`},
  pa:{n:'Abre paréntesis',desc:'cruzado por una rayita',w:9,d:(x,y)=>`M ${f(x+4)} ${f(y-9)} q -5 6.5 0 13 M ${f(x-1)} ${f(y-2.5)} l 7 0`},
  pc:{n:'Cierra paréntesis',desc:'cruzado por una rayita',w:9,d:(x,y)=>`M ${f(x)} ${f(y-9)} q 5 6.5 0 13 M ${f(x-2)} ${f(y-2.5)} l 7 0`},
  caps:{n:'Mayúscula',desc:'dos rayitas oblicuas debajo de la palabra',w:0,d:(x,y)=>`M ${f(x)} ${f(y)} l 3 -4 M ${f(x+4)} ${f(y)} l 3 -4`}
};
const PCHAR={'.':'pt','?':'qm','-':'gui','—':'raya','–':'raya','(':'pa',')':'pc'};
/* Agrega a la palabra un signo de puntuación (o la marca de mayúscula), con su zona para el mouse. */
function addMark(it,key,x,y,ch){
  const P=PSIG[key];
  it.mk.appendChild(markEl([P?key:'txt',[x,y],ch]));
  it.phits.push({d:P?P.d(x,y):`M ${f(x+2)} ${f(y-6)} l 0 9`,info:{p:key,ch}});
  // la puntuación es un signo, no una regla: no se anota en "Reglas que se usaron"
}
/* Puntuación [11]: punto \, interrogación x; los demás signos como en la escritura común. Devuelve el ancho. */
function punct(it,str,x,y){
  let cx=x;
  for(const ch of str){
    if(ch==='.'&&str.includes('?'))continue;   // punto e interrogación juntos: se omite el punto
    const key=PCHAR[ch];
    if(key){addMark(it,key,cx,y);cx+=PSIG[key].w}
    else if(ch.trim()){addMark(it,'txt',cx,y,ch);cx+=6}
  }
  return cx-x;
}
function wordG(tk){
  const g=el('g'),{d,marks,base,segs,notes}=build(tk),path=el('path',{d,class:'ink'}),mk=el('g',{class:'mk'});
  marks.forEach(m=>mk.appendChild(markEl(m)));g.appendChild(path);g.appendChild(mk);
  return{g,path,mk,base,segs,notes:[...notes],phits:[]};   // copia: la palabra guardada no se modifica
}
/* Agrega a una palabra ya armada:
   - el modelo: una copia tenue que se ve debajo mientras se anima (si el papel tiene la clase "ghosted");
   - las zonas sensibles de cada signo, para mostrar qué es al pasar el mouse. */
function extras(it,word){
  const gp=it.path.cloneNode();gp.setAttribute('class','ink gh');
  const gm=it.mk.cloneNode(true);gm.setAttribute('class','gh');
  it.g.insertBefore(gm,it.g.firstChild);it.g.insertBefore(gp,it.g.firstChild);
  const hits=el('g',{class:'hits'});
  it.segs.forEach(s=>{const h=el('path',{d:s.d,class:'hit'});h._info={word,t:s.t};hits.appendChild(h)});
  it.phits.forEach(s=>{const h=el('path',{d:s.d,class:'hit'});h._info={word,...s.info};hits.appendChild(h)});
  it.g.appendChild(hits);it.g.classList.add('word');
}
/* Dibuja un texto en el papel. Se ven también el renglón de arriba y el de abajo.
   o.words === false: sin señalar signos ni retrazar palabras con el mouse (para el ejercicio de leer). */
function layout(svg,text,W,o={}){
  svg.innerHTML='';
  const L=o.L||LINE,mx=o.mx||28,gap=o.gap||22,top=(o.above??1.35)*L,bot=(o.below??1.35)*L;
  const paper=el('g');svg.appendChild(paper);
  const items=[];let x=mx,row=0,low=0;
  for(const raw of text.split(/\s+/).filter(Boolean)){
    const m=raw.match(/^([^a-záéíóúüñ]*)(.*?)([^a-záéíóúüñ]*)$/i);
    const core=m[2],tk=phon(core);if(!tk.length)continue;
    const it=wordG(tk);svg.appendChild(it.g);
    const bb0=it.path.getBBox();
    if(/^[A-ZÁÉÍÓÚÜÑ]/.test(core))addMark(it,'caps',bb0.x+1,it.base+10);
    if(m[1])punct(it,m[1],bb0.x-4-9*m[1].length,it.base);
    if(m[3])punct(it,m[3],bb0.x+bb0.width+5,it.base);
    it.notes=[...new Set(it.notes)];
    if(o.words!==false)extras(it,core);
    const bb=it.g.getBBox();
    if(x+bb.width>W-mx&&x>mx){row++;x=mx}
    it._pos={x,row,bb};
    x+=bb.width+gap;
    if(o.words!==false)it.g.insertBefore(el('rect',{x:f(bb.x-4),y:f(bb.y-4),width:f(bb.width+8),height:f(bb.height+8),class:'hitbox'}),it.g.firstChild);
    const item={...it,word:core,tk};it.g._it=item;
    items.push(item);
  }
  // Renglón de cada fila: si las palabras de una fila bajan tanto que tocarían las de la siguiente,
  // la siguiente pasa a otro renglón del papel (como al escribir a mano, se deja un renglón libre).
  const up=[],dn=[];   // cuánto sube y cuánto baja cada fila respecto de su renglón
  items.forEach(({_pos:{row,bb},base})=>{up[row]=Math.min(up[row]??0,bb.y-base);dn[row]=Math.max(dn[row]??0,bb.y+bb.height-base)});
  const ys=[top];
  for(let r=1;r<=row;r++){let y=ys[r-1]+L;while(y+(up[r]??0)<ys[r-1]+(dn[r-1]??0)+6)y+=L;ys.push(y)}
  items.forEach(it=>{
    const{x:px,row:r,bb}=it._pos,y=ys[r];
    it.g.setAttribute('transform',`translate(${f(px-bb.x)},${f(y-it.base)})`);
    low=Math.max(low,y-it.base+bb.y+bb.height);
  });
  if(o.words!==false){
    // tocar una palabra la vuelve a trazar; tocar el papel fuera de las palabras llama a o.onPaper
    svg.onclick=e=>{const g=e.target.closest&&e.target.closest('.word');if(g){finish(items);play(svg,[g._it],spd())}else if(o.onPaper)o.onPaper()};
    hoverTips(svg);
  }
  const H=Math.max(ys[ys.length-1]+bot,Math.ceil(low+12));
  if(o.fit)W=Math.max(o.fit,Math.ceil(x-gap+mx));   // papel a la medida del texto, en una sola línea
  svg.setAttribute('viewBox',`0 0 ${W} ${f(H)}`);
  for(let y=top%L;y<=H;y+=L)paper.appendChild(el('line',{x1:0,x2:W,y1:f(y),y2:f(y),class:'rl'}));
  paper.appendChild(el('line',{x1:mx-12,x2:mx-12,y1:0,y2:f(H),class:'mg'}));
  svg._H=H;
  return items;
}
function drawSign(svg,key,[w,h]){
  svg.innerHTML='';
  const under=el('g');svg.appendChild(under);
  let it;
  if(PSIG[key]){   // signo de puntuación: un solo trazo, sin marcas
    const g=el('g'),path=el('path',{d:PSIG[key].d(0,0),class:'ink'}),mk=el('g',{class:'mk'});
    g.append(path,mk);it={g,path,mk,base:0};
  }else it=wordG([{s:key,lab:key}]);
  svg.appendChild(it.g);
  it.g.setAttribute('transform',`translate(0,${f(-it.base)})`);
  const bb=it.g.getBBox(),vx=bb.x+bb.width/2-w/2,vy=Math.min(bb.y-it.base+bb.height/2-h/2,-h*.25);
  svg.setAttribute('viewBox',`${f(vx)} ${f(Math.max(vy,-h+12))} ${w} ${h}`);
  under.appendChild(el('line',{x1:vx,x2:vx+w,y1:0,y2:0,class:'rl'}));
  return it;
}
/* Anima el trazo con un lápiz. Se anima aunque el sistema pida reducir el movimiento:
   ver cómo y en qué dirección se traza cada signo es justamente lo que la página enseña. */
function play(svg,items,spd){
  const id=svg._run=(svg._run||0)+1;
  items.forEach(it=>{const L=it.path.getTotalLength();it.L=L;it.path.style.strokeDasharray=`${L} ${L}`;it.path.style.strokeDashoffset=L;it.mk.style.opacity=0});
  if(!items.length)return;
  svg._playing=true;
  const pen=svg._pen||(svg._pen=el('circle',{r:2.6,class:'pen'}));
  let i=0;
  const step=()=>{
    if(svg._run!==id)return;
    if(i>=items.length){pen.remove();svg._playing=false;return}
    const it=items[i];it.g.appendChild(pen);
    const dur=Math.max(260,it.L*24/spd),t0=performance.now();
    const tick=now=>{
      if(svg._run!==id)return;
      const t=Math.min(1,(now-t0)/dur);
      it.path.style.strokeDashoffset=it.L*(1-t);
      const pt=it.path.getPointAtLength(it.L*t);pen.setAttribute('cx',pt.x);pen.setAttribute('cy',pt.y);
      if(t<1)requestAnimationFrame(tick);else{it.path.style.strokeDasharray='';it.path.style.strokeDashoffset='';it.mk.style.opacity=1;i++;setTimeout(step,200)}   // al terminar, el trazo queda completo y normal
    };
    requestAnimationFrame(tick);
  };
  step();
}

/* ======================= INTERFAZ ======================= */
const GROUPS=[
  {t:'Curvas horizontales',items:[['k','k','ca, co, cu, que, qui'],['g','g','ga, go, gu, gue, gui'],['r','r','curva corta'],['l','l','como r, larga'],['rr','rr','r + rayita']]},
  {t:'Rectas',items:[['n','n','recta corta'],['ñ','ñ','n + rayita'],['m','m','recta larga'],['t','t','corta, sube'],['d','d','larga, sube']]},
  {t:'Hacia abajo',items:[['p','p','curva corta'],['b','b','curva larga'],['f','f','curva corta'],['v','v','curva larga'],['ch','ch','recta corta'],['j','j','ja, ge, gi']]},
  {t:'Curvitas',items:[['s','s','como una coma'],['s2','s','la otra forma'],['x','x','s modificada'],['y','y / ll','horaria'],['y2','y / ll','junto a o, r, l']]},
  {t:'Vocales',items:[['a','a','círculo grande'],['e','e','círculo chico'],['i','i','chico + punto'],['ai','ai / ae','grande modificado'],['ei','ei','chico modificado'],['o','o','gancho'],['os','o','acostada'],['u','u','gancho'],['us','u','acostada']]},
  // [11] solo los signos propios de Gregg; los demás se escriben como en la escritura común
  {t:'Puntuación',items:[['pt','.','punto'],['qm','?','interrogación'],['ap','¶','punto y aparte'],['gui','-','guion'],['raya','—','raya'],['pa','( )','paréntesis'],['caps','Aa','mayúscula, debajo']]}
];
const ALPHA=GROUPS.flatMap(g=>g.items);
const WORDS=['mamá','nene','mima','lima','cama','gato','pato','dedo','sopa','foca','vaca','beso','techo','jugo','llave','perro','niño','taxi','queso','guitarra','hoy','mesa','luna','rosa','nube','tomate','pelota','cielo','agua','piano','gente','calle','nido','mono','dama','lago','rana','caja','fideo','aire','reina','muro','risa','vaso','arma','alto','playa'];
const lab=t=>t.lab==='y'?'y/ll':t.lab;
const spd=()=>+$('#spd').value;
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const finish=items=>items.forEach(it=>{it.path.style.strokeDasharray='';it.path.style.strokeDashoffset='';it.mk.style.opacity=1});
/* Ancho del papel en unidades del trazo, para que la escala sea parecida en cualquier pantalla. */
const fitW=(svg,min=240,max=560)=>Math.round(Math.min(max,Math.max(min,(svg.parentElement.clientWidth||600)/2)));

/* Las reglas remiten a la sección Reglas de la página: su número es su posición en esa lista. */
const RULE_IDS=$$('.rules > li').map(li=>li.id.slice(2));
const ruleNum=key=>RULE_IDS.indexOf(key)+1;
const ruleTitle=key=>{const h=$(`#r-${key} h2`);return h?h.textContent:''};
function ruleLink(key){
  const a=document.createElement('a');a.className='rref';a.href=`#reglas/${key}`;
  a.textContent=`Regla ${ruleNum(key)}`;a.title=`Ver la regla “${ruleTitle(key)}”`;
  return a;
}

/* Cartelito al pasar el mouse por un signo: qué palabra, qué signo y por qué tiene esa forma. */
const NAMES={};GROUPS.forEach(g=>g.items.forEach(([k,l,d])=>{NAMES[k]=d}));
function tipText(info){
  if(info.p==='txt')return[info.word,info.ch,'como en la escritura común',[]];
  if(info.p)return[info.word,PSIG[info.p].n,PSIG[info.p].desc,[]];
  const t=info.t,rules=[t.why,t.cwhy].filter(Boolean).map(n=>`Regla ${ruleNum(n.r)} · ${n.t}`);
  return[info.word,t.lab==='y'?'y / ll':t.lab,NAMES[t.s]||'',rules];
}
const tip=document.createElement('div');tip.className='tip';tip.hidden=true;document.body.appendChild(tip);
function moveTip(e){tip.style.left=Math.max(8,Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(e.clientY+20)+'px'}
function hoverTips(svg){
  if(svg._tips)return;svg._tips=1;
  let on=null;
  const off=()=>{if(on)on.classList.remove('on');on=null;tip.hidden=true};
  svg.addEventListener('pointerover',e=>{
    const h=e.target.closest('.hit');if(!h||h===on)return;off();on=h;h.classList.add('on');
    const[w,l,d,rules]=tipText(h._info),s=document.createElement('small'),b=document.createElement('b');
    s.textContent=w;b.textContent=l;tip.replaceChildren(s,b,d?' · '+d:'');
    rules.forEach(r=>{const p=document.createElement('span');p.className='tip-rule';p.textContent=r;tip.appendChild(p)});
    tip.hidden=false;moveTip(e);
  });
  svg.addEventListener('pointermove',e=>{if(on)moveTip(e)});
  svg.addEventListener('pointerout',e=>{if(on&&!(e.relatedTarget&&on.contains(e.relatedTarget))&&e.target.closest('.hit')===on)off()});
  svg.addEventListener('pointerleave',off);
}

/* escribir */
let main=[],mainW=0;
function layoutMain(){
  const svg=$('#stage');mainW=fitW(svg);
  main=layout(svg,$('#txt').value||'',mainW);
  const ul=$('#words');ul.innerHTML='';
  main.forEach(it=>{
    const li=document.createElement('li'),b=document.createElement('button'),w=document.createElement('b'),s=document.createElement('span');
    b.type='button';w.textContent=it.word;s.textContent=it.tk.map(lab).join(' · ');
    b.setAttribute('aria-label',`Trazar solo “${it.word}”: ${s.textContent}`);
    b.append(w,s);b.addEventListener('click',()=>{finish(main);play(svg,[it],spd())});
    li.appendChild(b);ul.appendChild(li);
  });
  showUsed();
}
/* "Reglas que se usaron": cada regla, una vez, con las palabras donde se aplicó,
   en el orden de la sección Reglas; el número enlaza a esa regla. */
function showUsed(){
  const by=new Map();
  main.forEach(it=>it.notes.forEach(n=>{if(!by.has(n))by.set(n,new Set());by.get(n).add(it.word)}));
  const ul=$('#used');ul.innerHTML='';
  [...by.keys()].sort((a,b)=>ruleNum(a.r)-ruleNum(b.r)).forEach(n=>{
    const li=document.createElement('li'),t=document.createElement('span'),w=document.createElement('i');
    t.textContent=n.t;w.textContent=[...by.get(n)].join(', ');
    li.append(ruleLink(n.r),' ',t,' — ',w);ul.appendChild(li);
  });
  $('#usedBox').hidden=!by.size;
}
function drawMain(){layoutMain();play($('#stage'),main,spd())}
$('#f1').addEventListener('submit',e=>{e.preventDefault();drawMain()});
$('#again').addEventListener('click',()=>play($('#stage'),main,spd()));
/* opción: animar desde cero o sobre el modelo (el trazo completo en gris) */
const eg=$('#eghost');eg.checked=store.get('gregg.ghost.e','0')==='1';
const setEG=()=>{$('#stage').classList.toggle('ghosted',eg.checked);store.set('gregg.ghost.e',eg.checked?'1':'0')};
eg.addEventListener('change',setEG);setEG();
new ResizeObserver(()=>requestAnimationFrame(()=>{const s=$('#stage');if($('#p-escribir').hidden||!mainW||fitW(s)===mainW)return;const again=s._playing;layoutMain();if(again)play(s,main,spd())})).observe($('#stage').parentElement);

/* opción: o final [6] */
const of=$('#ofinal');
OPT.oFinal=store.get('gregg.ofinal','1')==='1';of.checked=OPT.oFinal;
of.addEventListener('change',()=>{
  OPT.oFinal=of.checked;store.set('gregg.ofinal',of.checked?'1':'0');
  if(mainW)drawMain();
  if(lw)lItems=layout($('#lsvg'),lw,fitW($('#lsvg')),{words:false});
  if(tDone)loadT();
  rulesDone=false;if(cur==='reglas')initRules();
  if(alfaDone)drawCambios();
});

/* alfabeto al costado */
const tog=$('#alfaTog');let alfaDone=false;
function initAlfa(){
  const box=$('#alfaBody');
  GROUPS.forEach(g=>{
    const h=document.createElement('h3'),grid=document.createElement('div');
    h.textContent=g.t;grid.className='mini';box.append(h,grid);
    const signs=g.items.map(([k,l,desc])=>{
      const b=document.createElement('button');b.type='button';b.className='sign';b.title=`${l}: ${desc}`;b.setAttribute('aria-label',`${l}: ${desc}`);
      const svg=el('svg',{'aria-hidden':'true'}),t=document.createElement('b'),sm=document.createElement('small');
      t.textContent=l;sm.textContent=desc;b.append(svg,t,sm);grid.appendChild(b);
      const it=drawSign(svg,k,[64,52]);
      b.addEventListener('click',()=>play(svg,[it],2));
      return{svg,it};
    });
    fitGroup(signs);
  });
  // al final, las reglas que cambian la forma de los signos según lo que tienen al lado
  const h=document.createElement('h3'),p=document.createElement('p'),ul=document.createElement('ul');
  h.textContent='Cómo cambian al unirse';
  p.className='note';p.textContent='Algunas reglas cambian la forma de un signo según lo que tiene al lado. Tocá un ejemplo para verlo trazarse.';
  ul.className='cambios';ul.id='cambios';
  box.append(h,p,ul);
  drawCambios();
}
/* Reglas de la sección Reglas que cambian cómo se escribe un signo: [id de la regla, resumen, ejemplo]. */
const CAMBIOS=[
  ['direccion','Si la palabra empieza con un signo que baja, empieza más arriba: ese signo termina sobre el renglón.','bebe uva'],
  ['ganchos','La o se acuesta antes de n, m, r, l. La u se acuesta después de n o m.','mona muro'],
  ['circulos','El círculo va dentro de las curvas; junto a rectas, en sentido horario; donde dos signos forman ángulo, por fuera.','cala tren'],
  ['s','La s tiene dos formas: junto a una curva, la que gira igual; con t, d, n, m, la que forma un ángulo agudo.','risa mesa'],
  ['y','La y/ll va en sentido horario; junto a o, r, l, en sentido contrario.','haya playa'],
  ['juntas','ia, ea, ie, ai, ei y la u antes de otra vocal tienen marcas propias.','piano aire'],
  ['reves','a, e, i seguidas de r: el círculo se traza al revés y la r no se escribe.','arma mar'],
  ['omite','La o final sin acento (si está activada la opción) y la l de al + consonante no se escriben.','gato alto']
];
function drawCambios(){
  const ul=$('#cambios');if(!ul)return;ul.innerHTML='';
  CAMBIOS.forEach(([id,txt,ej])=>{
    const li=document.createElement('li'),b=document.createElement('b'),p=document.createElement('p');
    const svg=el('svg',{class:'ej-mini',role:'img','aria-label':'Ejemplo: '+ej});
    b.append(ruleTitle(id),' ',ruleLink(id));p.textContent=txt;li.append(b,p,svg);ul.appendChild(li);
    const items=layout(svg,ej,1000,{mx:18,gap:18,above:1.05,below:1.05,fit:120,onPaper:()=>play(svg,items,2)});
    svg.style.width=Math.round(svg.viewBox.baseVal.width*1.05)+'px';   // misma escala en todos los ejemplos
  });
}
/* Agranda los signos de un grupo lo más que entre en la cajita, con la misma escala para todo el grupo
   (así se sigue viendo cuál es corto y cuál largo). */
function fitGroup(signs){
  const r=signs[0].svg.getBoundingClientRect(),bw=r.width||80,bh=r.height||46,asp=bw/bh,pad=4;
  let W=0,H=0;
  signs.forEach(s=>{s.bb=s.it.g.getBBox();W=Math.max(W,s.bb.width+2*pad);H=Math.max(H,s.bb.height+2*pad)});
  W=Math.max(W,H*asp,bw/2.4);H=W/asp;   // como mucho, 2,4 px por unidad
  signs.forEach(({svg,it,bb})=>{
    const vx=bb.x+bb.width/2-W/2,vy=bb.y-it.base+bb.height/2-H/2;
    svg.setAttribute('viewBox',`${f(vx)} ${f(vy)} ${f(W)} ${f(H)}`);
    const line=svg.querySelector('.rl');line.setAttribute('x1',f(vx));line.setAttribute('x2',f(vx+W));
    svg.style.setProperty('--sw',f(2.3*W/bw));   // mismo grosor en pantalla en todos los grupos, sea cual sea la escala
  });
}
function setAlfa(open){
  document.body.classList.toggle('alfa-closed',!open);tog.setAttribute('aria-expanded',String(open));
  tog.querySelector('span').textContent=open?'Ocultar':'Mostrar';
  store.set('gregg.alfa',open?'1':'0');
  if(open&&!alfaDone){alfaDone=true;initAlfa()}
}
tog.addEventListener('click',()=>setAlfa(document.body.classList.contains('alfa-closed')));
setAlfa(store.get('gregg.alfa',matchMedia('(min-width: 900px)').matches?'1':'0')==='1');

/* practicar: reconocer */
const qs={ok:0,n:0,cur:null,it:null};
function newQ(){
  const c=qs.cur=rnd(ALPHA);
  qs.it=drawSign($('#qsvg'),c[0],[96,64]);play($('#qsvg'),[qs.it],2);
  const set=new Set([c[1]]);while(set.size<4)set.add(rnd(ALPHA)[1]);
  const opts=[...set].sort(()=>Math.random()-.5);
  const box=$('#opts');box.innerHTML='';$('#qmsg').textContent='';
  opts.forEach(o=>{const b=document.createElement('button');b.className='ghost';b.type='button';b.textContent=o;
    b.addEventListener('click',()=>{
      qs.n++;const good=o===c[1];if(good)qs.ok++;
      const m=$('#qmsg');m.className='msg '+(good?'ok':'bad');m.textContent=good?`¡Bien! Es “${c[1]}”: ${c[2]}.`:`Era “${c[1]}”: ${c[2]}.`;
      box.querySelectorAll('button').forEach(x=>x.disabled=true);
      $('#qscore').textContent=`${qs.ok} de ${qs.n}`;
    });box.appendChild(b)});
}
$('#qnext').addEventListener('click',newQ);
$('#qsvg').addEventListener('click',()=>qs.it&&play($('#qsvg'),[qs.it],2));

/* practicar: leer */
let lw='',lItems=[],lNext=0,lHint=0;
const key=s=>phon(s).map(t=>t.s+(t.m||'')+(t.rev?'r':'')).join('|');
function newL(){
  clearTimeout(lNext);
  let w;do{w=rnd(WORDS)}while(w===lw&&WORDS.length>1);lw=w;
  lItems=layout($('#lsvg'),lw,fitW($('#lsvg')),{words:false});play($('#lsvg'),lItems,2);
  $('#lin').value='';setL('','');lHint=0;$('#lhint').textContent='Pista';
}
function setL(t,c){const m=$('#lmsg');m.textContent=t;m.className='msg '+c}
const sounds=w=>phon(w).map(lab).join(' · ');
$('#f2').addEventListener('submit',e=>{
  e.preventDefault();const a=$('#lin').value;
  if(!a.trim()){setL('Escribí una respuesta primero.','bad');return}
  clearTimeout(lNext);
  // al acertar, pasa sola a la siguiente palabra a los 2 segundos
  if(strip(a)===strip(lw)){setL('¡Exacto!','ok');lNext=setTimeout(newL,2000)}
  else if(key(a)===key(lw)){setL(`Se escribe igual en Gregg. La palabra era “${lw}”.`,'ok');lNext=setTimeout(newL,2000)}
  else setL('Todavía no. Probá con la pista.','bad');
});
$('#lin').addEventListener('input',()=>{if($('#lmsg').classList.contains('bad'))setL('','')});
// la pista muestra los sonidos de a uno: cada toque revela el siguiente
$('#lhint').addEventListener('click',()=>{
  const all=phon(lw).map(lab);lHint=Math.min(lHint+1,all.length);
  setL('Sonidos: '+all.map((x,i)=>i<lHint?x:'_').join(' · '),'');
  $('#lhint').textContent=lHint<all.length?`Pista (${lHint}/${all.length})`:'Pista';
});
$('#lshow').addEventListener('click',()=>setL(`Dice “${lw}”: ${sounds(lw)}`,''));
$('#lnext').addEventListener('click',newL);
$('#lsvg').addEventListener('click',()=>play($('#lsvg'),lItems,2));

/* practicar: trazar */
const cv=$('#cv'),cx=cv.getContext('2d');let tItems=[],drawing=false,tDone=false;
function sizeCv(){const r=cv.getBoundingClientRect(),dpr=devicePixelRatio||1;cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);cx.setTransform(dpr,0,0,dpr,0,0)}
new ResizeObserver(()=>requestAnimationFrame(sizeCv)).observe(cv);
function loadT(){
  const w=$('#tin').value.trim().split(/\s+/)[0]||'mamá',svg=$('#tsvg'),W=fitW(svg,200,420);
  svg.classList.add('faint');
  tItems=layout(svg,w,W,{mx:26});
  $('#tpad').style.aspectRatio=`${W} / ${f(svg._H)}`;
  cx.clearRect(0,0,cv.width,cv.height);
}
const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{drawing=true;cv.setPointerCapture(e.pointerId);const[x,y]=pos(e);cx.strokeStyle=getComputedStyle(cv).color;cx.lineWidth=3;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+.1,y);cx.stroke()});
cv.addEventListener('pointermove',e=>{if(!drawing)return;const[x,y]=pos(e);cx.lineTo(x,y);cx.stroke()});
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,()=>drawing=false));
$('#f3').addEventListener('submit',e=>{e.preventDefault();loadT()});
const tg=$('#tghost');tg.checked=store.get('gregg.ghost.t','1')==='1';
tg.addEventListener('change',()=>{store.set('gregg.ghost.t',tg.checked?'1':'0');$('#tsvg').classList.toggle('ghosted',tg.checked)});
$('#tanim').addEventListener('click',()=>{
  $('#tpad').classList.remove('hidemodel');$('#tmodel').textContent='Ocultar modelo';
  const s=$('#tsvg');s.classList.remove('faint');s.classList.toggle('ghosted',tg.checked);   // desde cero, o sobre el modelo
  play(s,tItems,spd());
});
$('#tmodel').addEventListener('click',e=>{const h=$('#tpad').classList.toggle('hidemodel');e.currentTarget.textContent=h?'Mostrar modelo':'Ocultar modelo'});
$('#tclear').addEventListener('click',()=>cx.clearRect(0,0,cv.width,cv.height));

/* practicar: elegir ejercicio */
const MODES={reco:()=>{if(!qs.cur)newQ()},leer:()=>{if(!lw)newL()},trazar:()=>{if(!tDone){tDone=true;loadT()}}};
let mode='reco';
function setMode(m){
  mode=m;
  $$('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m)));
  $$('.mode').forEach(d=>d.hidden=d.id!==m);
  MODES[m]();
}
$$('.seg button').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));

/* reglas: ejemplos dibujados */
let rulesDone=false;
function initRules(){
  if(rulesDone)return;rulesDone=true;
  $$('.ej').forEach(svg=>{
    // tocar una palabra la retraza; tocar el papel, todo el ejemplo
    const items=layout(svg,svg.dataset.ej,1000,{mx:22,gap:20,above:1.15,below:1.15,fit:150,onPaper:()=>play(svg,items,2)});
    svg.style.width=Math.round(svg.viewBox.baseVal.width*1.25)+'px';   // misma escala en todos los ejemplos
  });
}

/* secciones: cada una tiene su dirección (#escribir, #practicar, #reglas) */
const ROUTES={
  escribir:()=>{if(!mainW)drawMain();else if(fitW($('#stage'))!==mainW)layoutMain()},
  practicar:()=>setMode(mode),
  reglas:initRules
};
const TITLES={escribir:'Taquigrafía Gregg en español',practicar:'Practicar · Gregg en español',reglas:'Las reglas · Gregg en español'};
let cur=null;
function route(){
  let[id,sub]=location.hash.slice(1).split('/');      // #reglas/ganchos: la sección Reglas, en la regla "ganchos"
  if(id==='alfabeto'){setAlfa(true);id='escribir'}   // la vieja sección Alfabeto ahora está al costado
  if(cur&&id&&!(id in ROUTES))return;               // otros anclajes (como “Ir al contenido”) no cambian de sección
  const r=id in ROUTES?id:'escribir';
  $$('.page').forEach(p=>p.hidden=p.id!=='p-'+r);
  $$('nav a').forEach(a=>a.dataset.r===r?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=TITLES[r];
  if(cur&&cur!==r)scrollTo(0,0);
  tip.hidden=true;cur=r;ROUTES[r]();
  const li=sub&&$(`#r-${sub}`);
  if(li){li.scrollIntoView({block:'center'});li.classList.remove('flash');void li.offsetWidth;li.classList.add('flash')}
}
addEventListener('hashchange',route);
route();
}
