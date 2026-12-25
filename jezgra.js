// Jezgra: otključavanje, tečaj, izbor, unos i liste. Ovdje nema nijedne stope ni imena: sve stiže iz šifriranog podaci.bin.
import {sredi,umetni} from './broj.js';
export const $=id=>document.getElementById(id);
const KK='ts.kljuc', KI='ts.izbor', KT='ts.tecaj', KP='ts.postavke';
const pamti=(k,v)=>{try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));}catch{}};
const citaj=(k,z=null)=>{try{const v=localStorage.getItem(k);return v==null?z:JSON.parse(v);}catch{return z;}};
const prisilno=/[?&]pokret\b/.test(location.search);   // probni prekidač: pokret i kad je u sustavu ugašen
export const mirno=()=>!prisilno&&matchMedia('(prefers-reduced-motion:reduce)').matches;
export const sada=()=>window.__t??performance.now();   // __t: ručni sat za snimanje sličica
const uTijeku=new Map(); let slicica=0;
// Svaki pokret je funkcija vremena, 0 do 1. Ako je pokret ugašen, odmah vrijedi kraj.
export function pokret(kljuc,ms,f,kraj){ if(mirno()||document.hidden){ uTijeku.delete(kljuc); f(1); kraj?.(); return; } uTijeku.set(kljuc,{t0:sada(),ms,f,kraj}); f(0); slicica||=requestAnimationFrame(krug); }
export const prekini=k=>uTijeku.delete(k);
function krug(){ slicica=0; const t=sada(); for(const [k,a] of [...uTijeku]){ if(uTijeku.get(k)!==a) continue; const p=Math.min(1,Math.max(0,(t-a.t0)/a.ms)); a.f(p); if(p===1&&uTijeku.get(k)===a){ uTijeku.delete(k); a.kraj?.(); } } if(uTijeku.size) slicica||=requestAnimationFrame(krug); }
export const izlaz=p=>1-(1-p)**4, blago=p=>p<1/2?4*p**3:1-(2-2*p)**3/2, dio=(p,a,b)=>Math.min(1,Math.max(0,(p-a)/(b-a))), mijesaj=(a,b,p)=>a+(b-a)*p;
export const siguran=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export let P=null, u=null, rez=null;
let tecajInfo=null, V=null, bezMreze=false;

