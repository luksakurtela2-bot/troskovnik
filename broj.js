// Hrvatski zapis broja: točka za tisuće, zarez za decimale. Čiste funkcije, da se tipkanje može testirati bez ekrana.
export const urediBroj=(s,dec)=>{ s=s.replace(/[^\d,]/g,''); const i=s.indexOf(','); const c=(i<0?s:s.slice(0,i)).replace(/^0+(?=\d)/,'').slice(0, 12).replace(/\B(?=(\d{3})+$)/g,'.'); return i<0||!dec?c:c+','+s.slice(i+1).replace(/\D/g,'').slice(0,dec); };
// Zalijepljen ili odjednom unesen broj pretvara u „1234,5”. Vrsta polja odlučuje kad je zapis dvosmislen.
export function protumaci(s,vrsta='cijena'){
  s=s.replace(/[^\d.,]/g,'').replace(/[.,]+$/,''); const t=s.split('.').length-1, z=s.split(',').length-1; let dec=-1;
  const skupine=/^[1-9]\d?\d?([.,]\d{3})+$/.test(s);
  if(t&&z) dec=Math.max(s.lastIndexOf('.'),s.lastIndexOf(','));                       // zadnji znak je decimalni
  else if(t+z===1){ const i=t?s.indexOf('.'):s.indexOf(','); dec=i;
    if(skupine&&(vrsta==='komadi'||vrsta==='iznos'||(vrsta==='cijena'&&t))) dec=-1; } // 1.250 = tisuće; kod tečaja je uvijek decimala
  return dec<0?s.replace(/[.,]/g,''):s.slice(0,dec).replace(/[.,]/g,'')+','+s.slice(dec+1);
}
// Vrati uređen tekst i mjesto kursora (broji znamenke i zarez lijevo od kursora).
export function sredi(v,k,dec){ const lijevo=v.slice(0,k).replace(/[^\d,]/g,'').length, n=urediBroj(v,dec); if(n===v) return {v,k}; let p=0,i=0; while(p<n.length&&i<lijevo){ if(/[\d,]/.test(n[p])) i++; p++; } return {v:n,k:p}; }
// Umetanje teksta t na mjesto [a,b): jedna točka ili zarez je decimalni znak, dulji umetak je cijeli broj. null = ne mijenjaj ništa.
export function umetni(v,a,b,t,dec,vrsta){
  const ostatak=v.slice(0,a)+v.slice(b); let n=t;
  if(t.length===1){ if(/[.,]/.test(t)){ if(!dec||ostatak.includes(',')) return null; n=','; } else if(!/\d/.test(t)) return null; }
  else { n=protumaci(t,vrsta); if(!/\d/.test(n)) return null; if(!dec) n=n.split(',')[0]; if(n.includes(',')&&ostatak.includes(',')) return null; }
  return sredi(v.slice(0,a)+n+v.slice(b),a+n.length,dec);
}
