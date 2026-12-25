// Ekran: nalog je rečenica, odgovor je njezin nastavak.
import {$,pokreni,recenica,otvori,spec,podnaslov,drugi,htmlGrupe,biljeska,siguran,E,pokret,prekini,pretoci,stane,izlaz,dio,mirno} from './jezgra.js';
const dubina=(el,z,vid,y=0)=>{ el.style.transform=z||y?`translate3d(0,${y}px,${z}px)`:''; el.style.opacity=vid<1?vid:''; };
const pokazi=b=>{ const s=spec(b); if(!s) return; otvori(b,`<div class="sazetak"><b>${s.ukupno==null?'Nepotpuno':E(s.ukupno)}</b><span>${podnaslov(s)}</span></div>`+(s.napomene.length?`<p class="opomena" style="padding:0 0 14px">${siguran(s.napomene.join(' '))}</p>`:'')+s.grupe.map(g=>htmlGrupe(s,g)).join('')+drugi(b)); };
const redci=new Map(); let zadnji=null;
pokreni({
  pripremi(){
    const r=$('recenica'); recenica(r);
    const uredi=el=>{ r.querySelector('.sad')?.classList.remove('sad'); r.classList.toggle('uredi',!!el); el?.classList.add('sad'); };
    r.addEventListener('focusin',e=>{ if(e.target.tagName==='INPUT') uredi(e.target); }); r.addEventListener('focusout',e=>{ if(e.target.tagName==='INPUT') uredi(null); });
    r.addEventListener('click',e=>{ const b=e.target.closest('button.rijec'); if(!b) return; if(b.id==='glagol') pokret('glagol',300,p=>dubina(b,-260*(1-izlaz(p)),(1+4*p)/5)); else uredi(b); });
    this.zatvoreno=()=>uredi(null); $('vrh').onclick=()=>zadnji&&pokazi(zadnji.a.broker);
  },
  rezultat(o,prvi){
    zadnji=o.fali?null:o; $('fali').hidden=!o.fali; $('puno').hidden=!!o.fali; $('fali').textContent=o.fali||'';
    if(!o.fali){
      const broj=$('broj'), prije=broj._v; $('tko').textContent=o.preko; $('uz').textContent=o.uz; $('opomena').hidden=!o.opomene.length; $('opomena').textContent=o.opomene.join(' ');
      stane($('okvir'),o.iznos); pretoci(broj,o.a.ukupno); if(!prvi&&prije!=null&&prije!==o.a.ukupno) pokret('broj',520,p=>dubina($('okvir'),-150*Math.sin(Math.PI*p)*(1-p),1));   // iznos se povuče u dubinu i vrati s novom vrijednošću
      ostali(o,prvi);
    }
    if(prvi) otvaranje();
  }
});
function ostali(o,prvi){
  const p=$('ostali'), bilo=new Map([...p.children].map(e=>[e.dataset.b,e.offsetTop]));
  const novi=o.redovi.slice(1).map(r=>{ let e=redci.get(r.broker);
    if(!e){ e=document.createElement('button'); e.type='button'; e.dataset.b=r.broker; e.innerHTML='<span class="ime"></span><span class="bilj"></span><span class="oprez"></span><span class="iz"></span>'; e.firstChild.textContent=r.broker; e.onclick=()=>pokazi(r.broker); redci.set(r.broker,e); }
    const [t,oprez]=biljeska(r,o.a), d=r.ukupno-o.a.ukupno, vise=d<.005?'jednako':`${E(d)} više`; e.children[1].textContent=vise+(t&&!oprez?', '+t:''); e.children[2].textContent=oprez?t:''; e.children[2].hidden=!oprez; pretoci(e.lastChild,r.ukupno); return e; });
  p.style.setProperty('--n',novi.length); p.replaceChildren(...novi); novi.forEach(e=>{ const b=e.children[1]; b.style.visibility=''; if(b.scrollWidth>b.clientWidth+1) b.style.visibility='hidden'; });   // na uskom zaslonu otpada samo razlika, nikad iznos ni upozorenje
  if(prvi||mirno()) return;
  novi.forEach(e=>{ const y=bilo.get(e.dataset.b), d=y==null?0:y-e.offsetTop; if(y==null) pokret(e,420,p=>dubina(e,-420*(1-izlaz(p)),p)); else if(d) pokret(e,480,p=>dubina(e,(d>0?26:-160)*Math.sin(Math.PI*p),1,d*(1-izlaz(p)))); else { prekini(e); dubina(e,0,1); } });   // tko pojeftini prođe ispred, tko poskupi iza
}
// Otvaranje: riječi dolaze iz dubine redom kojim se čitaju, iznos sjedne za njima. Dodiri rade odmah.
function otvaranje(){
  if(mirno()) return; const r=[...$('recenica').querySelectorAll('.rijec,.veza')].filter(e=>e.offsetWidth), n=r.length, o=[...($('puno').hidden?[$('fali')]:[$('vrh').children[0],$('okvir'),$('uz'),$('opomena'),...$('ostali').children])], sve=[...r,...o];
  sve.forEach(e=>e.style.transition='none');
  pokret('otvaranje',1100,p=>{ const t=p*1100; r.forEach((e,i)=>{ const a=i/n*330, q=dio(t,a,a+460), v=e.classList.contains('veza'); dubina(e,(v?-1500:-760)*(1-izlaz(q)),(1+2*q)/3); });
    o.forEach((e,i)=>{ const a=230+i*52, q=dio(t,a,a+470); dubina(e,-900*(1-izlaz(q)),(1+5*q)/6); }); $('app').querySelector('.dno').style.opacity=dio(t,770,1100); },()=>requestAnimationFrame(()=>sve.forEach(e=>{ e.style.transition=''; })));
}