/* ── otključavanje ── */
const kljucIz=s=>{const m=/(?:^|[#&?])k=([\w-]{43})(?![\w-])/.exec(s)||/^\s*([\w-]{43})\s*$/.exec(s);return m?m[1]:null;};
async function otkljucaj(k){
  if(!crypto.subtle||typeof DecompressionStream==='undefined') throw Error('stari');
  const o=await fetch('podaci.bin').catch(()=>null); if(!o||!o.ok) throw Error('mreza');
  const b=new Uint8Array(await o.arrayBuffer());
  const sirovi=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
  const ck=await crypto.subtle.importKey('raw',sirovi,'AES-GCM',false,['decrypt']);
  const zip=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0, 12)},ck,b.subarray(12));
  return JSON.parse(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
function zakljucano(razlog){
  $('app').hidden=true; $('brava').hidden=false;
  $('brava-naslov').textContent=razlog==='krivi'?'Ova poveznica više ne vrijedi':razlog==='mreza'?'Podaci nisu stigli':razlog==='stari'?'Treba noviji iPhone sustav':'Zaključano';
  $('brava-tekst').textContent=razlog==='krivi'?'Ključ je promijenjen ili poveznica nije cijela. Zatraži novu i zalijepi je ovdje.'
    :razlog==='mreza'?'Provjeri internet i otvori ponovno. Nakon prvog otvaranja radi i bez njega.':razlog==='stari'?'Aplikacija radi na iOS-u 16.4 i novijem. Ažuriraj sustav pa otvori poveznicu ponovno.':naZaslonu()?'Treba samo jednom: kopiraj poslanu poveznicu i zalijepi je ovdje. Aplikacija je dalje pamti.':'Otvori cijelu poveznicu koja ti je poslana. Ako je imaš kopiranu, zalijepi je ovdje.';
}
async function kreni(){
  let k=kljucIz(location.hash), star=null; try{star=kljucIz(localStorage.getItem(KK)||'');}catch{}
  if(!k&&star){ k=star; history.replaceState(null,'',location.pathname+'#k='+k); }   // da „Dodaj na početni zaslon” ponese ključ
  if(!k) return zakljucano();
  let t; try{ t=await otkljucaj(k).catch(e=>{ if(!star||star===k||e.message==='mreza'||e.message==='stari') throw e; return otkljucaj(star).then(r=>{ k=star; history.replaceState(null,'',location.pathname+'#k='+k); return r; }); }); }catch(e){ return zakljucano(['mreza','stari'].includes(e.message)?e.message:'krivi'); }
  try{localStorage.setItem(KK,k);}catch{}
  P=new Function(t.js)(); pocetniTecaj(t.tecaj); vratiPostavke(); vratiIzbor();
  $('brava').hidden=true; $('app').hidden=false; await document.fonts.load('600 20px IS').catch(()=>{}); V.pripremi(); racunaj(true); svjezTecaj();
}

/* ── tečaj: ECB, a za valute koje ECB ne objavljuje drugi javni izvor ── */
const danas=()=>new Date().toLocaleDateString('sv');
const rucni=()=>Object.fromEntries(Object.entries(citaj(KP,{}).fx||{}).filter(([,x])=>x&&x.v>0&&x.dan===danas()).map(([c,x])=>[c,x.v]));   // upisani tečaj vrijedi samo taj dan
const javni=c=>c==='EUR'?1:c==='BAM'?P.zadano.fx.BAM:tecajInfo.ecb?.[c]??tecajInfo.ostalo?.[c];
function primijeniTecaj(t){
  for(const c of Object.keys(P.zadano.fx)){ if(c==='EUR'||c==='BAM') continue; const v=t.ecb?.[c]??t.ostalo?.[c]; if(v>0) P.STATE.fx[c]=v; }
  tecajInfo=t; Object.assign(P.STATE.fx,rucni());
}
function pocetniTecaj(t0){ const s=citaj(KT); primijeniTecaj(s&&s.datum>=t0.datum?s:t0); }
const mreza=nema=>{ if(nema!==bezMreze){ bezMreze=nema; crtajTecaj(); } };
addEventListener('offline',()=>P&&mreza(true)); addEventListener('online',()=>P&&svjezTecaj());
async function svjezTecaj(){
  const s=citaj(KT); mreza(!navigator.onLine); if(s&&Date.now()-s.uzeto<36e5) return;
  const uzmi=async a=>{const r=await fetch(a,{signal:AbortSignal.timeout(8000),referrerPolicy:'no-referrer',credentials:'omit'});if(!r.ok)throw 0;return r.json();};
  try{ const [a,b]=await Promise.all([uzmi('https://api.frankfurter.dev/v1/latest?base=EUR'),uzmi('https://open.er-api.com/v6/latest/EUR').catch(()=>null)]);
    if(!(a.rates?.USD>0)) return;
    const t={ecb:a.rates,datum:a.date,ostalo:b?.rates||tecajInfo.ostalo,datumOstalo:b?new Date(b.time_last_update_unix*1e3).toISOString().slice(0, 10):tecajInfo.datumOstalo,uzeto:Date.now()};
    pamti(KT,t); primijeniTecaj(t); bezMreze=false; racunaj();
  }catch{ mreza(true); }
}
const brojDana=n=>`${n} ${n%10===1&&n%100!==11?'dan':'dana'}`;
const datum=d=>{const [g,m,n]=d.split('-');return `${+n}. ${+m}. ${g}.`;};
function crtajTecaj(){
  const c=rez?.ccy||P.MCCY[u.trziste], e=$('tecaj'); e.hidden=c==='EUR'; if(c==='EUR') return;
  const moj=rucni()[c], daleko=moj&&Math.abs(moj/javni(c)-1)>1/20, ecb=tecajInfo.ecb?.[c]>0, d=ecb?tecajInfo.datum:tecajInfo.datumOstalo, dana=Math.floor((Date.now()-new Date(d+'T16:00:00'))/864e5);
  const izvor=c==='BAM'?'stalni tečaj':moj?'upisan ručno, vrijedi danas':(ecb?'ECB, ':'exchangerate-api.com, ')+datum(d);
  e.textContent=`Tečaj: 1 € = ${P.fmtFX(P.fxRate(c))} ${c}, ${izvor}`+(moj||c==='BAM'?'':bezMreze?` Nema mreže, tečaj je ${dana>0?'star '+brojDana(dana):'mlađi od jednog dana'}.`:dana>4?` Star je ${brojDana(dana)}, provjeri ga.`:'')+(daleko?` Javni je ${P.fmtFX(javni(c))}, provjeri upis.`:''); e.classList.toggle('oprez',daleko||(!moj&&c!=='BAM'&&dana>4));
}

/* ── izbor ── */
function vratiIzbor(){
  u={fond:P.zadano.fond,trziste:'AT',smjer:'kupnja',instr:'dionica',namira:'dvp',porez:'da',nacin:'iznos',kolicina:'',cijena:'',iznos:'50.000',...citaj(KI,{})};
  if(!P.FONDOVI[u.fond]) u.fond=Object.keys(P.FONDOVI)[0]; if(!P.MCCY[u.trziste]) u.trziste='AT';
}
const zapisi=()=>{ const {ponuda,...z}=u; pamti(KI,z); };   // ponuda tečaja vrijedi samo dok je aplikacija otvorena
function vratiPostavke(){ const p=citaj(KP,{}); if(p.marza>0) P.STATE.konvMarza=p.marza; Object.assign(P.STATE.tierAmts,p.iznosi||{});
  for(const [t,r] of Object.entries(p.razredi||{})) r?P.STATE.tier[t]=r:delete P.STATE.tier[t]; }
const postavi=(f)=>{const p=citaj(KP,{}); f(p); pamti(KP,p);};

export function skupina(el,stavke,vrijednost,kad){
  el.innerHTML='<span class="plocica"></span>'+stavke.map(([v,t])=>`<button type="button" role="radio" data-v="${v}">${siguran(t)}</button>`).join('');
  el.onclick=e=>{const b=e.target.closest('button'); if(b) kad(b.dataset.v,b);};
  el.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]; if(!d) return; e.preventDefault(); const b=[...el.querySelectorAll('button')],i=b.indexOf(document.activeElement),n=b[(i+d+b.length)%b.length]; n.focus(); n.click();};
  oznaci(el,vrijednost);
}
function oznaci(el,v){ let n=null; el.querySelectorAll('button').forEach(b=>{const da=b.dataset.v===v; b.setAttribute('aria-checked',da); b.tabIndex=da?0:-1; if(da)n=b;}); if(!n) el.querySelector('button').tabIndex=0; if(n) plocica(el,n); }
function plocica(el,b){ const p=el.querySelector('.plocica'); if(!p||!b.offsetWidth) return; p.style.width=b.offsetWidth-4+'px'; p.style.height=b.offsetHeight-4+'px'; p.style.transform=`translate(${b.offsetLeft+2}px,${b.offsetTop+2}px)`; }
function smjestiPlocice(bez){ document.querySelectorAll('.klizac').forEach(el=>{ if(bez) el.classList.add('mirna'); const b=el.querySelector('[aria-checked=true]'); if(b) plocica(el,b); if(bez){el.offsetWidth; el.classList.remove('mirna');} }); }

const jeGlavna=t=>P.GLAVNA.some(g=>g[0]===t), naziv=t=>P.MARKETS.find(m=>m[0]===t)[1].split(' — ');
function biraj(t){
  if(t==='UK-USD'&&u.trziste!==t){ u.prije=u.instr; u.instr='etf'; } else if(u.trziste==='UK-USD'&&t!==u.trziste&&u.prije){ u.instr=u.prije; delete u.prije; }   // USD linija u Londonu: u praksi ETF
  if(P.MCCY[t]!==P.MCCY[u.trziste]) u.cijena='';   // cijena je bila u drugoj valuti
  u.trziste=t; delete u.ponuda; promjena();
}
export function promjena(){ zapisi(); racunaj(); }

function brojcano(inp,dec,kad,vrsta='cijena',kadPrazno){
  const stavi=r=>{ if(r.v!==inp.value) inp.value=r.v; inp.setSelectionRange(r.k,r.k); kad(r.v); };
  inp.addEventListener('beforeinput',e=>{ const t=e.data??e.dataTransfer?.getData('text/plain'); if(!t||!e.cancelable) return; e.preventDefault(); const r=umetni(inp.value,inp.selectionStart,inp.selectionEnd,t,dec,vrsta); if(r) stavi(r); });
  inp.addEventListener('input',()=>stavi(sredi(inp.value,inp.selectionStart,dec)));
  inp.addEventListener('focus',()=>{ setTimeout(()=>inp.select(),0); traka(true); }); inp.addEventListener('blur',()=>{ traka(false); if(inp.value.startsWith(',')) inp.value='0'+inp.value; if(!inp.value&&kadPrazno) inp.value=kadPrazno(); });
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter') inp.blur(); });
}

/* ── račun i prikaz ── */
const NB='\u00a0';   // razmak na kojem se redak ne lomi
export const HR=(x,d=2)=>x.toLocaleString('hr-HR',{minimumFractionDigits:d,maximumFractionDigits:d}), E=x=>HR(x)+NB+'€', kratkiE=x=>x.toLocaleString('hr-HR',{maximumFractionDigits:Number.isInteger(x)?0:2,minimumFractionDigits:Number.isInteger(x)?0:2})+NB+'€';
export const POSTO=x=>x.toLocaleString('hr-HR',{minimumFractionDigits:2,maximumFractionDigits:x<1/10?3:2})+NB+'%';
function ulaz(){
  const q=P.parseNum(u.kolicina), c=P.parseNum(u.cijena), fx=P.fxRate(P.MCCY[u.trziste]), zapis=x=>x.toLocaleString('hr-HR',{minimumFractionDigits:0,maximumFractionDigits:2});
  let kol=q, vr=0, fali=null;
  if(u.nacin==='komadi'){ vr=P.parseNum(zapis(q*c/fx)); if(!q||!c) fali=!q&&!c?'Upiši količinu i cijenu.':!q?'Upiši količinu.':'Upiši cijenu, može i okvirno.'; }
  else { vr=P.parseNum(u.iznos); kol=0; if(!vr) fali='Upiši iznos naloga.'; else if(P.trebaKolicinu(u.trziste)){ if(!c) fali='Upiši i okvirnu cijenu dionice. Dio brokera ovdje naplaćuje po komadu.'; else kol=Math.max(1,Math.round(vr*fx/c)); } }
  return {kolicina:kol,vrijednost:vr,fali};
}
const komada=n=>`${HR(n,0)}\u00a0${n%10===1&&n%100!==11?'komad':'komada'}`;
export const nabroji=(l,v='i')=>l.length>1?l.slice(0,-1).join(', ')+' '+v+' '+l.at(-1):l[0];
// Sve što ekran treba znati, u riječima. Bez podatka nikad ne postaje nula.
function racunaj(prvi){
  const x=ulaz(), popis=()=>[...rez.bez,...rez.nema].map(r=>({broker:r.broker,razlog:r.razlog})); let o;
  if(x.fali){ rez=null; o={fali:x.fali,redovi:[],popis:[]}; }
  else { rez=P.izracunaj({...u,kolicina:x.kolicina,vrijednost:x.vrijednost},u.ponuda); const a=rez.redovi[0];
    if(!a) o={fali:'Ukupni trošak ovdje se ne može izračunati, dio cijene je na upit.',redovi:[],popis:popis()};
    else { const prvih=rez.redovi.filter(r=>r.ukupno-a.ukupno<.005), isti=prvih.map(r=>r.broker), iza=rez.redovi[isti.length], np=prvih.filter(r=>r.nepotvrdeno).map(r=>r.broker), s=rez.sigurno, op=[];   // izjednačeni se navode zajedno
      if(np.length) op.push(`Nije potvrđeno da ${nabroji(np)} ${np.length>1?'primaju EUR i sami konvertiraju':'prima EUR i sam konvertira'}.`+(s?` Potvrđeno: ${s.broker}, ${E(s.ukupno)}${s.nacin&&s.nacin!=='EUR'?', ako šaljemo '+s.nacin:''}.`:''));
      if(prvih.some(r=>r.kapacitet)) op.push('Konverzija preko ovog brokera ide bez problema do oko 1 milijun eura. Za veći nalog dogovori je unaprijed.');
      if(prvih.some(r=>r.napomene.length)) op.push('Uz ovaj nalog ide i napomena, dodirni za specifikaciju.');
      o={a,isti,tko:nabroji(isti),preko:nabroji(isti.map(b=>P.GENITIV[b].replaceAll(' ','\u00a0')),'ili'),iznos:E(a.ukupno),redovi:rez.redovi,popis:popis(),opomene:op,
        uz:`${POSTO(a.pct)} od ${kratkiE(rez.vrijednost)}`+(u.nacin==='iznos'&&P.trebaKolicinu(u.trziste)?`, oko ${komada(x.kolicina)}`:'')+(iza?`. ${E(iza.ukupno-a.ukupno)} manje od ${iza.broker}.`:rez.redovi.length>1?'. Svi jednako.':'. Jedini s cijenom.')}; } }
  crtajTecaj(); crtajStanje(); crtajRecenicu(); $('nema').innerHTML=o.popis.map(r=>`<div><b>${siguran(r.broker)}</b>: ${siguran(r.razlog)}</div>`).join('');
  $('glas').textContent=o.fali||`${o.tko}, ${o.iznos}`; $('traka-tko').textContent=o.fali||o.tko; $('traka-broj').textContent=o.iznos||''; traka(traka.zeli);
  V.rezultat(o,!!prvi);
}
export const biljeska=(r,a)=>r.nepotvrdeno?['konverzija nije potvrđena',true]:r.napomene.length?['uz napomenu',true]:[[r.nacin&&r===a?'šaljemo '+r.nacin:'',r.porezUStopi].filter(Boolean).join(', '),false];

/* ── nalog kao rečenica: svaka podebljana riječ se dodirne ── */
let R_=null;
export function recenica(el){
  const gumb=(id,aria)=>`<button type="button" class="rijec" id="${id}" aria-label="${aria}"></button>`, broj=(id,aria,tip)=>`<input class="rijec" id="${id}" inputmode="${tip}" autocomplete="off" enterkeyhint="done" placeholder="koliko" aria-label="${aria}">`;
  const v=(t,id)=>`<span class="veza"${id?` id="${id}"`:''}>${t}</span>`, gdje=gumb('gdje','Tržište');
  el.innerHTML=`${gumb('fond','Fond')} ${gumb('glagol','Kupnja ili prodaja')} <span id="r-kol">${broj('kolicina','Količina','numeric')} </span>${gumb('imenica','Što se trguje i kako se upisuje')} <span class="skupa">${v('u')} ${gdje}</span> <span id="r-izn" class="skupa">${v('za')} <span class="cijelo">${broj('iznos','Iznos u eurima','decimal')} ${v('','euro')}</span> </span><span id="r-cij">${v('po')} <span id="r-okv">${v('okvirnoj')} ${v('cijeni')} </span><span class="cijelo">${broj('cijena','Cijena','decimal')} ${v('','valuta')}</span> </span>`;
  R_=el; $('fond').onclick=listFond; $('gdje').onclick=listZemlje; $('imenica').onclick=listImenica;
  $('glagol').onclick=()=>{ u.smjer=u.smjer==='kupnja'?'prodaja':'kupnja'; promjena(); };
  for(const [id,dec] of [['kolicina',0],['cijena',4],['iznos',2]]) brojcano($(id),dec,s=>{u[id]=s;promjena();},id==='kolicina'?'komadi':id);
}
const mjerac=document.createElement('canvas').getContext('2d');
function sirina(i){ const s=getComputedStyle(i); mjerac.font=`${s.fontWeight} ${s.fontSize} IS`; const t=i.value||i.placeholder, w=Math.ceil(Math.max(mjerac.measureText(t).width+t.length*(parseFloat(s.letterSpacing)||0),8))+2+'px'; if(i.style.width!==w) i.style.width=w; }
export function crtajRecenicu(){
  if(!R_) return; const kom=u.nacin==='komadi', n=P.parseNum(u.kolicina), c=P.MCCY[u.trziste], etf=u.instr==='etf', cij=kom||P.trebaKolicinu(u.trziste), st=(id,t)=>{ if($(id).textContent!==t) $(id).textContent=t; };
  st('fond',P.IME[u.fond]); st('glagol',u.smjer==='kupnja'?'kupuje':'prodaje'); st('gdje',P.GDJE[u.trziste][0]); $('gdje').parentElement.classList.toggle('skupa',P.GDJE[u.trziste][0].length<13);
  const jedan=n%10===1&&n%100!==11, par=[2,3,4].includes(n%10)&&![12,13,14].includes(n%100);
  st('imenica',kom?(etf?(jedan&&n?'udio ETF-a':'udjela ETF-a'):n&&jedan?'dionicu':n&&par?'dionice':'dionica'):etf?'ETF':'dionice');
  $('r-kol').hidden=!kom; $('r-izn').hidden=kom; $('r-cij').hidden=!cij; $('r-okv').hidden=kom; $('r-cij').classList.toggle('skupa',kom); st('euro','€'+(cij?'':'.')); st('valuta',(c==='GBP'?'funti':c==='ILS'?'šekela':c==='EUR'?'€':c)+'.');
  for(const id of ['kolicina','cijena','iznos']){ const i=$(id); if(i.value!==u[id]&&!(i===document.activeElement&&i.value.replace(/^0(?=,)/,'')===u[id])) i.value=u[id]; }
  for(const id of ['kolicina','cijena','iznos']) sirina($(id));
}

/* ── list odozdo ── */
let vratiFokus=null;
export function otvori(naslov,html,kad){
  const l=$('list'), z=$('zastor'), bio=!l.hidden; if(!bio) vratiFokus=document.activeElement; $('list-naslov').textContent=naslov; $('sadrzaj').innerHTML=html; $('sadrzaj').scrollTop=0;
  l.hidden=z.hidden=false; l.style.transform=''; $('app').inert=true; document.documentElement.style.overflow='hidden'; l.offsetWidth; l.classList.add('da'); z.classList.add('da'); kad&&kad($('sadrzaj')); smjestiPlocice(true); $('zatvori').focus({preventScroll:true});
}
export function zatvori(){ const l=$('list'), z=$('zastor'); if(l.hidden||!l.classList.contains('da')) return; V.zatvoreno?.(); l.classList.remove('da','vuce'); l.style.transform=''; z.style.opacity=''; z.classList.remove('da'); $('app').inert=false; document.documentElement.style.overflow=''; vratiFokus?.focus?.({preventScroll:true});
  setTimeout(()=>{ if(!l.classList.contains('da')){ l.hidden=z.hidden=true; } },mirno()?0:380); }
$('zatvori').onclick=$('zastor').onclick=zatvori; addEventListener('keydown',e=>{ if(e.key==='Escape') zatvori(); if(e.key==='Tab'&&!$('list').hidden){ const f=[...$('list').querySelectorAll('button:not([tabindex="-1"]),input')].filter(x=>x.offsetWidth); const i=f.indexOf(document.activeElement); if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1)?.focus();} else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0]?.focus();} } });
(function vucenje(){ const l=$('list'), s=$('sadrzaj'), z=$('zastor'); let y0=null,x0=0,t0=0,d=0,vuce=false;
  const poc=(x,y)=>{y0=y;x0=x;t0=performance.now();d=0;vuce=false;}, kraj=()=>{ if(y0==null) return; y0=null; if(!vuce) return; vuce=false; l.classList.remove('vuce'); const brzina=d/Math.max(1,performance.now()-t0); if(d>l.offsetHeight*.3||(brzina>.55&&d>30)) zatvori(); else {l.style.transform='';z.style.opacity='';} };
  const mic=(x,y,e,izSadrzaja)=>{ if(y0==null) return; const dy=y-y0; if(!vuce){ if(izSadrzaja&&(s.scrollTop>0||dy<0)){ if(s.scrollTop>0){y0=y;t0=performance.now();} return; } if(Math.abs(dy)<6||Math.abs(x-x0)>Math.abs(dy)) return; vuce=true; l.classList.add('vuce'); } e.cancelable&&e.preventDefault(); d=dy>0?dy:dy/5; l.style.transform=`translateY(${d}px)`; z.style.opacity=Math.max(0,1-Math.max(0,d)/l.offsetHeight); };
  l.addEventListener('touchstart',e=>poc(e.touches[0].clientX,e.touches[0].clientY),{passive:true}); l.addEventListener('touchmove',e=>mic(e.touches[0].clientX,e.touches[0].clientY,e,s.contains(e.target)),{passive:false}); l.addEventListener('touchend',kraj); l.addEventListener('touchcancel',kraj);
  $('hvat').addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'&&!e.target.closest('button')){ poc(e.clientX,e.clientY); $('hvat').setPointerCapture(e.pointerId); } }); $('hvat').addEventListener('pointermove',e=>{ if(e.pointerType==='mouse') mic(e.clientX,e.clientY,e,false); }); $('hvat').addEventListener('pointerup',kraj); })();

export const htmlGrupe=(s,g,rupa='')=>`<section class="grupa" data-k="${g.kljuc}"><h3>${siguran(g.naslov)}${g.kljuc==='tecaj'?'':`<b>${g.ugradjen?'u stopi':g.iznos==null?'nema podatka':E(g.iznos)}</b>`}</h3>${rupa}<dl>${g.redci.map(r=>`<div${r.upozorenje?' class="oprez"':''}><dt>${siguran(r.naziv)}</dt><dd>${siguran(r.vrijednost)}</dd></div>`).join('')}</dl>${g.biljeska?`<p>${siguran(g.biljeska)}</p>`:''}</section>`;
export const spec=b=>rez&&P.specifikacija({...u},rez,b);
export const podnaslov=s=>s.ukupno==null?'Nepotpuno, dio cijene je na upit.':`${POSTO(s.pct)} od ${kratkiE(rez.vrijednost)}${s.nacin?', šaljemo '+s.nacin:''}`;
export const drugi=b=>{ const r=rez.redovi.find(x=>x.broker===b); return r?.druga?`<p class="opis">Ako umjesto toga šaljemo ${r.druga.nacin}: ${E(r.druga.ukupno)}.</p>`:''; };
const redovi=(l,odabran)=>l.map(([v,a,b])=>`<button type="button" role="radio" aria-checked="${v===odabran}" data-v="${v}">${siguran(a)}<span>${siguran(b||'')}</span></button>`).join('');
function listFond(){ otvori('Koji fond',`<div class="izbor veliki" role="radiogroup">${redovi(Object.keys(P.FONDOVI).map(k=>[k,P.IME[k],'depozitar '+P.FONDOVI[k].depo]),u.fond)}</div>`,c=>{ c.onclick=e=>{const b=e.target.closest('[data-v]'); if(b){ c.onclick=null; u.fond=b.dataset.v; zatvori(); promjena(); }}; }); }
function listZemlje(){ const n=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(), red=m=>{const [a,b]=m[1].split(' — '); return [m[0],m[0]==='UK-USD'?'London u dolarima':m[0]==='UK'?'London':a,(m[0].startsWith('UK')?'':(b||'')+' ')+m[3]];};
  otvori('Koje tržište','<div class="trazi"><input id="trazi" type="text" autocomplete="off" enterkeyhint="search" placeholder="Traži zemlju ili grad" aria-label="Traži"></div><div class="izbor" role="radiogroup"></div>',c=>{ const d=c.querySelector('.izbor'), crt=q=>{ const f=P.MARKETS.filter(m=>n(m[1]).includes(n(q))), gl=q?[]:P.GLAVNA.map(g=>P.MARKETS.find(m=>m[0]===g[0])), ost=q?f:f.filter(m=>!jeGlavna(m[0]));
    d.innerHTML=(gl.length?`<div class="veliki">${redovi(gl.map(red),u.trziste)}</div>`:'')+(ost.length?[...new Set(ost.map(m=>m[2]))].map(r=>`<h3>${siguran(r.replace(' — ',', '))}</h3>`+redovi(ost.filter(m=>m[2]===r).map(red),u.trziste)).join(''):'<p class="opis">Nema takve zemlje na popisu.</p>'); };
    crt(''); $('trazi').oninput=e=>crt(e.target.value.trim()); d.onclick=e=>{const b=e.target.closest('[data-v]'); if(b){ zatvori(); biraj(b.dataset.v); }}; }); }
const nacini=kad=>{ skupina($('s-instr'),[['dionica','Dionica'],['etf','ETF']],u.instr,v=>{u.instr=v;delete u.prije;oznaci($('s-instr'),v);promjena();kad?.();}); skupina($('s-nacin'),[['komadi','Komade i cijenu'],['iznos','Iznos u eurima']],u.nacin,v=>{u.nacin=v;oznaci($('s-nacin'),v);promjena();kad?.();}); };
const HTML_NACINI='<div class="postavka"><h3>Što se trguje</h3><div class="klizac" id="s-instr" role="radiogroup" aria-label="Što se trguje"></div></div><div class="postavka"><h3>Što upisuješ</h3><div class="klizac" id="s-nacin" role="radiogroup" aria-label="Što upisuješ"></div></div>';
function listImenica(){ otvori('Vrsta naloga',HTML_NACINI,()=>nacini(zatvori)); }

/* ── ostale postavke ── */
function crtajStanje(){ const r=P.STATE, izm=Object.keys(citaj(KP,{})).some(k=>{const v=citaj(KP,{})[k];return v&&(typeof v!=='object'||Object.keys(v).length);}); $('postavke-stanje').textContent=[u.instr==='etf'?'ETF':'dionica',u.namira==='dvp'?'s plaćanjem':'bez plaćanja',u.porez==='ne'&&'bez poreza',(izm||u.ponuda)&&'izmijenjeno'].filter(Boolean).join(', '); }
$('postavke').onclick=listPostavke;
function listPostavke(){
  const c=P.MCCY[u.trziste], str=c!=='EUR', dep=P.FONDOVI[u.fond].depo, razredi=['I','II','III','IV'], b=P.bm(u.trziste), n=(x,d=4)=>x.toLocaleString('hr-HR',{maximumFractionDigits:d});
  otvori('Ostale postavke',`
   ${HTML_NACINI}
   <div class="postavka"><h3>Namira</h3><div class="klizac" id="s-namira" role="radiogroup" aria-label="Namira"></div></div>
   <div class="postavka"><h3>Porez na kupnju</h3><div class="klizac" id="s-porez" role="radiogroup" aria-label="Porez na kupnju"></div><p class="opis">Vrijedi za kupnju dionica u Francuskoj, Velikoj Britaniji, Irskoj i Italiji. Manje francuske dionice (ispod 1 mlrd. € kapitalizacije) i dio britanskih nisu obveznici.</p></div>
   ${str?`<div class="postavka"><h3>Tečaj i marža</h3><div class="unos"><label class="polje"><span>1 € = ${c}</span><input id="s-fx" inputmode="decimal" value="${n(P.fxRate(c),6)}"></label><label class="polje"><span>Marža, %</span><input id="s-marza" inputmode="decimal" value="${n(P.STATE.konvMarza||P.zadano.marza)}"></label></div>
     <label class="polje"><span>Dobivena ponuda tečaja, ${c} za 1 €</span><input id="s-ponuda" inputmode="decimal" value="${u.ponuda?n(u.ponuda,6):''}" placeholder="nema"></label><p class="opis" id="s-tecaj"></p></div>`:''}
   <div class="postavka"><h3>${siguran(P.TEKST.razredi)}</h3><p class="opis">${siguran(P.TEKST.razrediOpis)}</p>
     ${b==='HR'?'':`<p class="opis" style="color:var(--tinta-2)">Razred tržišta: ${siguran(naziv(u.trziste)[0])}</p><div class="klizac" id="s-razred" role="radiogroup" aria-label="Razred zemlje"></div>`}
     <div class="unos">${razredi.map(r=>`<label class="polje"><span>${r}, €</span><input data-r="${r}" inputmode="decimal" style="font-size:16px" value="${n(P.STATE.tierAmts[r],2)}"></label>`).join('')}</div></div>
   ${naZaslonu()||!navigator.clipboard?'':'<div class="postavka"><h3>Na početni zaslon</h3><p class="opis">Podijeli, pa Dodaj na početni zaslon. Ako ikona zatraži poveznicu, kopiraj je ovdje i zalijepi tamo. Tko ima poveznicu, vidi sve cijene.</p><button type="button" class="vrati" id="s-kopiraj">Kopiraj poveznicu</button></div>'}
   <button type="button" class="vrati" id="s-vrati">Vrati zadano</button>`,s=>{
    const bir=(id,st,k)=>skupina($(id),st,u[k],v=>{u[k]=v;oznaci($(id),v);promjena();});
    nacini(); bir('s-namira',[['dvp','S plaćanjem'],['fop','Bez plaćanja']],'namira'); bir('s-porez',[['da','Obveznik'],['ne','Nije obveznik']],'porez');
    const tek=()=>{ const t=$('s-tecaj'); if(t&&rez?.tecaj) t.textContent=`S maržom ${P.fmt(rez.tecaj.marza)} % (${rez.tecaj.izvor}): 1 € = ${P.fmtFX(rez.tecaj.efektivni)} ${c}, za nalog ${P.fmt(rez.tecaj.protu)} ${c}. Marža je u tečaju i ne ulazi u trošak.`; }; tek();
    if(str){ brojcano($('s-fx'),6,v=>{const x=P.parseNum(v); postavi(p=>{ p.fx??={}; x>0?p.fx[c]={v:x,dan:danas()}:delete p.fx[c]; }); P.STATE.fx[c]=x>0?x:javni(c); promjena(); tek(); },'tecaj',()=>n(P.fxRate(c),6)); brojcano($('s-marza'),3,v=>{const x=P.parseNum(v);P.STATE.konvMarza=x>0?x:null;postavi(p=>{x>0?p.marza=x:delete p.marza;});promjena();tek();},'tecaj',()=>n(P.zadano.marza)); brojcano($('s-ponuda'),6,v=>{const x=P.parseNum(v);x>0?u.ponuda=x:delete u.ponuda;promjena();tek();},'tecaj'); }
    if($('s-razred')) skupina($('s-razred'),razredi.map(r=>[r,r]),P.STATE.tier[b]||'',v=>{P.STATE.tier[b]=v;postavi(p=>{(p.razredi??={})[b]=v;});oznaci($('s-razred'),v);promjena();});
    s.querySelectorAll('[data-r]').forEach(i=>brojcano(i,2,v=>{ const r=i.dataset.r, x=P.parseNum(v); postavi(p=>{ p.iznosi??={}; v===''?delete p.iznosi[r]:p.iznosi[r]=x; }); P.STATE.tierAmts[r]=v===''?P.zadano.iznosi[r]:x; promjena(); },'cijena',()=>n(P.STATE.tierAmts[i.dataset.r],2)));
    if($('s-kopiraj')) $('s-kopiraj').onclick=async e=>{ try{ await navigator.clipboard.writeText(location.origin+location.pathname+location.hash); e.target.textContent='Poveznica je kopirana'; }catch{ e.target.textContent='Kopiranje nije uspjelo, kopiraj adresu iz preglednika'; } };
    $('s-vrati').onclick=()=>{ pamti(KP,{}); P.STATE.konvMarza=null; Object.assign(P.STATE.tierAmts,P.zadano.iznosi); P.STATE.tier={...P.zadano.razredi}; P.STATE.fx={...P.zadano.fx}; primijeniTecaj(tecajInfo); Object.assign(u,{instr:'dionica',namira:'dvp',porez:'da'}); if(u.trziste==='UK-USD') u.instr='etf'; delete u.ponuda; promjena(); listPostavke(); };
  });
}

/* ── tipkovnica ── */
function traka(da){ da=!!da; clearTimeout(traka.t); traka.t=setTimeout(()=>{ const uListu=!$('list').hidden; $('traka').classList.toggle('da',da&&!uListu&&(innerHeight-(visualViewport?.height||innerHeight)>120)); mjesto(); },da?60:90); traka.zeli=da; }
function mjesto(){ const v=visualViewport; if(!v) return; $('traka').style.transform=`translateY(${-(innerHeight-v.height-v.offsetTop)}px)`; }
visualViewport?.addEventListener('resize',()=>{mjesto(); if(traka.zeli) traka(true);}); visualViewport?.addEventListener('scroll',mjesto);
$('gotovo').onpointerdown=e=>e.preventDefault(); $('gotovo').onclick=()=>document.activeElement?.blur();
addEventListener('resize',()=>P&&smjestiPlocice(true)); document.documentElement.classList.toggle('mirno',mirno());
$('brava-obrazac').onsubmit=e=>{ e.preventDefault(); const k=kljucIz($('brava-unos').value); if(!k){ $('brava-tekst').textContent='To nije cijela poveznica. Mora završavati znakom # i dugim nizom slova.'; return; } history.replaceState(null,'',location.pathname+'#k='+k); kreni(); };
const naZaslonu=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
$('zalijepi').hidden=!navigator.clipboard?.readText; $('zalijepi').onclick=async()=>{ try{ $('brava-unos').value=await navigator.clipboard.readText(); $('brava-obrazac').requestSubmit(); }catch{ $('brava-unos').focus(); } };
addEventListener('hashchange',()=>{ if(!P) kreni(); });

/* ── dodavanje na zaslon i rad bez mreže ── */
if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){ const l=document.createElement('link'); l.rel='manifest'; l.href='manifest.json'; document.head.append(l); }   // iPhone bez manifesta sprema punu adresu, zajedno s ključem
if('serviceWorker' in navigator){ const bio=!!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ r.update().catch(()=>{}); P&&svjezTecaj(); } })).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(bio) $('vijest').hidden=false; }); $('osvjezi').onclick=()=>location.reload(); }
export function pokreni(v){ V=v; kreni(); }
export const stane=(el,t)=>el.style.setProperty('--duz',Math.min(1,9/t.length));   // dugačak iznos se smanji da stane
export function pretoci(el,na,ms=520){ const od=el._v; el._v=na; if(od==null||od===na){ prekini(el); el.textContent=E(na); return; } pokret(el,ms,p=>{ el.textContent=E(p<1?mijesaj(od,na,izlaz(p)):na); }); }
