{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CAT={emerytura:['Emerytura (IKE, IKZE, PPE, PPK)',1,'--c1'],obligacje:['Obligacje',1,'--c2'],gotowka:['Konta i oszczędności',1,'--c3'],inwestycje:['Akcje, fundusze, krypto',1,'--c4'],nieruchomosci:['Nieruchomości',1,'--c5'],inne:['Inne aktywa',1,'--c6'],kredyt:['Kredyt lub pożyczka',-1,'--down'],karta:['Karta kredytowa',-1,'--down'],dlug:['Inny dług',-1,'--down']};
const cat=a=>CAT[a?.cat]||CAT.inne, sign=a=>cat(a)[1];
const nf=d=>new Intl.NumberFormat('pl-PL',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'});
const n2=nf(2),n0=nf(0),n1=nf(1);
let hush=false;try{hush=localStorage.getItem('mm-hush')==='1'}catch{}
const zl=v=>hush?'••• zł':n2.format(v)+' zł', zl0=v=>hush?'••• zł':n0.format(Math.round(v)||0)+' zł';
const sg=(v,f=zl)=>(v>0?'+':v<0?'−':'')+f(Math.abs(v)), pct=(a,b)=>b>0?` (${sg((a-b)/b*100,x=>n1.format(x)+'%')})`:'';
const cls=v=>v>0?'up':v<0?'down':'';
const num=s=>{s=String(s).replace(/[\s\u00a0\u202f]|zł/g,'').replace('−','-');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return /^-?\d+(\.\d+)?$/.test(s)?Math.round(+s*100)/100:NaN};
const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}, p2=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const fd=new Intl.DateTimeFormat('pl-PL',{day:'numeric',month:'short',year:'numeric'}), fs=new Intl.DateTimeFormat('pl-PL',{month:'short',year:'2-digit'});
const day=s=>fd.format(D(s)), MON=30.4375*864e5;
const days=(a,b)=>Math.round((D(b)-D(a))/864e5);
const plural=(n,a,b,c)=>n===1?a:(n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c);

let live={},flows={},db=null,acc=null,snaps=null,range=0,what='net',tab='pulpit',cmpId=null,cmpTo=null,V=null,notes=null,blobs=null,lock,locked=false,ui={},dl=null,N=null,S=null,A=null,timer;
const byId=()=>Object.fromEntries(acc.map(a=>[a.id,a]));
const part=(s,sn)=>{const M=byId();return Object.entries(s.values||{}).reduce((t,[k,v])=>t+(M[k]&&sign(M[k])===sn?v:0),0)};
const debt=s=>part(s,-1)+(+s.debt||0), assets=s=>part(s,1); // debt: zobowiązania znane tylko łącznie
const net=s=>s.values?assets(s)-debt(s):+s.net||0;
// bieżący stan: ostatni stan wszystkich kont z późniejszymi zmianami pojedynczych kont (live: {id:{v,d}})
const liveOn=()=>{const L=snaps.at(-1),M=byId();return L?.values?Object.entries(live).filter(([k,x])=>M[k]&&x.d>=L.date&&!(L.debt!=null&&sign(M[k])<0)):[]};
const nowSnap=()=>{const L=snaps.at(-1);return L?.values?{...L,cur:1,values:{...L.values,...Object.fromEntries(liveOn().map(([k,x])=>[k,x.v]))}}:L};
const TABS={pulpit:'Mój majątek',zmiany:'Zmiany',struktura:'Struktura',konta:'Konta',historia:'Historia',dane:'Dane',kopia:'Kopia zapasowa',statystyki:'Statystyki',rok:'Podsumowanie roku',wydatki:'Wydatki',ustawienia:'Ustawienia'};
const SUB=['historia','kopia','statystyki','rok'];
const press=(id,l,on)=>$(id).innerHTML=l.map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===on}">${t}</button>`).join('');

function render(){
  if(!acc||!snaps||lock===undefined||locked)return;
  $('add').disabled=false;const sw=tab==='wydatki',st=tab==='ustawienia';$('add').hidden=sw||st||tab==='kopia'||tab==='rok';const dn={dane:hub,kopia,statystyki:stats,rok:yearly}[tab];$('simp').hidden=!sw;for(const i of['sp','sempty','spwait'])$(i).hidden=true;
  const has=snaps.length>0;$('main').hidden=false;$('wait').hidden=has||sw||st||!!dn;$('top').hidden=!has||tab!=='pulpit';
  $('title').textContent=has&&tab!=='pulpit'?`Majątek: ${zl0(net(nowSnap())).replace(/\s/g,'\u00a0')}`:TABS.pulpit;
  for(const e of document.querySelectorAll('[data-tab]'))e.hidden=e.dataset.tab!==tab||!has&&tab!=='konta'&&!sw&&!st&&!dn;
  st?$('gear').setAttribute('aria-current','page'):$('gear').removeAttribute('aria-current');
  for(const a of document.querySelectorAll('nav a'))a.hash==='#'+(SUB.includes(tab)?'dane':tab)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  if(sw)return spend();
  if(st)return settings();
  if(dn){dn();if(has&&$('vd').open)view(V);return}
  remind();
  accounts();
  if(!has){$('waitbig').textContent='Zacznij od pierwszego stanu';$('waittxt').textContent=acc.length?'Masz już konta. Wpisz ich aktualny stan, a pojawią się wykresy.':'Dodaj konta, a potem wpisz, ile na nich jest.';return}
  const last=snaps.at(-1),L=nowSnap(),P=liveOn().length?last:snaps.at(-2),n=net(L),now=iso(new Date());
  $('net').innerHTML=(hush?'•••••':n2.format(n))+' <small>zł</small>';eye();
  const dv=P?n-net(P):0,still=P&&Math.abs(dv)<Math.abs(net(P))*.001||!dv,dir=still?'flat':dv>0?'up':'down'; // poniżej 0,1% to stagnacja
  $('delta').innerHTML=P?`<span class="chg ${dir}"><svg viewBox="0 0 24 24" role="img" aria-label="${{up:'Wzrost',down:'Spadek',flat:'Bez większych zmian'}[dir]}"><path d="${{up:'M12 20V4M5 11l7-7 7 7',down:'M12 4v16M5 13l7 7 7-7',flat:'M4 12h16M13 5l7 7-7 7'}[dir]}"/></svg>${sg(dv)}${pct(n,net(P))}</span><span>od ${day(P.date)}</span>`:'';
  $('fresh').textContent=`Stan na dziś, ${day(now)}. Wszystkie konta: ${last.date===now?'dzisiaj':day(last.date)}.`+(now.slice(0,7)>last.date.slice(0,7)?' Czas dodać stan za ten miesiąc.':'');
  press('what',[['net','Wartość netto'],['ass','Aktywa'],['debt','Zobowiązania']],what);
  press('range',[['3','3 mies.'],['6','6 mies.'],...(days(snaps[0].date,L.date)>400?[['12','Rok']]:[]),['0','Od początku']],String(range));
  $('ad2').innerHTML=L.values?[['Aktywa',assets(L),P?.values&&assets(L)-assets(P),1],['Zobowiązania',debt(L),P?.values&&debt(L)-debt(P),-1]].map(([t,v,d,s])=>`<div><h3>${t}</h3><p class="num${s<0&&v>0?' owe':''}" style="font-size:clamp(23px,5vw,46px)">${zl0(v)}</p>${d==null?'':`<p class="${cls(Math.round(d)*s)}" style="font-weight:600">${sg(d,zl0)}</p>`}</div>`).join(''):'';
  draw();compare();structure();history();if($('vd').open)view(V);
}
function draw(){
  if(!snaps?.length||tab!=='pulpit')return;
  const f={net,ass:assets,debt}[what],t=range?+D(snaps.at(-1).date)-(range+.4)*MON:0;
  chart($('plot'),snaps.filter(s=>(s.values||what==='net')&&+D(s.date)>=t).map(s=>({t:+D(s.date),v:f(s)})),what==='debt'?-1:1);
}

function chart(box,P,s=1){ // s=-1: dla długu wzrost jest niekorzystny
  box._s=s;
  const svg=box.querySelector('svg'),W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
  box._p=[];box.querySelector('.tip').hidden=true;
  if(P.length<2){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Wykres pojawi się po kolejnym stanie.</text>`;return}
  const t0=P[0].t,t1=P.at(-1).t,vs=P.map(q=>q.v),mn=Math.min(...vs),mx=Math.max(...vs),sp=(mx-mn)||Math.abs(mx)*.2||1;
  const raw=sp/3.500,e=10**Math.floor(Math.log10(raw)),st=[1,2,2.500,5,10].find(k=>k*e>=raw)*e;
  let lo=Math.floor((mn-sp*.05)/st)*st,hi=Math.ceil((mx+sp*.16)/st)*st;if(mn>=0)lo=Math.max(0,lo);
  const l=W<520?48:66,r=14,b=28,top=12,X=t=>l+(t-t0)/(t1-t0)*(W-l-r),Y=v=>top+(hi-v)/(hi-lo)*(H-top-b);
  const dec=v=>Number.isInteger(+v.toFixed(6))?0:1,tick=v=>hush?'':hi>=1e6?nf(2).format(v/1e6)+' mln':hi>=5e3?nf(dec(st/1e3)).format(v/1e3)+(W<520?'k':' tys.'):n0.format(v);
  let g='';
  for(let v=lo;v<=hi+st/2;v+=st)g+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--herogrid)"/><text x="0" y="${Y(v)+4}">${tick(v)}</text>`;
  const nT=Math.min(P.length-1,Math.max(2,Math.floor((W-l)/110)));
  for(let i=0;i<=nT;i++){const t=t0+(t1-t0)*i/nT;g+=`<text x="${X(t)}" y="${H-5}" text-anchor="${i?i===nT?'end':'middle':'start'}">${fs.format(t)}</text>`}
  const path=P.map((q,i)=>(i?'L':'M')+X(q.t).toFixed(1)+' '+Y(q.v).toFixed(1)).join('');
  g+=`<path d="${path}" fill="none" stroke="var(--stroke)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  if(P.length<40)g+=P.map(q=>`<circle cx="${X(q.t)}" cy="${Y(q.v)}" r="5" fill="var(--stroke)" stroke="var(--hero)" stroke-width="2"/>`).join('');
  const q=P.at(-1),near=P.slice(0,-1).filter((k,i)=>X(P[i+1].t)>W-r-100).map(k=>Y(k.v)),yq=Y(q.v),up=near.every(y=>y>=yq-6)||near.some(y=>y>yq+8);
  g+=`<circle cx="${X(q.t)}" cy="${Y(q.v)}" r="7" fill="var(--hero)" stroke="var(--stroke)" stroke-width="3"/><text class="lab" x="${W-r+6}" y="${up||yq+28>H-b?Y(q.v)-15:Y(q.v)+28}" text-anchor="end">${zl0(q.v)}</text>`;
  svg.innerHTML=g+`<line class="cross" y1="${top}" y2="${H-b}" stroke="var(--heroink)" visibility="hidden"/>`;
  box._p=P.map(q=>({...q,x:X(q.t)}));
}
function hover(e){
  const box=e.currentTarget,s=box.querySelector('svg'),off=s.offsetLeft||s.getBoundingClientRect().left-box.getBoundingClientRect().left,x=e.clientX-s.getBoundingClientRect().left,P=box._p;if(!P?.length)return;
  const i=P.reduce((a,q,k)=>Math.abs(q.x-x)<Math.abs(P[a].x-x)?k:a,0),q=P[i],t=box.querySelector('.tip'),c=s.querySelector('.cross');
  t.innerHTML=`<b>${zl(q.v)}</b><br>${fd.format(q.t)}${i?`<br><span class="${cls(Math.round(q.v-P[i-1].v)*box._s)||'flat'}">${sg(q.v-P[i-1].v,zl0)}</span> od poprzedniego`:''}`;t.hidden=false;
  t.style.left=Math.max(0,Math.min(q.x+off-t.offsetWidth/2,box.clientWidth-t.offsetWidth))+'px';
  c.setAttribute('x1',q.x);c.setAttribute('x2',q.x);c.setAttribute('visibility','visible');
}
const leave=e=>{const b=e.currentTarget;b.querySelector('.tip').hidden=true;b.querySelector('.cross')?.setAttribute('visibility','hidden')};
const ini=a=>(String(a.inst||a.name||'?').match(/\p{L}+/u)||['?'])[0].slice(0,3).toUpperCase();
const logo=a=>/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a?.logo||'')?`<img class="lg" src="${a.logo}" alt="">`:`<span class="lg" aria-hidden="true">${esc(ini(a||{}))}</span>`;
const serie=id=>{const P=snaps.filter(s=>s.values&&id in s.values).map(s=>({t:+D(s.date),v:s.values[id],d:s.date})),x=liveOn().find(e=>e[0]===id)?.[1];if(x){if(P.at(-1)?.d===x.d)P.pop();P.push({t:+D(x.d),v:x.v,d:x.d,one:1})}return P};
const spark=P=>{if(P.length<2)return'<span class="nos"></span>';const v=P.map(q=>q.v),a=Math.min(...v),b=Math.max(...v)-a||1,k=P[0].t,w=P.at(-1).t-k;return`<svg viewBox="0 0 64 30" aria-hidden="true"><path d="${P.map((q,i)=>(i?'L':'M')+((q.t-k)/w*64).toFixed(1)+' '+(27-(q.v-a)/b*24).toFixed(1)).join('')}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`};

const NOTE='<svg class="ico" viewBox="0 0 24 24" role="img" aria-label="Zapisane warunki promocji"><path d="M6 3h9l4 4v14H6zM15 3v4h4M9.500 17.500l6-6M10 12.200h.1M15 16.800h.1"/></svg>';
const photosOf=n=>(Array.isArray(n?.photos)?n.photos:[]).filter(x=>/^[\w-]{6,80}$/.test(x));
function view(id){
  const a=acc.find(x=>x.id===id);if(!a)return;V=id;const P=serie(id),L=P.at(-1),F=P[0],s=sign(a);
  $('vh').textContent=a.name;$('vlg').innerHTML=logo(a);$('vi').textContent=[a.inst,cat(a)[0]].filter(Boolean).join(', ');$('vv').textContent=L?zl(L.v):'Brak stanu';$('vv').className='num'+(s<0&&L?.v>0?' owe':'');
  $('vt').textContent=P.length>1?`${sg(L.v-F.v)}${pct(L.v,F.v)} od ${day(F.d)}`:'';$('vt').className=P.length>1?cls((L.v-F.v)*s):'';
  $('vl').innerHTML=P.map((q,i)=>`<li><span>${day(q.d)}${q.one?'<small class="mut" style="display:block">tylko to konto</small>':''}</span><span class="v">${zl(q.v)}${i?`<small class="${cls((q.v-P[i-1].v)*s)}">${q.v===P[i-1].v?'bez zmian':sg(q.v-P[i-1].v)}</small>`:''}</span></li>`).reverse().join('');
  const nt=notes?.[id];$('vnote').hidden=!notes||!(a.cat==='gotowka'||nt);
  $('vnotet').textContent=nt?[String(nt.text||'').trim().split('\n')[0],photosOf(nt).length&&`zdjęcia: ${photosOf(nt).length}`].filter(Boolean).join(', '):'Dodaj notatkę lub zdjęcie';
  const lump=snaps.at(-1)?.debt!=null&&s<0;$('vupt').textContent=s<0?'Ile zostało do spłaty, zł':'Stan na dziś, zł';
  if(!$('vd').open){$('vup').hidden=true;$('vfw').hidden=$('vfm').hidden=true;$('vfx').open=false;$('vd').showModal();$('vd').scrollTop=0}$('vset').hidden=a.hidden||lump||!$('vup').hidden;flowBox(a);chart($('vplot'),P,s);
}
// okres między stanami należy do miesiąca, w którym wypada jego środek; kilka stanów w miesiącu sumuje się
let stOn=null,stYr=null;const OD=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
const mchg=()=>{const o={};snaps.slice(1).forEach((s,i)=>{const b=snaps[i],k=iso(new Date((+D(b.date)+ +D(s.date))/2)).slice(0,7),v=net(s)-net(b);if(o[k]){o[k].v+=v;o[k].b=s.date}else o[k]={k,a:b.date,b:s.date,v}});return Object.values(o)};
function steps(){
  // na początku roku (mniej niż 3 miesiące) domyślnie ostatnie 12 miesięcy
  const G=mchg(),yr=x=>x.k.slice(0,4),Y=[...new Set(G.map(yr))].reverse(),many=Y.length>1;
  const v=Y.includes(stYr)||many&&stYr==='12'?stYr:many&&G.filter(x=>yr(x)===Y[0]).length<3?'12':Y[0],l=v==='12'?G.slice(-12):G.filter(x=>yr(x)===v);
  $('stinfo').hidden=$('styr').hidden=!l.length;press('styr',[...(many?[['12','12 mies.']]:[]),...Y.map(y=>[y,y])],v);
  if(!l.length){$('steps').innerHTML='';$('stsum').textContent='Po dodaniu kolejnego stanu zobaczysz tu różnicę.';return}
  const sel=l.find(x=>x.k===stOn)||l.at(-1),hi=Math.max(...l.map(x=>x.v),0),lo=Math.max(...l.map(x=>-x.v),0),u=190/(hi+lo||1),tight=l.length>9,T=l.reduce((t,x)=>t+x.v,0),up=hi*u+(hi?22:0),dn=lo*u+(lo?22:0);
  const lab=v=>{if(hush)return'';const a=Math.abs(v)/1e3,t=(a>=99.95?n0:n1).format(a);return(v<0?'−':v>0&&!tight?'+':'')+t+(tight?'':'k')};
  const b0=net(snaps.find(s=>s.date===l[0].a)),from=v==='12'?`Od ${OD[+l[0].k.slice(5)-1]} ${yr(l[0])}`:`W ${v} roku`+(l[0].k.slice(5)==='01'?'':` (od ${OD[+l[0].k.slice(5)-1]})`);
  $('stsum').innerHTML=`<span>${from} ${T<0?'ubyło':'przybyło'}</span><b class="num ${cls(T)}">${sg(T,zl0)}<small>${pct(b0+T,b0)}</small></b>${tight?'<span class="mut">Na wykresie tysiące zł.</span>':''}`;
  $('steps').innerHTML=l.map(x=>{const g=x.v<0,c=`<i style="height:${Math.max(2,Math.abs(x.v)*u)}px"></i>`,t=`<b>${lab(x.v)}</b>`;return`<button type="button" data-k="${x.k}" class="${g?'neg':''}" aria-pressed="${x===sel}" aria-label="${mName.format(D(x.k+'-01'))}: ${sg(x.v,zl0)}"><span class="hi" style="height:${up}px">${g?'':t+c}</span><span class="lo" style="height:${dn}px">${g?c+t:''}</span><span class="mo">${mShort.format(D(x.k+'-01'))}</span></button>`}).join('');
  $('stinfo').innerHTML=`<span>${day(sel.a)} – ${day(sel.b)}</span><b class="${cls(sel.v)}">${sg(sel.v)}</b>`;
}
// najbliższy stan sprzed 1, 3, 6 i 12 miesięcy względem ostatniego
function quick(){const Z=snaps.at(-1),old=snaps.slice(0,-1),out=[];
  for(const[m,t]of[[1,'Ostatni miesiąc'],[3,'3 mies.'],[6,'6 mies.'],[12,'Rok']]){const d=D(Z.date),want=iso(new Date(d.getFullYear(),d.getMonth()-m,Math.min(d.getDate(),28))),b=old.reduce((x,s)=>Math.abs(days(s.date,want))<Math.abs(days(x.date,want))?s:x);
    if((m===1||Math.abs(days(b.date,want))<=20)&&!out.some(x=>x[0]===b.id))out.push([b.id,t])}
  if(!out.some(x=>x[0]===old[0].id))out.push([old[0].id,'Całość']);return out}
function compare(){
  const Z=snaps.at(-1),M=byId(),ix=id=>snaps.findIndex(s=>s.id===id),many=snaps.length>1; // cmpTo=null: zawsze najnowszy stan
  if(ix(cmpTo)<1)cmpTo=null;const L=cmpTo?snaps[ix(cmpTo)]:Z;
  if(ix(cmpId)<0||ix(cmpId)>=ix(L.id))cmpId=snaps[ix(L.id)-1]?.id;
  const opt=(l,on)=>[...l].reverse().map(s=>`<option value="${esc(s.id)}"${s.id===on?' selected':''}>${day(s.date)}</option>`).join('')||'<option>Brak</option>';
  $('cmp').disabled=$('cmpto').disabled=!many;$('cmp').innerHTML=opt(snaps.slice(0,-1),cmpId);$('cmpto').innerHTML=opt(snaps.slice(1),L.id);
  const q=many?quick():[];$('cmpq').hidden=!many;press('cmpq',q.map(([id,t])=>[esc(id),t]),L===Z?cmpId:'');
  steps();
  const B=many?snaps[ix(cmpId)]:null;$('cmplist').innerHTML='';$('cmph').hidden=!(B?.values&&L.values);
  if(!B){$('cmpnum').textContent='';$('cmptxt').textContent='Po dodaniu kolejnego stanu zobaczysz tu różnicę.';return}
  const d=net(L)-net(B),dd=days(B.date,L.date),lump=B.debt!=null||L.debt!=null;
  $('cmpnum').textContent=sg(d);$('cmpnum').className='num '+cls(d);
  $('cmptxt').textContent=`Z ${zl(net(B))} na ${zl(net(L))}. ${pct(net(L),net(B)).trim().replace(/[()]/g,'')} przez ${dd} ${dd===1?'dzień':'dni'}`+(dd>45?`, średnio ${sg(d/(dd*864e5/MON),zl0)} na miesiąc.`:'.')+(B.values&&L.values?'':' Jeden z tych stanów ma tylko sumę, więc nie da się porównać kont.');
  if(!B.values||!L.values)return;
  const rows=[...new Set([...Object.keys(L.values),...Object.keys(B.values)])].filter(k=>M[k]&&!(lump&&sign(M[k])<0)).map(k=>[M[k].name,M[k].inst,(L.values[k]||0)-(B.values[k]||0),sign(M[k]),M[k]]);
  if(lump)rows.push(['Zobowiązania razem','',debt(L)-debt(B),-1]);
  $('cmplist').innerHTML=rows.filter(x=>Math.abs(x[2])>=.005).sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])).map(([n,i,v,s,a])=>`<li><span class="wl">${a?logo(a):'<span class="lg" aria-hidden="true">−</span>'}<span class="n">${esc(n)}<small>${esc(i)}</small></span></span><span class="v ${cls(v*s)}">${sg(v)}</span></li>`).join('');
}

const sums=s=>{const M=byId(),o={};for(const[k,v]of Object.entries(s.values))if(M[k]&&sign(M[k])>0){const c=CAT[M[k].cat]?M[k].cat:'inne';o[c]=(o[c]||0)+v}return o};
function structure(){
  const det=snaps.filter(s=>s.values),s=det.at(-1);if(!s){$('strinfo').textContent='Dodaj stan z podziałem na konta.';$('stack').innerHTML=$('cats').innerHTML='';$('timebox').hidden=true;return}
  const c=s===snaps.at(-1)?nowSnap():s,o=sums(c),T=assets(c)||1,ks=Object.keys(CAT).filter(k=>o[k]>0);
  $('strinfo').textContent=`Aktywa ${zl(assets(c))}. Stan na ${c===s?day(s.date):'dziś, '+day(iso(new Date()))}.`;
  $('stack').innerHTML=ks.map(k=>`<i style="flex:${o[k]/T} 1 0;background:var(${CAT[k][2]})"></i>`).join('');
  $('cats').innerHTML=ks.sort((a,b)=>o[b]-o[a]).map(k=>`<li><span class="n"><i class="dot" style="background:var(${CAT[k][2]})"></i>${CAT[k][0]}</span><span class="v">${zl(o[k])}</span><span class="v mut" style="width:4em">${n1.format(o[k]/T*100)}%</span></li>`).join('');
  $('timebox').hidden=det.length<2;
  const R=det.slice(-12),mx=Math.max(...R.map(assets),1);
  const keys=Object.keys(CAT),used=keys.filter(k=>R.some(s=>sums(s)[k]>0));
  $('tkey').innerHTML=used.map(k=>`<span><i class="dot" style="background:var(${CAT[k][2]})"></i>${CAT[k][0].replace(/ \(.*/,'')}</span>`).join('');
  // pełne procenty, które zawsze sumują się do 100
  const whole=(o,ks,T)=>{const p=ks.map(k=>o[k]/T*100),f=p.map(Math.floor);let r=100-f.reduce((a,b)=>a+b,0);p.map((v,i)=>[v-f[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,r).forEach(([,i])=>f[i]++);return f};
  $('time').innerHTML=R.map(s=>{const o=sums(s),ks=keys.filter(k=>o[k]>0),T=ks.reduce((t,k)=>t+o[k],0)||1,w=whole(o,ks,T);return`<div><div class="t"><span>${day(s.date)}</span><b>${zl0(assets(s))}</b></div><div class="bar">${ks.map((k,i)=>`<i style="width:${o[k]/mx*100}%;background:var(${CAT[k][2]});color:var(${CAT[k][2].replace('c','t')},#0d0d0c)" title="${CAT[k][0]}: ${zl(o[k])}, ${w[i]}%">${o[k]/mx>=.1?w[i]+'%':''}</i>`).join('')}</div></div>`}).reverse().join('');
}

function accounts(){
  const det=snaps.filter(s=>s.values),L=snaps.at(-1)?.values?nowSnap():det.at(-1),one=new Set(liveOn().map(e=>e[0])),val=a=>L?.values[a.id]||0;
  const row=a=>{const s=sign(a),v=L&&a.id in L.values,P=one.has(a.id)?det.at(-1):det.at(-2),d=v&&P&&a.id in P.values?L.values[a.id]-P.values[a.id]:null;
    return`<li><button class="acr ac" data-acc="${esc(a.id)}">${logo(a)}<span class="n">${esc(a.name)}<small>${esc(a.inst)}${notes?.[a.id]?NOTE:''}</small></span>${spark(serie(a.id))}<span class="v">${v?`<span${s<0&&L.values[a.id]>0?' class="owe"':''}>${zl(L.values[a.id])}</span>`:a.hidden?'':'brak stanu'}${d==null?'':`<small class="${cls(d*s)}">${d?sg(d):'bez zmian'}</small>`}</span></button></li>`};
  const grp=(t,l,sum,owe)=>`<div><div class="grp${owe?' owe':''}"><span>${t}</span><span>${sum?zl(l.reduce((x,a)=>x+val(a),0)):''}</span></div><ul class="list">${l.map(row).join('')||'<li class="mut">Brak</li>'}</ul></div>`;
  const on=sn=>acc.filter(a=>!a.hidden&&sign(a)===sn).sort((a,b)=>val(b)-val(a)),hid=acc.filter(a=>a.hidden);
  $('accs').innerHTML=grp('Aktywa',on(1),1)+grp('Zobowiązania',on(-1),1,1)+(hid.length?grp('Zamknięte',hid,0):'');
}
function history(){
  $('hist').innerHTML=snaps.map((s,i)=>{const b=snaps[i-1],d=b&&net(s)-net(b);return`<li><span class="n">${day(s.date)}${s.values?'':'<small>tylko suma</small>'}</span><span class="v">${zl(net(s))}${b?`<small class="${cls(d)}">${sg(d)}${pct(net(s),net(b))}</small>`:''}</span><button class="txt" data-snap="${esc(s.id)}" aria-label="Edytuj stan ${day(s.date)}">Edytuj</button></li>`}).reverse().join('');
}

/* formularz stanu */
function openSnap(id,draft){
  const s=snaps.find(x=>x.id===id),last=snaps.at(-1)?.values?nowSnap():snaps.filter(x=>x.values).at(-1),M=byId();
  S={id:s?s.id:null,had:s?s.values||{}:last?.values||{},mode:draft?.mode||(s&&!s.values?'sum':'acc')};
  $('sh').textContent=s?'Popraw stan':'Nowy stan kont';$('sdate').max=iso(new Date());$('sdate').value=draft?.date||(s?s.date:iso(new Date()));
  const base=s?s.values||{}:last?.values||{},list=acc.filter(a=>!a.hidden||(s?.values&&a.id in s.values)).filter(a=>s?.debt==null||sign(a)>0||a.id in s.values).sort((a,b)=>sign(b)-sign(a)||(a.order??99)-(b.order??99));
  $('srows').innerHTML=list.map(a=>`<label for="v-${esc(a.id)}" class="wl">${logo(a)}<span>${esc(a.name)}<small>${esc(a.inst)}${sign(a)<0?' (dług)':''}</small></span></label><input id="v-${esc(a.id)}" data-v="${esc(a.id)}" inputmode="decimal" autocomplete="off" value="${a.id in base?n2.format(base[a.id]):''}" placeholder="0,00">`).join('')+(s?.debt!=null?`<label for="v-debt">Zobowiązania razem<small>bez podziału na kredyty i kartę</small></label><input id="v-debt" data-v="*" inputmode="decimal" autocomplete="off" value="${n2.format(s.debt)}">`:'')||'<p class="mut" style="grid-column:1/-1">Nie masz jeszcze kont. Dodaj je w sekcji Konta albo wpisz samą sumę.</p>';
  $('snet').value=s&&!s.values?n2.format(net(s)):'';
  if(draft){for(const i of $('srows').querySelectorAll('input'))if(i.dataset.v in draft.vals)i.value=draft.vals[i.dataset.v];$('snet').value=draft.net}
  $('sdel').hidden=!s;$('sdel').textContent='Usuń ten stan';$('serr').hidden=true;mode(S.mode);if(!$('sd').open)$('sd').showModal();
}
function mode(m){S.mode=m;for(const b of $('smode').children)b.setAttribute('aria-pressed',b.dataset.m===m);$('srows').hidden=m!=='acc';$('ssum').hidden=m!=='sum';total()}
function read(){
  if(S.mode==='sum'){const v=num($('snet').value);return isNaN(v)?{bad:$('snet')}:{net:v,t:v}}
  const M=byId(),values={};let t=0,bad=null,debt;
  for(const i of $('srows').querySelectorAll('input')){const k=i.dataset.v,e=!i.value.trim();if(e&&k!=='*'&&!(k in S.had))continue;
    const v=e?0:num(i.value);if(isNaN(v)){bad??=i;continue}if(k==='*'){debt=v;t-=v}else{values[k]=v;t+=sign(M[k])*v}}
  return{values,t,bad,debt};
}
function total(){const r=read(),dt=$('sdate').value,b=snaps.filter(s=>s.date<dt&&s.id!==S.id).at(-1);
  $('stot').textContent=r.t==null?'Wpisz kwotę':`Wartość netto ${zl(r.t)}`+(b?`, ${sg(r.t-net(b))} od ${day(b.date)}`:'')}
const fail=(e,t,f)=>{e.textContent=t;e.hidden=false;f?.focus()};
const why=e=>'Nie udało się zapisać. Spróbuj ponownie.'+(e?.message?` (${e.message})`:'');
async function saveSnap(ev){ev.preventDefault();
  const r=read(),date=$('sdate').value;
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>iso(new Date()))return fail($('serr'),'Podaj datę, nie późniejszą niż dziś.',$('sdate'));
  if(r.bad)return fail($('serr'),'Wpisz kwotę cyframi, np. 12 500,00.',r.bad);
  if(S.mode==='acc'&&!Object.keys(r.values).length)return fail($('serr'),'Wpisz kwotę przynajmniej jednego konta albo wybierz „Tylko suma”.');
  if(snaps.some(s=>s.id===date&&s.id!==S.id))return fail($('serr'),`Stan na ${day(date)} już istnieje. Popraw go w Historii.`,$('sdate'));
  $('ssave').disabled=true;
  try{await db.doc('snapshots/'+date).set(S.mode==='sum'?{date,net:r.net}:{date,values:r.values,...(r.debt==null?{}:{debt:r.debt})});if(S.id&&S.id!==date)await db.doc('snapshots/'+S.id).delete();
    // pełny stan zastępuje wcześniejsze zmiany pojedynczych kont
    if(r.values)for(const k of Object.keys(live))if(live[k].d<=date&&(!S.id||r.values[k]!==S.had[k]))await db.doc('live/'+k).delete();
    $('sd').close();toast('Zapisano')}
  catch(e){fail($('serr'),why(e))}finally{$('ssave').disabled=false}
}
async function delSnap(){
  if(!$('sdel').dataset.sure){$('sdel').dataset.sure=1;$('sdel').textContent='Na pewno usunąć?';setTimeout(()=>{delete $('sdel').dataset.sure;$('sdel').textContent='Usuń ten stan'},4000);return}
  const{id,...old}=snaps.find(s=>s.id===S.id);
  try{await db.doc('snapshots/'+id).delete();$('sd').close();toast('Usunięto stan',()=>db.doc('snapshots/'+id).set(JSON.parse(JSON.stringify(old))))}catch(e){fail($('serr'),why(e))}
}
function toast(t,undo){const b=$('toast');b.firstChild.textContent=t;b.lastChild.hidden=!undo;b.lastChild.onclick=()=>{b.hidden=true;undo?.().catch(e=>toast(why(e)))};b.hidden=false;clearTimeout(timer);timer=setTimeout(()=>b.hidden=true,undo?9000:2500)}

/* konta */
function openAcc(id,draft){const a=acc.find(x=>x.id===id);A={id:a?.id||null,logo:draft?.logo??a?.logo??'',was:a?.logo??''};$('ah').textContent=a?'Popraw konto':'Nowe konto';
  $('aname').value=draft?.name??a?.name??'';$('ainst').value=draft?.inst??a?.inst??'';$('acat').value=draft?.cat??a?.cat??'gotowka';$('ahide').hidden=!a;$('ahide').textContent=a?.hidden?'Przywróć konto':'Zamknij konto';$('aerr').hidden=true;$('asame').dataset.set='';showLogo();$('ad').showModal()}
const bank=s=>(norm(s||'').match(/[a-z0-9]+/)||[''])[0]; // „PKO” i „PKO S.A.” to ten sam bank
const twins=()=>{const i=bank($('ainst').value);return i?acc.filter(x=>x.id!==A.id&&bank(x.inst)===i):[]};
function showLogo(){
  $('aprev').innerHTML=logo({logo:A.logo,inst:$('ainst').value.trim(),name:$('aname').value.trim()});$('aclr').hidden=!A.logo;$('apick').textContent=A.logo?'Zmień logo':'Wybierz logo';
  const t=twins(),on=A.logo&&A.logo!==A.was&&t.length>0;$('asamew').hidden=!on;$('asamet').textContent=on?`Użyj też przy: ${t.map(x=>x.name).join(', ')}`:'';
  if(on&&!$('asame').dataset.set)$('asame').checked=t.every(x=>!x.logo);
}
// zmniejsza obrazek do 160 px, obcina puste marginesy i zachowuje kolor tła logo
async function shrink(file){
  const url=URL.createObjectURL(file);
  try{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error('obraz'));im.src=url});
    const W=im.naturalWidth||400,H=im.naturalHeight||400,k=Math.min(1,600/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);
    const p=g.getImageData(0,0,w,h).data,at=(x,y)=>{const i=(y*w+x)*4;return[p[i],p[i+1],p[i+2],p[i+3]]},far=(a,b)=>Math.abs(a[3]-b[3])>24||a[3]>24&&Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])>36;
    const q=at(0,0),even=[at(w-1,0),at(0,h-1),at(w-1,h-1)].every(z=>!far(q,z));let x0=0,y0=0,x1=w-1,y1=h-1,bg='#fff';
    if(even){if(q[3]>230)bg=`rgb(${q[0]},${q[1]},${q[2]})`;let a=w,b=h,m=-1,n=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(far(q,at(x,y))){if(x<a)a=x;if(x>m)m=x;if(y<b)b=y;if(y>n)n=y}
      if(m>=0){x0=a;y0=b;x1=m;y1=n}}
    const cw=x1-x0+1,ch=y1-y0+1,o=document.createElement('canvas');o.width=o.height=160;const f=o.getContext('2d');f.fillStyle=bg;f.fillRect(0,0,160,160);f.imageSmoothingQuality='high';
    const pad=even?12:0,s=Math.min((160-2*pad)/cw,(160-2*pad)/ch);
    if(!even&&Math.max(cw,ch)/Math.min(cw,ch)<1.35){const z=Math.max(160/cw,160/ch);f.drawImage(c,x0,y0,cw,ch,(160-cw*z)/2,(160-ch*z)/2,cw*z,ch*z)}
    else f.drawImage(c,x0,y0,cw,ch,(160-cw*s)/2,(160-ch*s)/2,cw*s,ch*s);
    return o.toDataURL('image/jpeg',.9);
  }finally{URL.revokeObjectURL(url)}
}
async function saveAcc(ev){ev.preventDefault();const name=$('aname').value.trim();if(!name)return fail($('aerr'),'Podaj nazwę konta.',$('aname'));
  const v={name,inst:$('ainst').value.trim(),cat:$('acat').value};if(A.logo!==A.was)v.logo=A.logo;
  const same=!$('asamew').hidden&&$('asame').checked?twins():[];$('asave').disabled=true;
  try{A.id?await db.doc('accounts/'+A.id).update(v):await db.doc('accounts/a'+Date.now().toString(36)).set({...v,order:acc.length+1});for(const x of same)await db.doc('accounts/'+x.id).update({logo:A.logo});$('ad').close();toast(A.id?'Zapisano':'Dodano. Kwotę wpiszesz w stanie kont.')}catch(e){fail($('aerr'),why(e))}finally{$('asave').disabled=false}}

/* ===== wydatki ===== */
// [nazwa, czy to wydatek, czy łatwo ograniczyć]
const SC={jedzenie:['Zakupy spożywcze',1,0],restauracje:['Restauracje i jedzenie na wynos',1,1],transport:['Paliwo i transport',1,0],dom:['Mieszkanie i rachunki',1,0],abonamenty:['Abonamenty i subskrypcje',1,1],zdrowie:['Zdrowie i uroda',1,0],dzieci:['Dzieci i edukacja',1,0],zakupy:['Zakupy: ubrania, dom, elektronika',1,1],rozrywka:['Rozrywka i podróże',1,1],raty:['Raty i kredyty',1,0],ubezp:['Ubezpieczenia i podatki',1,0],oplaty:['Opłaty bankowe',1,1],gotowka:['Wypłaty z bankomatu',1,0],osoby:['Przelewy do osób',1,0],nieznane:['Bez kategorii',1,0],oszcz:['Oszczędności i inwestycje',0],wlasne:['Między własnymi kontami',0],wplywy:['Wpływy',0]};
const w=s=>new RegExp('\\b(?:'+s+')');
// [kategoria, nazwy firm, zwykłe słowa]; pierwsza pasująca wygrywa. Tekst bez polskich znaków, małe litery.
const RULES=[
['wlasne',null,'przelew wlasny|przelewy? wewnetrzn|na (?:rachunek|konto) wlasn|wlasne konto|miedzy wlasnymi|splata karty|splata zadluzenia karty|przelew na (?:rachunek|konto) oszcz|przelew z (?:rachunku|konta) oszcz'],
['oszcz','xtb|bossa|revolut invest|finax|portu\\b','obligacj|wplata na ik[ez]|\\bik(?:e|ze)\\b|lokat[ay]|fundusz inwest|biuro maklerskie'],
['gotowka','euronet|planet cash','bankomat|wyplata got|wyplata w bankom|wplatomat|atm\\b'],
['abonamenty','netflix|spotify|hbo|max\\.com|disney|youtube|google one|google play|google|apple\\.com|icloud|itunes|canal\\+|player\\.pl|skyshowtime|audible|legimi|audioteka|storytel|openai|chatgpt|claude|anthropic|adobe|microsoft|playstation|xbox|nintendo|steam|patreon|linkedin|dropbox|amazon prime|allegro smart|multisport','subskrypcj|abonament rtv|prenumerat|abonament'],
['restauracje','mcdonald|kfc|burger king|pizza hut|dominos|pyszne|glovo|uber ?\\*? ?eats|wolt|bolt ?food|starbucks|costa coffee|subway|popeyes|max premium|north fish|da grasso|green caffe|so coffee','restaur|pizz|kebab|sushi|bistro|kawiar|cafe|caffe|coffee|cukiern|lodziar|burger|bar\\b|pub\\b|gastro|jedzenie poza domem|catering'],
['jedzenie','biedronka|lidl|zabka|kaufland|auchan|carrefour|dino\\b|netto\\b|aldi|stokrotka|lewiatan|intermarche|polomarket|frisco|selgros|makro|spar\\b|topaz|groszek|freshmarket|eurocash|bio family|lisner','delikates|piekarn|spozyw|warzyw|miesn|supermarket|zywnosc'],
['transport','orlen|shell|circle k|lotos|moya|amic|uber\\b|bolt\\b|freenow|intercity|pkp|koleo|jakdojade|mpk|ztm|zkm|skycash|flixbus|polregio|koleje|traficar|panek|mpay|bp\\b|avia\\b','paliw|stacja|parking|autostrad|taxi|bilet miejsk|myjni|wulkaniz|serwis samoch|auto serwis|przejazd|transport'],
['zdrowie','rossmann|hebe|super-?pharm|doz\\b|gemini|luxmed|lux med|medicover|enel-?med|ziko|sephora|douglas|znanylekarz','aptek|dentyst|stomatol|przychod|lekarz|medyczn|klinik|szpital|fryzjer|kosmet|optyk|zdrowi|uroda'],
['dzieci','smyk|librus|empik school','przedszkol|zlobek|szkol|zajecia|korepet|uczeln|uniwersyt|kurs\\b|dzieci|edukacj'],
['ubezp','pzu|warta\\b|allianz|hestia|link ?4|generali|uniqa|compensa|proama','ubezpiecz|polisa|urzad skarb|podat|zus\\b|mandat|skladka'],
['raty',null,'rata\\b|raty\\b|splata kredyt|splata pozycz|kredyt (?:got|hipot|rat|samoch)|pozyczk'],
['oplaty',null,'prowizj|oplata za (?:karte|prowadzenie|przelew|obslug|konto|wyplat)|oplata mies|odsetki|oplaty? bankow|oplaty i odsetki'],
['dom','pge|tauron|enea|energa|e\\.on|pgnig|innogy|veolia|mpwik|orange|t-mobile|play\\b|p4\\b|plus\\b|polkomtel|upc|vectra|netia|inea|toya|polsat box','czynsz|wspolnota|spoldziel|wodociag|gaz\\b|prad\\b|energi|internet|telefon komork|rachunek za|rachunki\\b|najem|wynajem|odpad|smieci|mieszkan|ogrzewan|administracj'],
['rozrywka','cinema city|multikino|helios|booking|airbnb|ryanair|wizz|lot\\b|empik|ticketmaster|ebilet|going|calypso|zdrofit|itaka|tui|rainbow|coral\\b|lotto','kino|teatr|hotel|hostel|nocleg|silowni|fitness|muze|koncert|bilet|podroz|wakacj|rozrywk|sport|basen|aquapark'],
['zakupy','allegro|amazon|zalando|h&m|zara\\b|reserved|sinsay|cropp|house\\b|ccc\\b|eobuwie|decathlon|ikea|leroy|castorama|obi\\b|media ?expert|media ?markt|rtv ?euro|euro-net|x-?kom|morele|temu\\b|aliexpress|shein|pepco|action|vinted|olx|tk maxx|jysk|agata|bricomarche|mediamarkt|komputronik|kik\\b|half price|modivo|answear|ebay','odziez|obuw|elektronik|meble|sklep|ksiegarn|remont|ubrani'],
['osoby',null,'przelew na telefon|blik p2p|przelew blik|blik na telefon']
].map(([c,b,g])=>[c,b&&w(b),g&&w(g)]);
const norm=s=>s.normalize('NFC').toLowerCase().replace(/ł/g,'l').replace(/[^\x00-\x7f]/g,c=>c.normalize('NFD')[0]);
const cap=s=>s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
const BRAND={hbo:'HBO',kfc:'KFC',xtb:'XTB',pkp:'PKP',pge:'PGE',pzu:'PZU',upc:'UPC',ztm:'ZTM',mpk:'MPK',zkm:'ZKM',ccc:'CCC',olx:'OLX',obi:'OBI',bp:'BP',tui:'TUI',doz:'DOZ',p4:'Play',lot:'LOT',zabka:'Żabka',ikea:'IKEA','h&m':'H&M',mcdonald:"McDonald's"};
const FIRST=['wlasne','oszcz','gotowka'];
const guess=(s,k)=>{const n=norm(s),name=m=>BRAND[m[0]]||cap(m[0]),low=RULES.filter(r=>!FIRST.includes(r[0]));let m;
  for(const[c,b,g]of RULES)if(FIRST.includes(c)){if(m=b&&n.match(b))return[c,name(m)];if(g.test(n))return[c,null]}
  for(const[c,b]of low)if(m=b&&n.match(b))return[c,name(m)]; // najpierw nazwy firm, potem zwykłe słowa
  for(const[c,,g]of low)if(g&&g.test(n))return[c,null];
  const q=k&&norm(k);if(q)for(const[c,,g]of RULES)if(g&&g.test(q))return[c,null];return['nieznane',null]};
const JUNK=/zakup przy uzyciu karty( w kraju| za granica)?|platnosc (?:karta|web|blik|internetowa)[^,]*?(?= |$)|transakcja nierozliczona|transakcja karta( platnicza)?|data transakcji:?\s*[\d.\/ -]*|(?:przelew|zlecenie) (?:wychodzacy|zewnetrzny|przychodzacy|internetowy|ekspresowy|stale)|przelew (?:krajowy|na rachunek|z rachunku)|tytul(?:em)?:|nazwa (?:odbiorcy|nadawcy):|lokalizacja:|adres:|miasto:.*|kraj:.*|zakup blik|platnosc|zakup|blik|karta|\bul\.?(?= )|\bsp\.? ?z\.? ?o\.? ?o\.?|\bs\.? ?a\.?(?= |$)/g;
function merchant(s){
  const b=guess(s)[1];if(b)return b;let n=norm(s),o=s.normalize('NFC');
  if(n.length===o.length){let out='',i=0;for(const m of n.matchAll(JUNK)){out+=o.slice(i,m.index)+' ';i=m.index+m[0].length}o=out+o.slice(i)}
  o=o.split('|').find(x=>/\p{L}{2}/u.test(x))||'';
  const t=o.split(/[\s,;|/\\]+/).filter(x=>/\p{L}{2}/u.test(x)&&!/\d{3}/.test(x)).slice(0,3).join(' ').replace(/[.:*"]+$/,'');
  return cap(t)||'Bez opisu';
}

/* czytanie CSV i Excela */
function decode(buf){const u=new Uint8Array(buf);if(u[0]===0xff&&u[1]===0xfe)return new TextDecoder('utf-16le').decode(u);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch{
    const a=new TextDecoder('windows-1250').decode(u),b=new TextDecoder('iso-8859-2').decode(u),q=s=>(s.match(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g)||[]).length;return q(b)>q(a)?b:a}}
function rowsOf(t,sep){const R=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const x=t[i];
  if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
  else if(x==='"'&&!c.trim()){q=true;c=''}else if(x===sep){r.push(c.trim());c=''}else if(x==='\n'){r.push(c.trim());R.push(r);r=[];c=''}else if(x!=='\r')c+=x}
  if(c||r.length){r.push(c.trim());R.push(r)}return R.filter(r=>r.some(Boolean))}
function pdate(s){s=String(s||'').trim().replace(/^'/,'');let m=s.match(/^(\d{4})[-./]?(\d\d)[-./]?(\d\d)(?!\d)/),y,o,d;if(m)[,y,o,d]=m;else if(m=s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/))[,d,o,y]=m;else return null;
  const t=new Date(+y,o-1,+d);return t.getMonth()===o-1&&t.getDate()===+d&&+y>1990&&+y<2100?iso(t):null}
function pamt(s){s=String(s??'').replace(/[−–]/g,'-').replace(/[^\d,.\-]/g,'');if(!/\d/.test(s))return NaN;const c=s.lastIndexOf(','),p=s.lastIndexOf('.'),k=Math.max(c,p);
  if(k>=0){const tail=s.length-k-1,dec=(c>=0&&p>=0)||tail!==3;s=dec?s.slice(0,k).replace(/[.,]/g,'')+'.'+s.slice(k+1):s.replace(/[.,]/g,'')}
  if(/-$/.test(s))s='-'+s.slice(0,-1);return Math.round(+s*100)/100}
const readCsv=t=>{t=t.replace(/^\ufeff/,'');return readTab([';',',','\t','|'].map(s=>rowsOf(t,s)))};
// Excel: biblioteka ładuje się dopiero przy takim pliku, sam plik zostaje w telefonie
let xl=null;
const excel=()=>xl??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='xlsx.js';s.onload=()=>ok(window.XLSX);s.onerror=()=>{xl=null;s.remove();no(Error('biblioteka'))};document.head.append(s)});
const kind=(u,t)=>u[0]===0x50&&u[1]===0x4b||u[0]===0xd0&&u[1]===0xcf?'bin':/^\s*(<\?xml|<!doctype html|<html|<table|<meta|<style)/i.test(t.slice(0,300))?'html':/^%PDF/.test(t)?'pdf':'csv';
async function readXls(u,t,k){
  const X=await excel(),w=k==='html'?X.read(t,{type:'string',raw:true}):X.read(u,{type:'array',cellNF:true,cellFormula:false,cellHTML:false,sheetRows:20000});
  const txt=c=>{if(!c||c.v==null||c.t==='e')return'';if(c.t==='n'){if(c.z&&X.SSF.is_date(c.z)){const d=X.SSF.parse_date_code(c.v);return d?.y>1900?`${d.y}-${p2(d.m)}-${p2(d.d)}`:''}return Number.isInteger(c.v)?String(c.v):c.v.toFixed(2)}return String(c.v).trim()};
  const P=w.SheetNames.map(n=>{const s=w.Sheets[n];if(!s?.['!ref'])return null;const g=X.utils.decode_range(s['!ref']),R=[];
    for(let r=g.s.r;r<=g.e.r;r++){const l=[];for(let c=g.s.c;c<=Math.min(g.e.c,g.s.c+60);c++)l.push(txt(s[X.utils.encode_cell({r,c})]));if(l.some(Boolean))R.push(l)}
    return readTab([R])}).filter(Boolean);
  return P.sort((a,b)=>toTx(b,b.c).tx.length-toTx(a,a.c).tx.length)[0]||null}
function readTab(L){
  let best=null;
  for(const R of L){
    for(let i=0;i<Math.min(R.length,60);i++){const h=R[i].map(x=>norm(x).replace(/^#/,'').trim());if(h.length<3)continue;
      const D=h.findIndex(x=>/^data\b|^date/.test(x)&&x.length<40),K=h.findIndex(x=>/kwota|amount|obciazen/.test(x)&&x.length<60);
      if(D>=0&&K>=0){const ok=R.slice(i+1,i+30).filter(r=>r.some(pdate)).length;if(!best||ok>best.ok)best={R,h,i,ok}}}}
  if(!best||!best.ok){ // bez nagłówka: zgadnij kolumny po zawartości
    for(const T of L){const R=T.filter(r=>r.length>2&&r.some(pdate));if(R.length&&(!best?.ok||R.length>best.ok))best={R,h:[...Array(Math.max(...R.map(r=>r.length)))].map((_,i)=>'kolumna '+(i+1)),i:-1,ok:R.length,raw:1}}}
  if(!best?.ok)return null;
  const{R,h,i}=best,body=R.slice(i+1),first=l=>{for(const re of l){const k=h.findIndex(x=>re.test(x));if(k>=0)return k}return -1};
  const n=Math.max(h.length,...body.slice(0,50).map(r=>r.length));while(h.length<n)h.push('');
  const c={date:first([/^data (operacji|transakcji)/,/^data(?! ksieg| walut)/,/^data|^date/]),amt:first([/kwota w walucie rach/,/^kwota transakcji/,/^kwota( operacji)?$/,/^kwota(?!.*(blok|plat))/,/^amount/]),out:-1,inn:-1};
  if(c.amt<0){c.out=first([/obciazen|wyplat|debit/]);c.inn=first([/uznan|wplyw|wplat|credit/])}
  if(best.raw){const sc=f=>h.map((_,k)=>body.filter(r=>f(r[k])).length),a=sc(pdate);c.date=a.indexOf(Math.max(...a));const b=sc(x=>/^[-+−]?[\d\s\u00a0.]*[.,]\d\d(\s*[A-Z]{3})?$/.test(x||''));c.amt=b.indexOf(Math.max(...b))}
  c.kat=h.findIndex(x=>/^kategoria/.test(x));const ak=c.amt>=0?c.amt:c.out;c.cur=h.findIndex((x,k)=>k>ak&&k<=ak+1&&/^walut/.test(x));
  c.txt=h.map((x,k)=>k).filter(k=>![c.date,c.amt,c.out,c.inn,c.kat].includes(k)&&(best.raw?body.some(r=>/\p{L}{3}/u.test(r[k]||'')&&!pdate(r[k])):/kontrahent|odbiorc|nadawc|opis|szczegol|tytul|typ tr|rodzaj|description/.test(h[k])&&!/numer|nr |rachun|bank/.test(h[k])||!h[k]&&k>h.findIndex(y=>/^opis/.test(y))&&h.some(y=>/^opis/.test(y))));
  return{h,body,c,pre:R.slice(0,Math.max(0,i)).flat().join(' ').slice(0,1500)};
}
function toTx(P,c,flip){
  const out=[],seen={};let skip=0,cur=0;
  const rank=(k,a)=>{const x=P.h[k];return/odbiorc/.test(x)&&!/nadawc/.test(x)?a<0?0:3:/nadawc/.test(x)&&!/odbiorc/.test(x)?a<0?9:0:/kontrahent|odbiorc/.test(x)?0:/typ tr|rodzaj/.test(x)?8:1};
  const LAB=/(?:rachunek|nazwa|adres) (?:odbiorcy|nadawcy) ?:|(?:lokalizacja|adres|tytuł|numer telefonu|numer karty|nr karty|numer referencyjny) ?:|data i czas operacji ?:[\s\d:.-]*|oryginalna kwota operacji ?:[\s\d.,]*(?:[A-Z]{3})?/gi;
  for(const r of P.body){const d=pdate(r[c.date]);let a=c.amt>=0?pamt(r[c.amt]):NaN;
    if(c.amt<0){const o=pamt(r[c.out]),i=pamt(r[c.inn]);a=o?-Math.abs(o):i?Math.abs(i):NaN}
    if(!d||isNaN(a)||!a){if(d)skip++;continue}
    const u=(c.cur>=0&&r[c.cur]||'').trim();if(/^[A-Z]{3}$/.test(u)&&u!=='PLN'){cur++;continue}
    if(flip)a=-a;
    let t=[...c.txt].sort((x,y)=>rank(x,a)-rank(y,a)||x-y).map(k=>r[k]||'').filter(Boolean).join(' | ');
    t=t.replace(LAB,' ').replace(/[\d*xX]{4}[ ]?[\d*xX]{2,4}[*xX][\d*xX ]*\d{4}/g,' ').replace(/(?:\d[ -]?){9,}\d?/g,' ').replace(/['\u00a0\s]+/g,' ').replace(/(?:\| ?){2,}/g,'| ').replace(/^[ |]+|[ |]+$/g,'').slice(0,170); // bez numerów kont, kart i telefonów
    const id=d+'|'+a+'|'+t;seen[id]=(seen[id]||0)+1;const x={d,a,t,n:seen[id]};const k=c.kat>=0&&r[c.kat];if(k)x.k=k.slice(0,50);out.push(x)}
  return{tx:out,skip,cur};
}
const txId=x=>x.d+'|'+x.a+'|'+x.t+'|'+x.n;

/* dane i obliczenia */
let packs=null,demo=null,drules={},rules={},per=null,rng=null,cut=20,Q=[],I=null,T=null,shown=40,all=[];
const mName=new Intl.DateTimeFormat('pl-PL',{month:'long',year:'numeric'}),mShort=new Intl.DateTimeFormat('pl-PL',{month:'short'}),mD=m=>D(m+'-01');
const rkey=x=>(x.a>0?'+':'')+x.m;
function derive(){
  all=(demo||packs||[]).flatMap(p=>(Array.isArray(p.tx)?p.tx:[]).filter(x=>pdate(x.d)&&isFinite(x.a)).map(x=>({...x,a:+x.a,t:String(x.t||''),p:p.id,acct:p.acct,an:p.name})));
  for(const x of all){x.m=merchant(x.t);x.mo=x.d.slice(0,7);let c=guess(x.t,x.k)[0];if(x.a>0&&!['wlasne','oszcz'].includes(c)&&!(c!=='nieznane'&&/zwrot|refund|korekta/.test(norm(x.t))))c='wplywy';x.auto=c;x.cat=c}
  // ta sama kwota wychodzi z jednego konta i wpada na drugie w ciągu 2 dni: przelew własny
  const inn={};for(const x of all)if(x.a>0)(inn[x.a]??=[]).push(x);
  for(const x of all)if(x.a<0&&['nieznane','osoby','wlasne'].includes(x.auto)){const y=inn[-x.a]?.find(y=>!y.used&&y.acct!==x.acct&&Math.abs(days(x.d,y.d))<=2);if(y){y.used=1;x.cat=y.cat='wlasne'}}
  for(const x of all){const r=(demo?drules:rules)[rkey(x)];if(SC[r])x.cat=r;if(SC[x.c])x.cat=x.c}
  all.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:a.a-b.a);
}
const isOut=x=>SC[x.cat][1], sumOut=l=>-l.reduce((t,x)=>t+(isOut(x)?x.a:0),0), group=(l,f)=>{const o={};for(const x of l)(o[f(x)]??=[]).push(x);return o};
const bars=(l,mx,attr='')=>l.map(([k,t,v,s])=>`<${attr?'button class="sb" '+attr+'="'+esc(k)+'"':'div'}><span class="t"><span>${esc(t)}</span><b>${zl0(v)}</b></span><span class="track"><i style="width:${Math.max(0,v)/mx*100}%;background:var(--stroke)"></i></span>${s?`<small>${s}</small>`:''}</${attr?'button':'div'}>`).join('');

// zakres dat: wybrane dni, a do średniej liczba miesięcy, z których naprawdę są dane
const mEnd=m=>{const[y,n]=m.split('-').map(Number);return iso(new Date(y,n,0))},inPer=x=>per==='avg'||(per==='rng'?x.d>=rng.a&&x.d<=rng.b:x.mo===per);
const rngOf=(k,ms)=>{const l=ms.at(-1),y=l.slice(0,4),f=k==='y'?ms.find(m=>m.startsWith(y)):k==='all'?ms[0]:ms.at(-k)||ms[0];return{a:f+'-01',b:mEnd(l)}};
function months(a,b){let t=0;for(let m=a.slice(0,7);m<=b.slice(0,7);){const e=mEnd(m),s=m+'-01';t+=(days(a>s?a:s,b<e?b:e)+1)/+e.slice(8);const[y,n]=m.split('-').map(Number);m=iso(new Date(y,n,1)).slice(0,7)}return t}
function spend(){
  if(tab!=='wydatki')return;
  $('title').textContent='Wydatki';$('sempty').hidden=!packs||all.length>0;$('sp').hidden=!all.length;$('sbody').hidden=!all.length;
  $('spwait').hidden=!!packs;$('demob').hidden=!demo;if(!all.length)return;
  const ms=[...new Set(all.map(x=>x.mo))].sort(),bm=group(all,x=>x.mo),now=iso(new Date()).slice(0,7),firstDay=all.at(-1).d;
  const full=ms.filter(m=>m!==now&&!(m===firstDay.slice(0,7)&&+firstDay.slice(8)>5));
  if(per==='rng'){rng||=rngOf(3,ms);bm.rng=all.filter(inPer)}else if(per!=='avg'&&!ms.includes(per))per=full.at(-1)||ms.at(-1);
  const R=per==='rng',lo=+firstDay.slice(8)>5?firstDay:ms[0]+'-01',hi=ms.at(-1)===now?iso(new Date()):mEnd(ms.at(-1)),ra=R&&rng.a>lo?rng.a:lo,rb=R&&rng.b<hi?rng.b:hi,rm=R&&ra<=rb?months(ra,rb):0;
  const base=(per==='avg'?(full.length?full:ms):R?[]:full.filter(m=>m!==per)),avg=(f,l=base)=>l.length?l.reduce((t,m)=>t+f(bm[m]),0)/l.length:null;
  const val=f=>per==='avg'?avg(f):f(bm[per]),of=c=>l=>-l.reduce((t,x)=>t+(x.cat===c?x.a:0),0);
  const cur=per==='avg'?base.flatMap(m=>bm[m]):bm[per],div=per==='avg'?base.length:1,out=val(sumOut),A=per==='avg'?null:avg(sumOut),inc=val(l=>-of('wplywy')(l));
  $('spnum').innerHTML=(hush?'•••••':n0.format(Math.round(out)||0))+' <small>zł</small>';
  $('spsub').textContent=per==='avg'?`średnio wydajesz na miesiąc`:R?`wydane, ${day(rng.a)} – ${day(rng.b)}`:`wydane, ${mName.format(mD(per))}`;
  $('spcmp').textContent=R?(!bm.rng.length?'W tych dniach nie ma transakcji.':rm>=1.5?`Średnio ${zl0(out/rm)} na miesiąc.`:'')+(bm.rng.length&&(rng.a<lo||rng.b>hi)?` Wczytane dane są od ${day(lo)} do ${day(hi)}.`:''):per==='avg'?`Policzone z ${base.length} ${base.length===1?'miesiąca':'miesięcy'}.`:per===now?'Ten miesiąc jeszcze trwa.':A==null?'Dodaj wyciągi z innych miesięcy, a zobaczysz porównanie.':Math.abs(out-A)<1?'Tyle co zwykle.':`O ${zl0(Math.abs(out-A))} ${out>A?'więcej':'mniej'} niż średnio w innych miesiącach.`;
  const accs=new Set(all.map(x=>x.acct)),gap=base.some(m=>new Set(bm[m].map(x=>x.acct)).size<accs.size)||per!=='avg'&&new Set(bm[per].map(x=>x.acct)).size<accs.size;
  if(gap&&base.length)$('spcmp').textContent+=' Uwaga: nie każdy miesiąc ma wyciągi ze wszystkich kont, więc porównanie jest niepełne.';
  const cm=ms.slice(-12),tot=cm.map(m=>sumOut(bm[m])),mx=Math.max(...tot,1);
  $('mchart').innerHTML=cm.map((m,i)=>`<button data-m="${m}" aria-pressed="${R?m+'-01'<=rng.b&&mEnd(m)>=rng.a:m===per}" aria-label="${mName.format(mD(m))}: ${zl0(tot[i])}"><b>${hush?'':nf(1).format(tot[i]/1e3)+'k'}</b><i style="height:${Math.max(0,tot[i])/mx*100}%"></i><span>${mShort.format(mD(m))}</span></button>`).join('');
  $('per').innerHTML=`<option value="avg">Średnio na miesiąc</option><option value="rng">Zakres dat</option>`+[...ms].reverse().map(m=>`<option value="${m}">${mName.format(mD(m))}</option>`).join('');$('per').value=per;$('rngw').hidden=!R;
  if(R){$('rfrom').value=rng.a;$('rto').value=rng.b;const qs=[['3','3 mies.'],['6','6 mies.'],['y','Rok '+ms.at(-1).slice(0,4)],['all','Wszystko']];press('rngq',qs,qs.find(([k])=>{const z=rngOf(k,ms);return z.a===rng.a&&z.b===rng.b})?.[0])}
  const sav=val(of('oszcz'));
  $('sflow').innerHTML=[['Wpływy',inc],['Wydatki',out],['Zostaje',inc-out]].map(([t,v])=>`<div><h3>${t}</h3><p class="num ${t==='Zostaje'?cls(Math.round(v)):''}" style="font-size:clamp(20px,4.5vw,40px)">${zl0(v)}</p></div>`).join('');
  $('sflown').textContent=Math.abs(sav)>=1?`W tym ${zl0(sav)} odłożone na oszczędności i inwestycje. Przelewy między własnymi kontami nie są liczone.`:'Przelewy między własnymi kontami i na oszczędności nie są liczone jako wydatki.';
  // kategorie
  const ks=Object.keys(SC).filter(k=>SC[k][1]).map(k=>[k,SC[k][0],val(of(k)),avg(of(k))]).filter(x=>x[2]>=1).sort((a,b)=>b[2]-a[2]),kx=Math.max(...ks.map(k=>k[2]),1);
  $('scats').innerHTML=bars(ks.map(([k,t,v,a])=>[k,t,v,`${n0.format(out>0?v/out*100:0)}% wydatków`+(per!=='avg'&&per!==now&&a!=null&&Math.abs(v-a)>=20?`, <span class="${v>a?'down':'up'}">${sg(v-a,zl0)} względem średniej</span>`:'')]),kx,'data-c')||'<p class="mut">W tym okresie nie ma wydatków.</p>';
  const mg=Object.entries(group(cur.filter(isOut),x=>x.m)).map(([m,l])=>[m,m,-l.reduce((t,x)=>t+x.a,0)/div,l.length]).filter(x=>x[2]>=1).sort((a,b)=>b[2]-a[2]).slice(0,10),gx=Math.max(...mg.map(m=>m[2]),1);
  $('smer').innerHTML=bars(mg.map(([k,t,v,n])=>[k,t,v,per==='avg'?`${n} ${plural(n,'płatność','płatności','płatności')} w całym okresie`:`${n} ${plural(n,'płatność','płatności','płatności')}`]),gx);
  tips(ks,cur,R?Math.max(1,rm):div,bm,full.length?full:ms,now);list();files();
}
function tips(ks,cur,div,bm,mon,now){
  const L=[],yr=v=>`${zl0(v*12)} rocznie`+(per==='rng'?' (obok średnia na miesiąc)':'');
  if(per!=='avg'&&per!==now)for(const[k,t,v,a]of ks)if(a>=20&&k!=='nieznane'&&v>a*1.15&&v-a>50)L.push([v-a,`${t}: więcej niż zwykle`,`Zwykle ${zl0(a)}, teraz ${zl0(v)}.`]);
  L.sort((a,b)=>b[0]-a[0]).splice(3);
  const pay=cur.filter(x=>isOut(x)&&x.a<0),sub=pay.filter(x=>x.cat==='abonamenty'),st=-sub.reduce((t,x)=>t+x.a,0)/div;
  if(st>=1)L.push([st,'Abonamenty',`${[...new Set(sub.map(x=>x.m))].slice(0,6).map(esc).join(', ')}. To ${yr(st)}. Sprawdź, z których korzystasz.`]);
  const fee=-pay.filter(x=>x.cat==='oplaty').reduce((t,x)=>t+x.a,0)/div;if(fee>=1)L.push([fee,'Opłaty bankowe',`To ${yr(fee)}. Często da się ich uniknąć, zmieniając konto lub spełniając warunki banku.`]);
  const sm=pay.filter(x=>x.a>-30&&['jedzenie','restauracje','zakupy','rozrywka','nieznane'].includes(x.cat)),ss=-sm.reduce((t,x)=>t+x.a,0)/div,sn=Math.round(sm.length/div);if(sn>=8)L.push([ss,'Drobne zakupy do 30 zł',`${sn} ${plural(sn,'płatność','płatności','płatności')} w miesiącu, razem ${yr(ss)}.`]);
  $('stips').innerHTML=L.map(([v,t,s])=>`<li><span class="n">${esc(t)}<small>${s}</small></span><span class="v">${zl0(v)}</span></li>`).join('')||'<li class="mut">W tym okresie nic nie odstaje. Porównaj inne miesiące.</li>';
  const E=Object.keys(SC).filter(k=>SC[k][2]).map(k=>[k,SC[k][0],mon.reduce((t,m)=>t-bm[m].reduce((s,x)=>s+(x.cat===k?x.a:0),0),0)/mon.length]).filter(x=>x[2]>=1).sort((a,b)=>b[2]-a[2]),tot=E.reduce((t,x)=>t+x[2],0);
  press('scut',[['10','10%'],['20','20%'],['30','30%'],['50','50%']],String(cut));
  $('scutn').textContent=zl0(tot*cut/100*12)+' rocznie';$('scutt').textContent=tot?`Tyle zostanie w kieszeni, gdy ograniczysz o ${cut}% wydatki, z których najłatwiej zrezygnować (${zl0(tot*cut/100)} miesięcznie).`:'Nie widać jeszcze wydatków, z których łatwo zrezygnować.';
  $('scutl').innerHTML=bars(E.map(([k,t,v])=>[k,t,v*cut/100*12]),Math.max(...E.map(e=>e[2]*cut/100*12),1));
}
function list(){
  const q=norm($('sq').value.trim()),f=$('sfc').value,opts=`<option value="">Wszystkie kategorie</option>`+Object.entries(SC).map(([k,c])=>`<option value="${k}">${c[0]}</option>`).join('');
  if(!$('sfc').options.length)$('sfc').innerHTML=opts;
  const l=all.filter(x=>inPer(x)&&(!f||x.cat===f)&&(!q||norm(x.m+' '+x.t).includes(q)));
  const un=all.filter(x=>x.cat==='nieznane'&&inPer(x)).length;
  $('sun').hidden=!un||f==='nieznane';$('sun').textContent=`${un} ${plural(un,'płatność','płatności','płatności')} bez kategorii. Przypisz je`;
  $('stx').innerHTML=l.slice(0,shown).map(x=>`<li><button class="acr" style="grid-template-columns:minmax(0,1fr) auto" data-t="${esc(x.p+'~'+txId(x))}"><span class="n">${esc(x.m)}<small>${day(x.d)}, ${SC[x.cat][0]}</small></span><span class="v ${x.a>0?'up':''}">${sg(x.a)}</span></button></li>`).join('')||'<li class="mut">Nic nie znaleziono.</li>';
  $('smore').hidden=l.length<=shown;$('smore').textContent=`Pokaż więcej (${l.length-shown})`;
}
function files(){
  $('sfiles').innerHTML=Object.entries(group((demo||packs).filter(p=>p.tx?.length),p=>p.acct)).map(([a,l])=>{const d=l.flatMap(p=>p.tx.map(x=>x.d)).sort();return`<li><span class="wl">${logo(acc.find(x=>x.id===a)||{name:l[0].name})}<span class="n">${esc(l[0].name)}<small>${d.length} ${plural(d.length,'transakcja','transakcje','transakcji')}, ${day(d[0])} – ${day(d.at(-1))}</small></span></span><button class="txt" data-del="${esc(a)}">Usuń</button></li>`}).join('');
}

/* zakładka Dane */
function hub(){
  const L=snaps.at(-1),n=snaps.length;$('t1').textContent=n?`${n} ${plural(n,'stan','stany','stanów')} kont`:'Jeszcze pusta';
  $('t2').textContent=ui.backup?`Ostatnia: ${day(ui.backup)}`:'Nie masz jeszcze kopii';$('t3').textContent='Jak przyrastają Twoje inwestycje';$('t4').textContent='Majątek, wpływy i wydatki';
}
// zmiana konta w okresie, liczona od pierwszego znanego stanu
// flows: {id:{list:[{d,v}]}}, v<0 to wypłata. Wpłata z dnia stanu jest już w tym stanie, więc liczą się późniejsze niż pierwszy stan.
const INV=['emerytura','obligacje','inwestycje'],flowsOf=a=>INV.includes(a.cat)&&flows[a.id]?.list||[];
const lastD=(e,id)=>e.cur?liveOn().find(x=>x[0]===id)?.[1].d||snaps.at(-1).date:e.date;
function earn(a,r,to){const all=flowsOf(a);if(!all.length||r.gone||r.since>=to)return{};const l=all.filter(x=>x.d>r.since&&x.d<=to),dep=l.reduce((t,x)=>t+x.v,0),n=days(r.since,to),base=r.v0+l.reduce((t,x)=>t+x.v*days(x.d,to)/n,0);return{ok:1,dep,g:r.d-dep,base}} // base: średnio zaangażowane pieniądze
const three=(dep,g,base)=>[['Wpłaty',zl0(dep),''],['Zysk',sg(g,zl0),cls(Math.round(g))],['Zwrot',base>0?sg(g/base*100,x=>n1.format(x)+'%'):'–',cls(Math.round(g))]].map(([t,v,c])=>`<div><h3>${t}</h3><p class="num g3 ${c}">${v}</p></div>`).join('');
const chg=(P,a)=>{const f=P.find(s=>a.id in s.values),e=P.at(-1);if(!f||!P.some(s=>s.values[a.id]))return null;const v0=f.values[a.id],v1=e.values[a.id]??0;const r={a,v0,v1,d:v1-v0,s:sign(a),since:f.date,late:f!==P[0],gone:!(a.id in e.values),n:days(f.date,e.date)};return{...r,e:earn(a,r,lastD(e,a.id))}};
const avgM=(d,n)=>n>45?`, średnio ${sg(d/(n*864e5/MON),zl0)} na miesiąc`:'';
// stany z podziałem na konta, na końcu bieżący
const states=()=>{const det=snaps.filter(s=>s.values);if(!snaps.at(-1)?.values||!liveOn().length)return det;const N={...nowSnap(),id:'now',date:iso(new Date())};return[...(det.at(-1).date===N.date?det.slice(0,-1):det),N]};
const F={p:'0',a:null,b:null,kind:'inv',bank:'',show:'all',sort:'best'};
function stats(){
  const E=states(),ok=E.length>1,Z=E.at(-1),known=new Set(E.flatMap(s=>Object.keys(s.values)));$('qwait').hidden=ok;for(const i of['qf','qs1','qs2'])$(i).hidden=!ok;if(!ok)return;
  const near=m=>{const d=D(Z.date),want=iso(new Date(d.getFullYear(),d.getMonth()-m,Math.min(d.getDate(),28))),x=E.slice(0,-1).reduce((x,s)=>Math.abs(days(s.date,want))<Math.abs(days(x.date,want))?s:x);return m===1||Math.abs(days(x.date,want))<=20?x:null};
  const PS=[['1','1 mies.'],['3','3 mies.'],['6','6 mies.'],['12','Rok']].filter(([m])=>near(+m));if(+F.p&&!PS.some(p=>p[0]===F.p))F.p='0';
  press('qper',[...PS,['0','Od początku'],['x','Wybierz daty']],F.p);
  let i=0,j=E.length-1;if(+F.p)i=E.indexOf(near(+F.p));if(F.p==='x'){const x=E.findIndex(s=>s.id===F.a),y=E.findIndex(s=>s.id===F.b);i=x<0?0:x;j=y<0?E.length-1:y;if(i>j)[i,j]=[j,i];if(i===j)j<E.length-1?j++:i--}
  const opt=(l,on)=>l.map(([k,t])=>`<option value="${esc(k)}"${k===on?' selected':''}>${esc(t)}</option>`).join(''),dl=l=>[...l].reverse().map(s=>[s.id,s.id==='now'?'Dziś':day(s.date)]);
  $('qx').hidden=F.p!=='x';$('qa').innerHTML=opt(dl(E.slice(0,-1)),E[i].id);$('qb').innerHTML=opt(dl(E.slice(1)),E[j].id);
  const kc=a=>CAT[a.cat]?a.cat:'inne',have=acc.filter(a=>known.has(a.id)),ks=Object.keys(CAT).filter(k=>have.some(a=>kc(a)===k)),inv=ks.some(k=>INV.includes(k));if(CAT[F.kind]&&!ks.includes(F.kind)||F.kind==='inv'&&!inv)F.kind='all';
  const inK=a=>F.kind==='all'||(F.kind==='inv'?INV.includes(kc(a)):F.kind==='ass'?sign(a)>0:F.kind==='debt'?sign(a)<0:kc(a)===F.kind),bk=[...new Set(have.filter(inK).map(a=>a.inst).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pl'));if(!bk.includes(F.bank))F.bank='';
  $('qkind').innerHTML=opt([...(inv?[['inv','Inwestycje']]:[]),['all','Wszystkie konta'],['ass','Aktywa'],['debt','Zobowiązania'],...ks.map(k=>[k,CAT[k][0]])],F.kind);$('qbank').innerHTML=opt([['','Wszystkie'],...bk.map(b=>[b,b])],F.bank);$('qshow').value=F.show;$('qsort').value=F.sort;
  const P=E.slice(i,j+1),A=P[0],B=P.at(-1),X=have.filter(a=>inK(a)&&(!F.bank||a.inst===F.bank));
  // dawne stany mają zobowiązania tylko łącznie, więc nie da się ich wtedy rozdzielić na konta
  const lump=A.debt!=null||B.debt!=null,owe=F.kind==='debt'||CAT[F.kind]?.[1]===-1,neg=X.some(a=>sign(a)<0),cut1=lump&&neg,drop=cut1&&X.some(a=>sign(a)>0);
  const sum=s=>!F.bank&&['all','ass','debt'].includes(F.kind)?{all:net,ass:assets,debt}[F.kind](s):neg&&!drop&&s.debt!=null?null:(drop?X.filter(a=>sign(a)>0):X).reduce((t,a)=>t+(s.values[a.id]||0)*(owe?1:sign(a)),0);
  const T=P.map(s=>({t:+D(s.date),d:s.date,v:sum(s)})).filter(q=>q.v!=null),q0=T[0],q1=T.at(-1);
  $('qh').textContent=[F.kind==='inv'?'Inwestycje':F.kind==='all'?(F.bank?'':'Cały majątek'):F.kind==='ass'?'Aktywa':F.kind==='debt'?'Zobowiązania':CAT[F.kind][0],F.bank].filter(Boolean).join(', ');
  const has=X.length&&T.length>1;$('qplot').hidden=!has;$('qnum').textContent=has?sg(q1.v-q0.v):'';$('qnum').className='num '+(has?cls((q1.v-q0.v)*(owe?-1:1)):'');
  $('qtxt').textContent=!X.length?'Żadne konto nie pasuje do wybranych filtrów.':has?`Z ${zl(q0.v)} na ${zl(q1.v)}${pct(q1.v,q0.v)}. ${day(q0.d)} – ${day(q1.d)}${avgM(q1.v-q0.v,days(q0.d,q1.d))}.`:'W tym okresie jest za mało danych, żeby policzyć zmianę.';
  if(has)chart($('qplot'),T,owe?-1:1);
  const R=X.filter(a=>!(lump&&sign(a)<0)).map(a=>chg(P,a)).filter(Boolean);
  if(cut1&&!F.bank&&(F.kind==='all'||F.kind==='debt'))R.push({v0:debt(A),v1:debt(B),d:debt(B)-debt(A),s:-1,since:A.date,n:days(A.date,B.date)});
  const e=r=>Math.abs(r.d)<.005?0:r.d*r.s,rel=r=>r.v0>0?e(r)/r.v0:e(r)>0?1e9:e(r)<0?-1e9:0,up=R.filter(r=>e(r)>0).length,dn=R.filter(r=>e(r)<0).length;
  $('qcnt').textContent=`Na plus: ${up}, na minus: ${dn}, bez zmian: ${R.length-up-dn}. Dotknij konta, aby zobaczyć jego wykres.`;
  const l=R.filter(r=>F.show==='all'||(F.show==='up'?e(r)>0:e(r)<0)).sort({best:(a,b)=>e(b)-e(a),worst:(a,b)=>e(a)-e(b),pct:(a,b)=>rel(b)-rel(a),val:(a,b)=>b.v1-a.v1,gain:(a,b)=>(b.e?.ok?b.e.g:-1e12)-(a.e?.ok?a.e.g:-1e12)}[F.sort]),mx=Math.max(...l.map(r=>Math.abs(r.d)),1);
  $('qlist').innerHTML=l.map(r=>{const c=cls(e(r)),g=r.a?'button':'div';return`<${g} class="sb strow"${r.a?` type="button" data-acc="${esc(r.a.id)}"`:''}><span class="t"><span class="wl">${r.a?logo(r.a):'<span class="lg" aria-hidden="true">−</span>'}<span>${esc(r.a?.name||'Zobowiązania razem')}</span></span><b class="${c}">${c?sg(r.d):'bez zmian'}${c&&r.v0>0?`<small>${pct(r.v1,r.v0).trim().replace(/[()]/g,'')}</small>`:''}</b></span><span class="track"><i style="width:${Math.abs(r.d)/mx*100}%;background:var(${c?'--'+c:'--line'})"></i></span><small>${r.late&&!r.n?`Pierwszy stan ${day(r.since)}: ${zl0(r.v1)}`:`Z ${zl0(r.v0)} na ${zl0(r.v1)}${r.late?`, od ${day(r.since)}`:''}${r.gone?', konto zamknięte':''}${c?avgM(r.d,r.n):''}`}.</small>${r.e?.ok?`<small>Wpłaty ${zl0(r.e.dep)}, zysk <b class="${cls(Math.round(r.e.g))}">${sg(r.e.g,zl0)}</b>${r.e.base>0?` (${sg(r.e.g/r.e.base*100,x=>n1.format(x)+'%')})`:''}.</small>`:''}</${g}>`}).join('')||'<p class="mut">Żadne konto nie pasuje do wybranych filtrów.</p>';
  const late=R.filter(r=>r.late&&r.v0>0),iv=R.filter(r=>r.a&&INV.includes(r.a.cat)&&!r.gone),wi=iv.filter(r=>r.e.ok),no=iv.filter(r=>!r.e.ok&&!flowsOf(r.a).length),S3=k=>wi.reduce((t,r)=>t+r.e[k],0);
  $('qg').hidden=!wi.length;$('qg').innerHTML=wi.length?three(S3('dep'),S3('g'),S3('base')):'';
  $('qgt').textContent=wi.length?(no.length?`Bez kont, które nie mają wpisanych wpłat: ${no.map(r=>r.a.name).join(', ')}.`:''):iv.length?'Dotknij inwestycji na liście poniżej i wpisz wpłaty, a zobaczysz tu sam zysk.':'';
  $('qnote').textContent=(wi.length?'Zysk to zmiana stanu minus wpisane wpłaty. Zwrot liczę od średnio zaangażowanych pieniędzy w tym okresie, nie w skali roku.':'Zmiana obejmuje wpłaty, wypłaty i zyski razem.')+(late.length?` W tym okresie doszły: ${late.map(r=>r.a.name).join(', ')}. Tutaj liczę je od pierwszego stanu, a w sumie na górze razem z kwotą początkową.`:'')+(cut1&&!(!F.bank&&(F.kind==='all'||F.kind==='debt'))?' W tym okresie kredyty i karty są zapisane tylko jako jedna suma, więc nie da się ich tu pokazać osobno'+(drop?' i nie ma ich w wyniku.':'.'):'');
}
$('qper').onclick=e=>{const k=e.target.dataset.k;if(k){F.p=k;stats()}};for(const[i,k]of[['qkind','kind'],['qbank','bank'],['qshow','show'],['qsort','sort'],['qa','a'],['qb','b']])$(i).onchange=e=>{if(k==='a'||k==='b'){F.a=$('qa').value;F.b=$('qb').value}else F[k]=e.target.value;stats()};
$('qlist').onclick=$('yout').onclick=e=>{const i=e.target.closest('[data-acc]')?.dataset.acc;if(i)view(i)};

let yOn=null;
function yearly(){
  const now=iso(new Date()),cy=now.slice(0,4),TX=demo?[]:all,Y=[...new Set([...snaps.map(s=>s.date),...TX.map(x=>x.d)].map(d=>d.slice(0,4)))].sort().reverse();
  press('yrs',Y.map(y=>[y,y]),'');$('yout').innerHTML='';$('yplot').hidden=true;
  if(!Y.length){$('yhead').innerHTML='<p class="mut">Podsumowanie pojawi się, gdy dodasz stany kont albo wczytasz wyciągi.</p>';return}
  // na początku roku ciekawsze jest podsumowanie poprzedniego
  const y=Y.includes(yOn)?yOn:Y[0]===cy&&now.slice(5,7)<='02'&&Y[1]?Y[1]:Y[0];press('yrs',Y.map(v=>[v,v]),y);
  // początek: stan z przełomu roku, a gdy go nie ma, pierwszy w roku; koniec: stan najbliższy 1 stycznia następnego roku
  const j0=y+'-01-01',nx=(+y+1)+'-01-01',lim=(+y+1)+'-01-15',b=snaps.filter(s=>s.date<=j0&&s.date>=(y-1)+'-12-15').at(-1)||snaps.find(s=>s.date>=j0&&s.date<nx);
  const C=snaps.filter(s=>b&&s.date>=b.date&&s.date>=j0&&s.date<=(y===cy?now:lim));let e=C.length?C.reduce((x,s)=>Math.abs(days(s.date,nx))<=Math.abs(days(x.date,nx))?s:x):null;
  const lv=liveOn().map(x=>x[1].d).sort();if(e&&e===snaps.at(-1)&&lv.length&&lv.at(-1)<=lim)e={...nowSnap(),date:y===cy?now:lv.at(-1)};
  const ok=b&&e&&b.date<e.date,d=ok?net(e)-net(b):0,sec=(t,h)=>`<section class="band"><h2>${t}</h2>${h}</section>`,li=(t,s,v,c='',x='')=>`<li><span class="n">${t}${s?`<small>${s}</small>`:''}</span><span class="v ${c}">${v}${x?`<small>${x}</small>`:''}</span></li>`,ul=l=>`<ul class="list yl" style="margin-top:12px">${l.join('')}</ul>`;
  $('yhead').innerHTML=ok?`<p style="font-weight:600">Twój majątek ${d<0?'zmalał':'wzrósł'} o</p><p class="num ${cls(d)}">${zl(Math.abs(d))}<small style="font-size:.55em;letter-spacing:0;white-space:nowrap"> ${pct(net(e),net(b))}</small></p><p class="mut">Z ${zl(net(b))} na ${zl(net(e))}. ${day(b.date)} – ${e.date===now?'dziś':day(e.date)}.</p>`:`<p class="mut">${b?'W tym roku jest dopiero jeden stan kont, więc nie ma jeszcze z czym porównać.':'Nie ma stanów kont z tego roku.'}</p>`;
  let out='',P=[];
  if(ok){P=[...snaps.filter(s=>s.date>=b.date&&s.date<e.date),e];$('yplot').hidden=false;chart($('yplot'),P.map(s=>({t:+D(s.date),v:net(s)})))}
  if(ok&&b.values&&e.values){const g=(s,k)=>{const o=sums(s);return k.reduce((t,c)=>t+(o[c]||0),0)};
    const gains=()=>{const l=acc.filter(a=>INV.includes(a.cat)).map(a=>chg(P.filter(s=>s.values),a)).filter(r=>r&&!r.gone),w=l.filter(r=>r.e.ok),no=l.filter(r=>!flowsOf(r.a).length),S3=k=>w.reduce((t,r)=>t+r.e[k],0),p=t=>`<p class="mut" style="margin-top:12px">${t}</p>`;
      return w.length?`<h3 style="margin-top:24px">Inwestycje: wpłaty i zysk</h3><div class="three" style="margin-top:10px;max-width:640px">${three(S3('dep'),S3('g'),S3('base'))}</div>`+(no.length?p(`Bez kont, które nie mają wpisanych wpłat: ${esc(no.map(r=>r.a.name).join(', '))}.`):''):p('Wpłaty i zyski są tu liczone razem. Wpisz wpłaty przy inwestycjach w zakładce Konta, a zobaczysz sam zysk.')};
    out+=sec('Co się zmieniło w portfelu',ul([['Inwestycje i emerytura',['emerytura','obligacje','inwestycje']],['Konta i oszczędności',['gotowka']],['Nieruchomości',['nieruchomosci']],['Inne aktywa',['inne']]].map(([t,k])=>[t,g(b,k),g(e,k),1]).concat([['Zobowiązania',debt(b),debt(e),-1]]).filter(x=>x[1]||x[2]).map(([t,p,q,s])=>li(t,`z ${zl0(p)} na ${zl0(q)}`,sg(q-p,zl0),cls(Math.round(q-p)*s),pct(q,p).trim().replace(/[()]/g,''))))+gains())}
  const X=TX.filter(x=>x.d.slice(0,4)===y),of=(l,c)=>-l.reduce((t,x)=>t+(x.cat===c?x.a:0),0);let dear=null;
  if(X.length){const inc=-of(X,'wplywy'),sp=sumOut(X),sv=of(X,'oszcz'),ds=X.map(x=>x.d).sort(),bm=group(X,x=>x.mo),mo=Object.keys(bm),pay=X.filter(x=>isOut(x)&&x.a<0);
    dear=mo.map(m=>[m,sumOut(bm[m])]).sort((a,b)=>b[1]-a[1]);
    out+=sec('Wpływy i wydatki',`<div class="three" style="margin-top:14px">${[['Wpływy',inc],['Wydatki',sp],['Zostało',inc-sp]].map(([t,v])=>`<div><h3>${t}</h3><p class="num ${t==='Zostało'?cls(Math.round(v)):''}" style="font-size:clamp(20px,4.5vw,40px)">${zl0(v)}</p></div>`).join('')}</div>`+ul([...(sv>=1?[li('Odłożone i zainwestowane','przelewy na oszczędności i inwestycje',zl0(sv))]:[]),...(inc>0?[li('Część wpływów, która została','',n0.format((inc-sp)/inc*100)+'%',cls(inc-sp))]:[]),...(mo.length>1?[li('Średnie wydatki na miesiąc','',zl0(sp/Math.max(1,months(+ds[0].slice(8)>5?ds[0]:ds[0].slice(0,8)+'01',ds.at(-1).slice(0,7)===now.slice(0,7)?now:mEnd(ds.at(-1).slice(0,7))))))]:[])])+`<p class="mut" style="margin-top:12px">Policzone z wyciągów od ${day(ds[0])} do ${day(ds.at(-1))}.</p>`);
    const ks=Object.keys(SC).filter(k=>SC[k][1]).map(k=>[k,SC[k][0],of(X,k)]).filter(x=>x[2]>=1).sort((a,b)=>b[2]-a[2]).slice(0,6),ms=Object.entries(group(X.filter(isOut),x=>x.m)).map(([m,l])=>[m,m,sumOut(l),`${l.length} ${plural(l.length,'płatność','płatności','płatności')}`]).filter(x=>x[2]>=1).sort((a,b)=>b[2]-a[2]).slice(0,5),top=pay.sort((a,b)=>a.a-b.a)[0];
    if(ks.length)out+=sec('Na co poszło najwięcej',`<div class="cols"><div class="bars">${bars(ks.map(([k,t,v])=>[k,t,v,`${n0.format(v/sp*100)}% wydatków`]),ks[0][2])}</div><div><h3 style="margin-bottom:12px">Najwięcej zapłacone u</h3><div class="bars">${bars(ms,ms[0]?.[2]||1)}</div></div></div>`+(top?`<p style="margin-top:20px"><b>Największa pojedyncza płatność:</b> ${zl(-top.a)}, ${esc(top.m)}, ${day(top.d)}.</p>`:''))
  }else out+=sec('Wpływy i wydatki',`<p class="mut" style="margin-bottom:14px">${demo?'W Wydatkach jest teraz włączony przykład. Zakończ go, aby zobaczyć swoje dane.':'Nie ma wyciągów z tego roku. Wczytaj je w Wydatkach, a zobaczysz tu wpływy i najwyższe wydatki.'}</p><a class="btn" href="#wydatki">Przejdź do Wydatków</a>`);
  const G=ok?mchg().filter(x=>x.k.slice(0,4)===y&&x.a>=b.date).sort((a,b)=>b.v-a.v):[],R=ok&&P.every(s=>s.values)?acc.map(a=>chg(P,a)).filter(r=>r&&!(r.s<0&&(b.debt!=null||e.debt!=null))&&Math.abs(r.d)>=1).sort((a,b)=>b.d*b.s-a.d*a.s):[],nm=k=>mName.format(mD(k)),rec=[];
  if(G.length>1){rec.push(li('Najlepszy miesiąc',nm(G[0].k),sg(G[0].v,zl0),cls(G[0].v)));rec.push(li('Najsłabszy miesiąc',nm(G.at(-1).k),sg(G.at(-1).v,zl0),cls(G.at(-1).v)))}
  if(dear?.length>1)rec.push(li('Najdroższy miesiąc',nm(dear[0][0]),zl0(dear[0][1])),li('Najtańszy miesiąc',nm(dear.at(-1)[0]),zl0(dear.at(-1)[1])));
  const r0=R[0],r1=R.at(-1),from=r=>esc(r.a.name)+(r.late?`, od ${day(r.since)}`:'');
  if(r0&&r0.d*r0.s>0)rec.push(li('Konto, które najwięcej zyskało',from(r0),sg(r0.d,zl0),'up'));if(r1&&r1.d*r1.s<0)rec.push(li('Konto, które najwięcej straciło',from(r1),sg(r1.d,zl0),'down'));
  if(rec.length)out+=sec('Rekordy roku',ul(rec));
  $('yout').innerHTML=out;
}
$('yrs').onclick=e=>{const k=e.target.dataset.k;if(k){yOn=k;yearly()}};

/* import */
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'inne';
async function pick(fl){
  if(demo&&fl.length)setDemo(false);
  Q=[];for(const f of fl){let P=null,bad='';try{const u=new Uint8Array(await f.arrayBuffer()),t=decode(u),k=kind(u,t);
    if(k==='pdf')bad='To jest plik PDF. W banku wybierz eksport historii do Excela lub CSV.';
    else if(k==='csv')P=readCsv(t);
    else{for(const b of['simp','simp2'])$(b).disabled=true;toast('Czytam plik Excel…');P=await readXls(u,t,k)}
  }catch(e){bad=e?.message==='biblioteka'?'Nie udało się wczytać modułu do Excela. Otwórz aplikację ponownie z włączonym internetem.':/password/i.test(e?.message||'')?'Ten plik jest zabezpieczony hasłem. Zapisz go w Excelu bez hasła i spróbuj ponownie.':'Nie udało się odczytać tego pliku. Spróbuj pobrać go z banku jeszcze raz.'}
  finally{for(const b of['simp','simp2'])$(b).disabled=false}
  Q.push({name:f.name,P,bad})}
  $('sfile').value='';I={i:0,add:0,dup:0};if(Q.length)step();
}
function step(){
  const q=Q[I.i];$('ih').textContent=Q.length>1?`Plik ${I.i+1} z ${Q.length}`:'Import wyciągu';$('iname').textContent=q.name;$('ierr').hidden=true;
  $('iok').hidden=!q.P;$('isave').hidden=!q.P;$('iskip').textContent=Q.length>1&&I.i<Q.length-1?'Pomiń ten plik':'Anuluj';
  if(!q.P)fail($('ierr'),q.bad||'Nie znalazłem w tym pliku dat i kwot. Sprawdź, czy to historia operacji z banku.');
  else{
    const L=acc.filter(a=>!a.hidden&&['gotowka','karta'].includes(a.cat)),src=norm(q.name+' '+q.P.pre),hit=[['mbank',/mbank/],['ing',/\bing\b|ingbank/],['alior',/alior|kryteria transakcji/],['pko',/pko|ipko/],['velo',/velo/]].find(([,r])=>r.test(src))?.[0]||(q.P.h.includes('typ transakcji')?'pko':/dane kontrahenta/.test(q.P.h.join())?'ing':'');
    const g=hit&&(L.find(a=>norm(a.name).includes(hit)&&a.cat==='gotowka')||L.find(a=>norm(a.inst).includes(hit)));
    $('iacc').innerHTML=(g?'':'<option value="">Wybierz konto</option>')+L.map(a=>`<option value="${esc(a.id)}"${a===g?' selected':''}>${esc(a.name)}${a.inst&&!a.name.includes(a.inst)?' ('+esc(a.inst)+')':''}</option>`).join('')+'<option value="*">Inne konto</option>';$('iother').value='';
    const o=(id,k,none)=>$(id).innerHTML=(none?`<option value="-1">${none}</option>`:'')+q.P.h.map((h,j)=>`<option value="${j}"${j===k?' selected':''}>${esc(h||'kolumna '+(j+1))}</option>`).join('');
    o('icd',q.P.c.date);o('ica',q.P.c.amt,q.P.c.amt<0?'Osobne kolumny wpłat i wypłat':'');o('ict',q.P.c.txt[0]??-1,'Wykryte automatycznie');$('ict').value=-1;$('iflip').checked=false;prev();
  }
  if(!$('id').open)$('id').showModal();
}
function prev(){
  const q=Q[I.i],c={...q.P.c,date:+$('icd').value,amt:+$('ica').value};if(+$('ict').value>=0)c.txt=[+$('ict').value];if(c.amt!==q.P.c.amt)c.cur=-1;
  $('iow').hidden=$('iacc').value!=='*';const r=I.r=toTx(q.P,c,$('iflip').checked),d=r.tx.map(x=>x.d).sort(),o=r.tx.filter(x=>x.a<0);
  $('isum').textContent=r.tx.length?`${r.tx.length} ${plural(r.tx.length,'transakcja','transakcje','transakcji')}, ${day(d[0])} – ${day(d.at(-1))}. Wychodzące: ${zl0(-o.reduce((t,x)=>t+x.a,0))}, przychodzące: ${zl0(r.tx.reduce((t,x)=>t+Math.max(0,x.a),0))}.`:'W wybranych kolumnach nie ma dat i kwot. Zmień kolumny poniżej.';
  $('iwarn').textContent=[r.cur&&`Pomijam ${r.cur} w obcej walucie.`,r.skip&&`Pomijam ${r.skip} bez kwoty (np. blokady).`,r.tx.length&&!o.length&&'Wszystkie kwoty są dodatnie. Jeśli to wydatki, zaznacz „Odwróć znak kwot” poniżej.'].filter(Boolean).join(' ');
  $('iprev').innerHTML=r.tx.slice(0,4).map(x=>`<li><span class="n">${esc(merchant(x.t))}<small>${day(x.d)}, ${SC[x.a>0?'wplywy':guess(x.t,x.k)[0]][0]}</small></span><span class="v">${sg(x.a)}</span></li>`).join('');
  $('isave').disabled=!r.tx.length;
}
async function saveImp(ev){ev.preventDefault();
  let a=$('iacc').value,name;if(!a)return fail($('ierr'),'Wybierz, z którego konta jest ten plik.',$('iacc'));
  if(a==='*'){name=$('iother').value.trim();if(!name)return fail($('ierr'),'Wpisz nazwę konta.',$('iother'));a='x-'+slug(name)}else name=acc.find(x=>x.id===a).name;
  $('isave').disabled=true;$('ierr').hidden=true;
  try{let add=0,dup=0;
    for(const[m,l]of Object.entries(group(I.r.tx,x=>x.d.slice(0,7)))){
      const ref=db.doc(`txs/${m}_${a}`),s=await ref.get();if(s.metadata?.fromCache)throw Error('brak połączenia z bazą');
      const old=s.exists?JSON.parse(JSON.stringify(s.data().tx||[])):[],has=new Set(old.map(txId)),nw=l.filter(x=>!has.has(txId(x)));dup+=l.length-nw.length;add+=nw.length;
      if(nw.length)await ref.set({month:m,acct:a,name,tx:[...old,...nw]})}
    I.add+=add;I.dup+=dup;next();
  }catch(e){fail($('ierr'),why(e));$('isave').disabled=false}
}
function next(){if(I.i<Q.length-1){I.i++;$('isave').disabled=false;step()}else{$('id').close();Q=[];if(I.add)per=null;spend();if(I.add||I.dup)toast(!I.add?`Te transakcje są już wczytane (${I.dup}).`:`Dodano ${I.add} ${plural(I.add,'transakcję','transakcje','transakcji')}.`+(I.dup?` Pominięto powtórzone: ${I.dup}.`:''))}}

/* zmiana kategorii */
function openTx(k){const i=k.indexOf('~'),p=k.slice(0,i),id=k.slice(i+1);T=all.find(x=>x.p===p&&txId(x)===id);if(!T)return;
  $('th').textContent=T.m;$('tamt').textContent=sg(T.a);$('tinfo').textContent=`${day(T.d)}, ${T.an}`;$('tdesc').textContent=T.t||'Bank nie podał opisu.';
  $('tcat').innerHTML=Object.entries(SC).map(([k,c])=>`<option value="${k}"${k===T.cat?' selected':''}>${c[0]}</option>`).join('');
  const n=all.filter(x=>rkey(x)===rkey(T)).length;$('tall').checked=true;$('tallt').textContent=`Zapamiętaj dla wszystkich „${T.m}” (teraz ${n})`;$('terr').hidden=true;$('td').showModal()}
/* przykład: zmyślone transakcje, tylko w pamięci strony */
function demoData(){
  const now=new Date(),P=[],R=[1,.86,1.12,.94,1.2];
  for(let b=5;b>0;b--){
    const s=new Date(now.getFullYear(),now.getMonth()-b,1),m=iso(s).slice(0,7),k=R[5-b],A=[],B=[];
    const add=(l,d,a,t)=>{const x={d:m+'-'+String(d).padStart(2,'0'),a:Math.round(a*100)/100,t,n:1};x.n+=l.filter(y=>y.d===x.d&&y.a===x.a&&y.t===x.t).length;l.push(x)};
    add(A,1,-1850,'Czynsz najem mieszkania');add(A,3,-214.6*k,'PGE Obrót rachunek za prąd');add(A,5,-79,'Orange Polska faktura');
    add(A,10,8200,'Wynagrodzenie za pracę');add(A,11,-1200,'Przelew na konto oszczędnościowe');add(A,12,-43,'NETFLIX.COM');add(A,14,-23.99,'SPOTIFY');add(A,16,-129,'Siłownia karnet');
    [2,6,9,13,17,20,24,27].forEach((d,i)=>add(A,d,-(92+i*17)*k,['BIEDRONKA','LIDL','ŻABKA','BIEDRONKA','AUCHAN','LIDL','ŻABKA','BIEDRONKA'][i]));
    [4,15,26].forEach((d,i)=>add(A,d,-(210+i*14)*k,['ORLEN','BP','ORLEN'][i]));
    [7,14,21,28].forEach((d,i)=>add(B,d,-(58+i*23)*k*k,['PYSZNE.PL','Restauracja Pod Lipą','UBER EATS','PYSZNE.PL'][i]));
    add(B,8,-189*k,'ZALANDO');add(B,19,-246*k,'ALLEGRO');add(B,18,-64.5*k,'APTEKA');add(B,22,-72,'MULTIKINO');if(b%2)add(B,25,-349,'MEDIA EXPERT');add(B,23,-85,'Usługi Kowalski');
    P.push({id:'demo-a-'+m,acct:'demo-a',name:'Konto przykładowe',tx:A},{id:'demo-b-'+m,acct:'demo-b',name:'Karta przykładowa',tx:B})}
  return P}
function setDemo(on){demo=on?demoData():null;drules={};per=null;shown=40;$('sfc').value='';$('sq').value='';derive();render();scrollTo(0,0)}
$('demo').onclick=()=>setDemo(true);$('demox').onclick=()=>setDemo(false);

async function saveTx(ev){ev.preventDefault();const c=$('tcat').value;
  if(demo){if($('tall').checked){drules[rkey(T)]=c;for(const p of demo)for(const x of p.tx)if((x.a>0?'+':'')+merchant(x.t)===rkey(T))delete x.c}else{const x=demo.find(p=>p.id===T.p)?.tx.find(x=>txId(x)===txId(T));if(x)x.c=c}$('td').close();derive();spend();return toast('Zmieniono w przykładzie')}
  $('tsave').disabled=true;
  try{
    const edit=async(p,f)=>{const ref=db.doc('txs/'+p),s=await ref.get();if(!s.exists||s.metadata?.fromCache)throw Error('brak połączenia z bazą');const v=JSON.parse(JSON.stringify(s.data()));f(v.tx);await ref.set(v)};
    if($('tall').checked){const k=rkey(T),ids=new Set(all.filter(x=>x.c&&rkey(x)===k).map(x=>x.p));rules={...rules,[k]:c};await db.doc('spend/rules').set({map:rules});
      for(const p of ids)await edit(p,tx=>{for(const x of tx)if((x.a>0?'+':'')+merchant(x.t)===k)delete x.c})}
    else await edit(T.p,tx=>{const x=tx.find(x=>txId(x)===txId(T));if(x)x.c=c});
    $('td').close();derive();spend();toast('Zapisano kategorię')
  }catch(e){fail($('terr'),why(e))}finally{$('tsave').disabled=false}}
async function delAcct(b){
  if(demo)return setDemo(false);
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Na pewno?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Usuń'}},4000);return}
  const l=packs.filter(p=>p.acct===b.dataset.del).map(({id,...v})=>[id,JSON.parse(JSON.stringify(v))]);b.disabled=true;
  try{for(const[id]of l)await db.doc('txs/'+id).delete();toast('Usunięto wyciągi',async()=>{for(const[id,v]of l)await db.doc('txs/'+id).set(v)})}catch(e){toast(why(e));b.disabled=false}}

for(const b of['simp','simp2'])$(b).onclick=()=>$('sfile').click();
$('sfile').onchange=e=>pick([...e.target.files]);$('if').onsubmit=saveImp;$('iskip').onclick=next;$('id').addEventListener('cancel',()=>{Q=[]});
for(const i of['iacc','icd','ica','ict','iflip'])$(i).onchange=prev;
$('per').onchange=e=>{per=e.target.value;shown=40;spend()};for(const i of['rfrom','rto'])$(i).onchange=()=>{const a=$('rfrom').value||rng.a,b=$('rto').value||rng.b;rng=a<=b?{a,b}:i==='rfrom'?{a,b:a}:{a:b,b};shown=40;spend()};
$('rngq').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k){rng=rngOf(k,[...new Set(all.map(x=>x.mo))].sort());shown=40;spend()}};$('mchart').onclick=e=>{const m=e.target.closest('button')?.dataset.m;if(m){per=m;shown=40;spend()}};
$('scut').onclick=e=>{if(e.target.dataset.k){cut=+e.target.dataset.k;spend()}};
$('scats').onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(c){$('sfc').value=c;$('sq').value='';shown=40;list();$('stxh').scrollIntoView({block:'start'})}};
$('sun').onclick=()=>{$('sfc').value='nieznane';shown=40;list()};
$('sq').oninput=()=>{shown=40;list()};$('sfc').onchange=()=>{shown=40;list()};$('smore').onclick=()=>{shown+=60;list()};
$('stx').onclick=e=>{const k=e.target.closest('[data-t]')?.dataset.t;if(k)openTx(k)};$('tf').onsubmit=saveTx;
$('sfiles').onclick=e=>{if(e.target.dataset.del)delAcct(e.target)};

/* warunki promocji: notatka i zdjęcia */
function openNote(id,draft){const a=acc.find(x=>x.id===id);if(!a||!notes)return;const n=notes[id];
  N={id,ph:photosOf(n).map(i=>({id:i,src:sklad.url(i),old:1})),gone:[],was:n?.text||''};
  $('nacc').textContent=[a.name,a.inst].filter(Boolean).join(', ');$('ntext').value=draft?.text??N.was;$('nerr').hidden=true;$('naddw').hidden=!blobs;$('ncancel').textContent='Anuluj';photos();$('nd').showModal()}
function photos(){$('nph').innerHTML=N.ph.map((p,i)=>`<div><button type="button" class="ph" data-p="${i}" aria-label="Powiększ zdjęcie ${i+1}"><img src="${esc(p.src)}" alt="Zdjęcie ${i+1}"></button><button type="button" class="txt" data-rm="${i}" aria-label="Usuń zdjęcie ${i+1}">Usuń</button></div>`).join('')}
// do 2200 px: drobny druk zostaje czytelny, a plik ma zwykle poniżej 1 MB
async function photo(file){const url=URL.createObjectURL(file);
  try{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error('obraz'));im.src=url});
    const k=Math.min(1,2200/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);
    return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('obraz')),'image/jpeg',.86))
  }finally{URL.revokeObjectURL(url)}}
const dirty=()=>N&&($('ntext').value!==N.was||N.gone.length>0||N.ph.some(p=>!p.old));
function closeNote(){for(const p of N.ph){if(p.blob)URL.revokeObjectURL(p.src);if(!p.old&&p.id)blobs?.delete(p.id).catch(()=>{})}N=null;$('nd').close()}
function cancelNote(e){e?.preventDefault();if($('nsave').disabled)return;if(dirty()&&!$('ncancel').dataset.sure){$('ncancel').dataset.sure=1;$('ncancel').textContent='Odrzucić zmiany?';setTimeout(()=>{delete $('ncancel').dataset.sure;$('ncancel').textContent='Anuluj'},4000);return}delete $('ncancel').dataset.sure;closeNote()}
async function saveNote(ev){ev.preventDefault();const n=N,b=$('nsave'),text=$('ntext').value.trim();b.disabled=true;$('nerr').hidden=true;
  try{const nw=n.ph.filter(p=>!p.id);let i=0;for(const p of nw){b.textContent=`Wysyłam zdjęcie ${++i} z ${nw.length}…`;p.id=(await blobs.upload(p.blob,{type:'image/jpeg'})).id}
    b.textContent='Zapisuję…';const ref=db.doc('notes/'+n.id),ids=n.ph.map(p=>p.id);
    if(text||ids.length)await ref.set({text,photos:ids,updated:iso(new Date())});else await ref.delete();
    for(const p of n.ph)p.old=1;for(const x of n.gone)blobs?.delete(x).catch(()=>{}); // dopiero gdy zapis się udał
    closeNote();toast('Zapisano warunki')
  }catch(e){fail($('nerr'),e?.code==='quota_or_state'?'Brakuje miejsca na zdjęcia. Usuń któreś ze starszych.':why(e))}finally{b.disabled=false;b.textContent='Zapisz'}}
$('vnote').onclick=()=>openNote(V);$('nf').onsubmit=saveNote;$('ncancel').onclick=cancelNote;
$('nd').addEventListener('cancel',e=>{if(e.target===$('nd'))cancelNote(e)});
$('nadd').onclick=()=>$('nfile').click();
$('nfile').onchange=async e=>{const l=[...e.target.files];e.target.value='';const n=N;$('nerr').hidden=true;$('nsave').disabled=true;let bad=0;
  for(const f of l){try{const blob=await photo(f);if(N===n)n.ph.push({blob,src:URL.createObjectURL(blob)})}catch{bad++}}
  $('nsave').disabled=false;if(N!==n)return;photos();if(bad)fail($('nerr'),'Nie udało się otworzyć zdjęcia. Spróbuj z plikiem JPG lub PNG albo ze zrzutem ekranu.')};
$('nph').onclick=e=>{const v=e.target.closest('[data-p]')?.dataset.p,r=e.target.dataset.rm;
  if(r!=null){const[p]=N.ph.splice(+r,1);if(p.old)N.gone.push(p.id);else{if(p.id)blobs?.delete(p.id).catch(()=>{});URL.revokeObjectURL(p.src)}photos()}
  else if(v!=null){$('pimg').src=N.ph[+v].src;$('pimg').className='';$('pd').showModal()}};
$('nph').addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.alt='Nie udało się wczytać'},true);
$('pimg').onclick=()=>$('pimg').classList.toggle('big1');$('pclose').onclick=()=>$('pd').close();

$('acat').innerHTML=[['Aktywa',1],['Zobowiązania',-1]].map(([t,s])=>`<optgroup label="${t}">${Object.entries(CAT).filter(c=>c[1][1]===s).map(([k,c])=>`<option value="${k}">${c[0]}</option>`).join('')}</optgroup>`).join('');
$('add').onclick=()=>acc.length?openSnap():openAcc();$('addacc').onclick=()=>openAcc();
$('what').onclick=e=>{const k=e.target.dataset.k;if(k){what=k;render()}};$('range').onclick=e=>{const k=e.target.dataset.k;if(k){range=+k;render()}};
const route=()=>{const t=location.hash.slice(1);const n=TABS[t]?t:'pulpit';if(n!==tab)scrollTo(0,0);tab=n;render()};addEventListener('hashchange',route);
for(const a of document.querySelectorAll('nav a'))a.addEventListener('click',e=>{e.preventDefault();if(location.hash!==a.hash)location.hash=a.hash;else scrollTo(0,0)});
$('smode').onclick=e=>{if(e.target.dataset.m)mode(e.target.dataset.m)};
$('sf').onsubmit=saveSnap;$('sf').oninput=total;$('sdel').onclick=delSnap;$('af').onsubmit=saveAcc;
$('srows').addEventListener('focusin',e=>e.target.select?.());
$('gear').addEventListener('click',e=>{e.preventDefault();location.hash='#ustawienia'});
$('ahide').onclick=async()=>{const a=acc.find(x=>x.id===A.id);try{await db.doc('accounts/'+a.id).update({hidden:!a.hidden});$('ad').close()}catch(e){fail($('aerr'),why(e))}};
$('accs').onclick=e=>{const i=e.target.closest('[data-acc]')?.dataset.acc;if(i)view(i)};$('hist').onclick=e=>{const i=e.target.dataset.snap;if(i)openSnap(i)};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
// odwrotna kolejność dat zamienia się miejscami
const span=(a,b)=>{if(a>b)[a,b]=[b,a];if(a===b)b<snaps.length-1?b++:a--;cmpId=snaps[a].id;cmpTo=b===snaps.length-1?null:snaps[b].id;compare()},at=i=>snaps.findIndex(s=>s.id===$(i).value);
$('styr').onclick=e=>{const k=e.target.dataset.k;if(k){stYr=k;stOn=null;steps()}};
$('steps').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k){stOn=k;steps();$('steps').querySelector(`[data-k="${k}"]`)?.focus({preventScroll:true})}};
$('cmp').onchange=$('cmpto').onchange=()=>span(at('cmp'),at('cmpto'));$('cmpq').onclick=e=>{const k=e.target.dataset.k;if(k){cmpId=k;cmpTo=null;compare()}};
$('apick').onclick=()=>$('afile').click();$('aclr').onclick=()=>{A.logo='';showLogo()};$('ainst').oninput=$('aname').oninput=showLogo;$('asame').onchange=e=>e.target.dataset.set=1;
$('afile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('aerr').hidden=true;try{A.logo=await shrink(f);showLogo()}catch{fail($('aerr'),'Nie udało się otworzyć tego obrazka. Spróbuj z plikiem PNG lub JPG albo ze zrzutem ekranu.')}};
// wpłaty i wypłaty przy inwestycji
let fk='in',fUndo=null;
function flowBox(a){
  const E=states(),r=INV.includes(a.cat)&&E.length?chg(E,a):null;$('vf').hidden=!r;if(!r)return;
  const l=flowsOf(a).map((x,i)=>({...x,i})).sort((p,q)=>p.d<q.d?1:-1),to=lastD(E.at(-1),a.id),e=r.e;
  $('vfs').hidden=!e.ok;$('vfs').innerHTML=e.ok?three(e.dep,e.g,e.base):'';
  $('vft').textContent=e.ok?`Od ${day(r.since)} do ${day(to)}.`:!l.length?'Wpisz wpłaty, a zobaczysz, ile ta inwestycja naprawdę zarobiła.':r.gone?'To konto jest zamknięte, więc nie liczę zysku.':'Zysk pojawi się po dodaniu kolejnego stanu tego konta.';
  $('vfa').hidden=!$('vfw').hidden;$('vfx').hidden=!l.length;$('vfc').textContent=`Wpisane wpłaty i wypłaty (${l.length})`;
  $('vfl').innerHTML=l.map(x=>`<li><span class="n">${day(x.d)}<small>${[x.v<0?'wypłata':'',x.d<=r.since?'nie później niż pierwszy stan, więc już w nim jest':x.d>to?'czeka na nowy stan konta':''].filter(Boolean).join(', ')}</small></span><span class="v">${zl(x.v)} <button type="button" class="txt" data-i="${x.i}" aria-label="Usuń wpłatę z ${day(x.d)}">Usuń</button></span></li>`).join('');
}
// kolejne miesiące tego samego dnia, najdalej do dziś
const monthly=(d,to)=>{const[y,m,n]=d.split('-').map(Number),o=[];for(let i=0;i<600;i++){const x=iso(new Date(y,m-1+i,Math.min(n,new Date(y,m+i,0).getDate())));if(x>to)break;o.push(x)}return o};
function flowForm(){press('vfk',[['in','Wpłata'],['out','Wypłata']],fk);const d=$('vfd').value,n=/^\d{4}-\d\d-\d\d$/.test(d)?monthly(d,iso(new Date())).length:0;$('vfrw').hidden=n<2;if(n<2)$('vfr').checked=false;$('vfrt').textContent=`Powtórz co miesiąc aż do dziś (${n} ${plural(n,'wpis','wpisy','wpisów')})`}
async function putFlows(id,list,msg){const was=plain(flows[id]?.list||[]);await db.doc('flows/'+id).set({list});fUndo={id,was};$('vfm').firstElementChild.textContent=msg;$('vfm').hidden=false}
$('vfa').onclick=()=>{const l=flowsOf(acc.find(a=>a.id===V)),z=[...l].sort((a,b)=>a.d<b.d?-1:1).at(-1);fk='in';$('vfv').value=z&&z.v>0?n2.format(z.v):'';$('vfd').value=$('vfd').max=iso(new Date());$('vfr').checked=false;$('vfe').hidden=$('vfm').hidden=true;$('vfw').hidden=false;$('vfa').hidden=true;flowForm();$('vfv').focus();$('vfv').select()};
const shutFlow=()=>{$('vfw').hidden=true;$('vfa').hidden=false};$('vfn').onclick=shutFlow;
$('vfk').onclick=e=>{const k=e.target.dataset.k;if(k){fk=k;flowForm()}};$('vfd').onchange=flowForm;
$('vfs1').onclick=async()=>{const id=V,v=num($('vfv').value),d=$('vfd').value,now=iso(new Date());$('vfe').hidden=true;
  if(!(v>0))return fail($('vfe'),'Wpisz kwotę większą od zera, np. 500,00.',$('vfv'));if(!/^\d{4}-\d\d-\d\d$/.test(d)||d>now||d<'1990')return fail($('vfe'),'Podaj datę, nie późniejszą niż dziś.',$('vfd'));
  const old=flows[id]?.list||[],x=fk==='out'?-v:v,ds=$('vfr').checked?monthly(d,now).filter(t=>!old.some(o=>o.d===t&&o.v===x)):[d];if(!ds.length)return fail($('vfe'),'Te wpłaty są już wpisane.');
  $('vfs1').disabled=true;try{await putFlows(id,[...plain(old),...ds.map(t=>({d:t,v:x}))],ds.length>1?`Dodano wpisy: ${ds.length}.`:fk==='out'?'Dodano wypłatę.':'Dodano wpłatę.');shutFlow()}catch(e){fail($('vfe'),why(e))}finally{$('vfs1').disabled=false}};
$('vfl').onclick=async e=>{const i=e.target.dataset.i;if(i==null)return;try{await putFlows(V,plain(flows[V].list).filter((_,k)=>k!==+i),'Usunięto wpis.')}catch(x){toast(why(x))}};
$('vfu').onclick=async()=>{const u=fUndo;fUndo=null;$('vfm').hidden=true;if(u)try{await(u.was.length?db.doc('flows/'+u.id).set({list:u.was}):db.doc('flows/'+u.id).delete())}catch(x){toast(why(x))}};
// aktualizacja jednego konta
$('vset').onclick=()=>{if(!snaps.at(-1)?.values){$('vd').close();return openSnap()}const v=serie(V).at(-1)?.v;$('vset').hidden=true;$('vup').hidden=false;$('verr').hidden=true;$('vnew').value=v==null?'':n2.format(v);$('vnew').focus();$('vnew').select()};
$('vno').onclick=()=>{$('vup').hidden=true;$('vset').hidden=false};
$('vsave').onclick=async()=>{const id=V,v=num($('vnew').value),was=live[id]&&{...live[id]};if(isNaN(v))return fail($('verr'),'Wpisz kwotę cyframi, np. 12 500,00.',$('vnew'));$('vsave').disabled=true;
  try{await db.doc('live/'+id).set({v,d:iso(new Date())});$('vd').close();toast('Zapisano: '+acc.find(a=>a.id===id).name,()=>was?db.doc('live/'+id).set(was):db.doc('live/'+id).delete())}catch(e){fail($('verr'),why(e))}finally{$('vsave').disabled=false}};
$('vd').querySelector('form').onsubmit=e=>e.preventDefault();for(const[i,b]of[['vnew','vsave'],['vfv','vfs1']])$(i).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!$(b).disabled)$(b).onclick()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()}); // po północy data „dziś” ma się zmienić
$('vedit').onclick=()=>{$('vd').close();openAcc(V)};
for(const b of[$('plot'),$('vplot'),$('qplot'),$('yplot')]){b.addEventListener('pointermove',hover);b.addEventListener('pointerdown',hover);b.addEventListener('pointerleave',leave)}
$('copy').onclick=async()=>{const f=v=>v==null?'':String(v).replace('.',','),q=s=>'"'+s.replace(/"/g,'""')+'"';
  const csv=[['Data','Wartość netto','Zobowiązania razem',...acc.map(a=>a.name)].map(q).join(';'),...snaps.map(s=>[s.date,f(net(s).toFixed(2)),f(s.values&&debt(s).toFixed(2)),...acc.map(a=>f(s.values?.[a.id]))].join(';'))].join('\n');
  try{await navigator.clipboard.writeText(csv);toast('Skopiowano. Wklej do Excela lub Arkuszy.')}catch{toast('Przeglądarka nie pozwoliła skopiować')}};
const ro=new ResizeObserver(draw);ro.observe($('plot'));addEventListener('resize',()=>{if(tab==='statystyki'||tab==='rok')render()});

/* ustawienia: wygląd */
const SKIN={zolty:['Żółty','#ffe600'],blekit:['Błękit','#9ccaff'],turkus:['Turkus','#6fe5dc'],lawenda:['Lawenda','#c8b6ff'],roz:['Róż','#ffb3d0']},MODE={auto:'Jak w telefonie',light:'Jasny',dark:'Ciemny'},WAIT={0:'Od razu',1:'Po minucie',5:'Po 5 minutach'};
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch{}},kept=k=>{try{return localStorage.getItem(k)}catch{return null}};
const lookOf=v=>({skin:SKIN[v?.skin]?v.skin:'zolty',mode:MODE[v?.mode]?v.mode:'auto',wait:WAIT[v?.wait]?String(v.wait):'1',...(/^\d{4}-\d\d-\d\d$/.test(v?.backup)?{backup:v.backup}:{})});
function look(v){ui=lookOf(v);document.documentElement.dataset.skin=ui.skin;document.documentElement.style.colorScheme=ui.mode==='auto'?'':ui.mode;keep('mm-look',JSON.stringify(ui));$('tc').content=getComputedStyle(document.querySelector('.hero')).backgroundColor}
try{look(JSON.parse(kept('mm-look')||'{}'))}catch{look({})}
async function setLook(p){const old=ui;look({...ui,...p});render();try{await db.doc('settings/ui').set({...ui})}catch(e){look(old);render();toast(why(e))}}
function settings(){
  $('title').textContent='Ustawienia';press('modes',Object.entries(MODE),ui.mode);
  $('skins').innerHTML=Object.entries(SKIN).map(([k,[t,c]])=>`<button type="button" data-k="${k}" aria-pressed="${k===ui.skin}"><i style="--s:${c}"></i>${t}</button>`).join('');
  $('lockinfo').textContent=lock?'Blokada jest włączona.':'Blokada jest wyłączona.';$('lockset').textContent=lock?'Zmień PIN':'Ustaw PIN';$('lockoff').hidden=$('waitw').hidden=!lock;$('facew').hidden=!hasFace;$('faceset').hidden=!lock;$('faceset').textContent=lock?.face?'Wyłącz Face ID':'Włącz Face ID';$('faceinfo').textContent=!lock?'Najpierw ustaw PIN. Będzie zapasem, gdy telefon Cię nie rozpozna.':lock.face?'Aplikacja odblokowuje się Face ID.':'Odblokowuj aplikację twarzą zamiast PIN-em.';press('waits',Object.entries(WAIT),ui.wait);$('hushc').checked=hush;
}
function kopia(){$('bexp').hidden=!dl;
  $('blast').textContent=!dl?'':ui.backup?`Ostatnia kopia: ${day(ui.backup)}.`:'Nie masz jeszcze żadnej kopii.';
}
$('modes').onclick=e=>{const k=e.target.dataset.k;if(k)setLook({mode:k})};$('skins').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k)setLook({skin:k})};
$('waits').onclick=e=>{const k=e.target.dataset.k;if(k)setLook({wait:k})};
function eye(){$('eye').setAttribute('aria-label',hush?'Pokaż kwoty':'Ukryj kwoty');$('slash').style.display=hush?'':'none'}
const setHush=v=>{hush=v;keep('mm-hush',v?'1':'0');render()};$('eye').onclick=()=>setHush(!hush);$('hushc').onchange=e=>setHush(e.target.checked);

/* blokada PIN-em */
let pin='',K=null,busy=false,away=0,miss=+kept('mm-miss')||0,until=+kept('mm-until')||0,round=+kept('mm-round')||0;
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
async function hash(p,salt){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(p),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode(salt),iterations:200000},k,256))}
$('keys').innerHTML=[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-n="${n}">${n}</button>`).join('')+'<button type="button" class="bare" id="lcancel">Anuluj</button><button type="button" data-n="0">0</button><button type="button" class="bare" data-n="x">Usuń</button>';
const dots=()=>[...$('dots').children].forEach((d,i)=>d.classList.toggle('on',i<pin.length));
function pad(k,title,msg=''){K=k;pin='';dots();$('lh').textContent=title;$('lmsg').textContent=msg;$('lcancel').textContent=k.lock?'Face ID':'Anuluj';$('lcancel').style.visibility=k.lock&&!lock.face?'hidden':'';$('lhelp').style.display=k.lock||k.old?'':'none';if(!$('ld').open)$('ld').showModal()}
function lockNow(){if(!lock)return;locked=true;if($('ld').open)$('ld').close();pad({lock:1},'Podaj PIN');if(lock.face&&!document.hidden)face(true)}
function unlock(){locked=false;K=null;$('ld').close();ready()}
const check=async p=>await hash(p,lock.salt)===lock.hash;
// po każdych pięciu pomyłkach coraz dłuższa przerwa: 30 s, 2 min, 10 min, 30 min
const left=()=>{const s=Math.ceil((until-Date.now())/1000);return s>90?`${Math.ceil(s/60)} min`:`${s} s`};
function missed(){miss++;if(miss>=5){miss=0;until=Date.now()+[30,120,600,1800][Math.min(round,3)]*1000;keep('mm-round',++round)}keep('mm-miss',miss);keep('mm-until',until)}
async function entered(){
  const p=pin,k=K;busy=true;
  try{
    if(k.lock||k.old){
      if(Date.now()<until){pin='';dots();$('lmsg').textContent=`Za dużo prób. Poczekaj ${left()}.`;return}
      if(!await check(p)){missed();pin='';dots();$('lmsg').textContent=Date.now()<until?`Za dużo prób. Poczekaj ${left()}.`:'To nie ten PIN. Spróbuj ponownie.';return}
      miss=round=0;keep('mm-miss',0);keep('mm-round',0);
      if(k.lock)unlock();else if(k.old==='off'){await db.doc('settings/lock').delete();K=null;$('ld').close();toast('Blokada wyłączona')}else pad({set:1},'Nowy PIN')
    }else if(!k.first)pad({set:1,first:p},'Powtórz PIN');
    else if(k.first!==p)pad({set:1},'Ustaw PIN','PIN-y były różne. Zacznij od nowa.');
    else{const salt=b64(crypto.getRandomValues(new Uint8Array(16)));await db.doc('settings/lock').set({salt,hash:await hash(p,salt),...(lock?.face?{face:lock.face}:{})});K=null;$('ld').close();toast('Blokada włączona')}
  }catch(e){pin='';dots();$('lmsg').textContent=k.lock?'Nie udało się sprawdzić PIN-u. Otwórz stronę ponownie.':why(e)}finally{busy=false}}
function key(n){if(busy||!K)return;if(n==='x')pin=pin.slice(0,-1);else if(pin.length<4){if(!pin)$('lmsg').textContent='';pin+=n}dots();if(pin.length===4)entered()}
$('keys').onclick=e=>{const n=e.target.dataset.n;if(n!=null)key(n)};$('lcancel').onclick=()=>{if(locked)face();else if(!busy){K=null;$('ld').close()}};
$('ld').addEventListener('keydown',e=>{if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('x')});
$('ld').addEventListener('cancel',e=>{if(locked||busy)e.preventDefault()});$('ld').addEventListener('close',()=>{if(locked)$('ld').showModal()});
$('lockset').onclick=()=>{if(!globalThis.crypto?.subtle)return toast('Ta przeglądarka nie pozwala ustawić PIN-u');lock?pad({old:'new'},'Podaj obecny PIN'):pad({set:1},'Ustaw PIN')};$('lockoff').onclick=()=>pad({old:'off'},'Podaj obecny PIN');
document.addEventListener('visibilitychange',()=>{document.documentElement.classList.toggle('cover',document.hidden&&!!lock);if(document.hidden)away=Date.now();else if(away&&lock&&!locked&&Date.now()-away>=ui.wait*60000)lockNow()});

/* Face ID: klucz dostępu w telefonie, PIN zostaje jako zapas */
let hasFace=false,asking=false;const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
globalThis.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then(v=>{hasFace=v;render()}).catch(()=>{});
async function face(auto){if(asking||!locked||!lock?.face)return;asking=true;
  try{const c=await navigator.credentials.get({publicKey:{challenge:rnd(32),userVerification:'required',timeout:60000,allowCredentials:[{type:'public-key',id:unb64(lock.face),transports:['internal']}]}});
    const f=new Uint8Array(c.response.authenticatorData)[32];if(locked&&b64(c.rawId)===lock.face&&f&4)unlock()
  }catch{if(!auto&&locked)$('lmsg').textContent='Nie rozpoznano. Podaj PIN albo spróbuj jeszcze raz.'}finally{asking=false}}
$('faceset').onclick=async()=>{const b=$('faceset');b.disabled=true;
  try{if(lock.face)await db.doc('settings/lock').set({salt:lock.salt,hash:lock.hash});
    else{const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Mój majątek'},user:{id:rnd(16),name:'Mój majątek',displayName:'Mój majątek'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});
      await db.doc('settings/lock').set({salt:lock.salt,hash:lock.hash,face:b64(c.rawId)});toast('Face ID włączone')}
  }catch{toast('Nie udało się włączyć Face ID')}finally{b.disabled=false}};
// usuwanie wszystkiego, po dwóch dotknięciach
for(const i of['wipe','lwipe'])$(i).onclick=async()=>{const b=$(i),t=b.textContent;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Na pewno? Dotknij jeszcze raz';setTimeout(()=>{delete b.dataset.sure;b.textContent=t},5000);return}b.disabled=true;try{await sklad.wipe()}catch(e){b.disabled=false;toast('Nie udało się usunąć danych. Spróbuj ponownie.')}};
// przypomnienie o kopii i instalacja
function remind(){const n=ui.backup?days(ui.backup,iso(new Date())):null,on=snaps.length>1&&(n==null||n>35);$('remindw').hidden=!on;$('remindt').textContent=n==null?'Nie masz jeszcze kopii zapasowej. Dane są tylko w tym telefonie.':`Ostatnia kopia jest sprzed ${n} dni.`}
const ios=/iPhone|iPad/.test(navigator.userAgent),inApp=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
if(ios&&!inApp&&!kept('mm-web'))$('hd').showModal();$('hno').onclick=()=>{keep('mm-web','1');$('hd').close()};

/* kopia zapasowa */
const COL=['accounts','snapshots','live','flows','txs','spend','notes'],plain=v=>JSON.parse(JSON.stringify(v));
async function readAll(){const o={};for(const c of COL){const q=await db.collection(c).get();if(q.metadata?.fromCache)throw Error('brak połączenia z bazą');o[c]=Object.fromEntries(q.docs.map(d=>[d.id,plain(d.data())]))}return o}
const say=(t,err)=>{$('bmsg').textContent=t;$('bmsg').hidden=!t;$('bmsg').className=err?'err':''};
const dataUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
// AES-GCM, klucz z hasła przez PBKDF2
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),ITER=600000;
async function aes(pw,salt,iter){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(text,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(pw,salt,ITER),new TextEncoder().encode(text));
  return JSON.stringify({app:'moj-majatek',format:2,iter:ITER,salt:b64(salt),iv:b64(iv),box:(await dataUrl(new Blob([c]))).split(',')[1]})}
async function open2(j,pw){const it=+j.iter;if(!(it>=1e5&&it<=5e6))throw Error('format');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(j.iv)},await aes(pw,unb64(j.salt),it),unb64(j.box)))}
let W=null;
function askPw(j){W={j};$('wh').textContent=j?'Podaj hasło do kopii':'Hasło do kopii';$('wtxt').textContent=j?'Ten plik jest zaszyfrowany. Wpisz hasło ustawione przy eksporcie.':'Co najmniej 8 znaków. Zapisz je w bezpiecznym miejscu, np. w aplikacji Hasła. Bez niego nikt nie odzyska danych z pliku.';
  $('wp1').value=$('wp2').value='';$('wshow').checked=false;$('wp1').type=$('wp2').type='password';$('wp2w').hidden=$('wplain').hidden=!!j;$('wgo').textContent=j?'Otwórz kopię':'Eksportuj z hasłem';$('werr').hidden=true;$('wd').showModal()}
const shutPw=()=>{W=null;$('wp1').value=$('wp2').value='';$('wd').close()};
$('wshow').onchange=e=>{$('wp1').type=$('wp2').type=e.target.checked?'text':'password'};$('wno').onclick=shutPw;$('wplain').onclick=()=>{shutPw();backup('')};$('wd').addEventListener('cancel',e=>{e.preventDefault();if(!$('wgo').disabled)shutPw()});
$('wf').onsubmit=async e=>{e.preventDefault();const p=$('wp1').value,j=W.j;$('werr').hidden=true;
  if(!j){if(p.length<8)return fail($('werr'),'Hasło musi mieć co najmniej 8 znaków.',$('wp1'));if(p!==$('wp2').value)return fail($('werr'),'Hasła są różne.',$('wp2'));shutPw();return backup(p)}
  $('wgo').disabled=true;try{const t=await open2(j,p);shutPw();try{offer(JSON.parse(t))}catch(x){say(x.message,true)}}catch{fail($('werr'),'Hasło się nie zgadza albo plik jest uszkodzony.',$('wp1'))}finally{$('wgo').disabled=false}};
$('bexp').onclick=()=>globalThis.crypto?.subtle?askPw():backup('');
async function backup(pw){const b=$('bexp');b.disabled=true;say('Przygotowuję kopię…');
  try{const data=await readAll(),photos={},ids=Object.values(data.notes).flatMap(photosOf);let lost=0;
    for(const i of ids){try{const r=await fetch(sklad.url(i));if(!r.ok)throw 0;const f=await r.blob();if(!/^image\/(jpeg|png|webp|gif)$/.test(f.type))throw 0;photos[i]=await dataUrl(f)}catch{lost++}}
    const d=iso(new Date());const raw=JSON.stringify({app:'moj-majatek',format:1,created:d,look:{skin:ui.skin,mode:ui.mode},data,photos});await dl.save({filename:`moj-majatek-kopia-${d}.json`,data:new Blob([pw?await seal(raw,pw):raw],{type:'application/json'})});
    say(lost?`Kopia zapisana, ale bez ${lost} ${plural(lost,'zdjęcia','zdjęć','zdjęć')}, których nie udało się pobrać. Spróbuj ponownie.`:pw?'Kopia z hasłem gotowa.':'Kopia gotowa. Nie ma hasła, więc nie wysyłaj jej nikomu.',lost);if(!lost)setLook({backup:d})
  }catch(e){const c=e?.code;say(c==='declined'?'Nie zapisano kopii.':c==='rate_limited'?'Poczekaj chwilę i spróbuj ponownie.':c==='host_unavailable'||c==='unavailable'?'Nie udało się otworzyć okna zapisu. Spróbuj ponownie.':'Nie udało się przygotować kopii. Sprawdź połączenie i spróbuj ponownie.',c!=='declined')}finally{b.disabled=false}}
// z pliku bierzemy tylko znane pola we właściwej postaci
let B=null;
function parseBackup(j){
  if(j?.app!=='moj-majatek'||!j.data)throw Error('To nie jest kopia zapasowa z tej aplikacji.');if(j.format!==1)throw Error('Ta kopia pochodzi z nowszej wersji aplikacji.');
  const o=Object.fromEntries(COL.map(c=>[c,{}])),ent=c=>Object.entries(j.data[c]||{}).filter(([k,v])=>/^[\w-]{1,120}$/.test(k)&&k!=='__proto__'&&v&&typeof v==='object'),str=(v,n)=>String(v??'').slice(0,n),fin=v=>typeof v==='number'&&isFinite(v),dt=s=>/^\d{4}-\d\d-\d\d$/.test(s),nums=v=>Object.fromEntries(Object.entries(v||{}).filter(([k,x])=>/^[\w-]{1,120}$/.test(k)&&fin(x)));
  let bad=0;
  for(const[k,v]of ent('accounts')){if(!v.name||!CAT[v.cat]){bad++;continue}o.accounts[k]={name:str(v.name,200),inst:str(v.inst,200),cat:v.cat,...(fin(v.order)?{order:v.order}:{}),...(v.hidden!=null?{hidden:!!v.hidden}:{}),...(/^data:image\/(png|jpeg|webp|gif);base64,[\w+/=]+$/.test(v.logo)?{logo:v.logo}:{})}}
  for(const[k,v]of ent('snapshots')){if(!dt(k)||!(v.values||fin(v.net))){bad++;continue}o.snapshots[k]={date:k,...(v.values?{values:nums(v.values)}:{net:v.net}),...(fin(v.debt)?{debt:v.debt}:{})}}
  for(const[k,v]of ent('live'))if(fin(v.v)&&dt(v.d))o.live[k]={v:v.v,d:v.d};else bad++;
  for(const[k,v]of ent('flows')){const l=(Array.isArray(v.list)?v.list:[]).filter(x=>dt(x?.d)&&fin(x.v)&&x.v).map(x=>({d:x.d,v:x.v}));if(l.length)o.flows[k]={list:l}}
  for(const[k,v]of ent('txs')){const tx=(Array.isArray(v.tx)?v.tx:[]).filter(x=>dt(x?.d)&&fin(x.a)).map(x=>({d:x.d,a:x.a,t:str(x.t,300),n:fin(x.n)?x.n:1,...(x.k?{k:str(x.k,80)}:{}),...(SC[x.c]?{c:x.c}:{})}));if(!tx.length){bad++;continue}o.txs[k]={month:str(v.month,7),acct:str(v.acct,120),name:str(v.name,200),tx}}
  const r=Object.entries(j.data.spend?.rules?.map||{}).filter(([,c])=>SC[c]);if(r.length)o.spend.rules={map:Object.fromEntries(r)};
  for(const[k,v]of ent('notes'))o.notes[k]={text:str(v.text,8000),photos:photosOf(v),updated:dt(v.updated)?v.updated:iso(new Date())};
  if(!Object.keys(o.accounts).length&&!Object.keys(o.snapshots).length&&!Object.keys(o.txs).length)throw Error('W tej kopii nie ma żadnych danych.');
  return{o,bad,photos:j.photos||{},look:j.look,created:dt(j.created)?j.created:null}}
$('bimp').onclick=()=>$('bfile').click();
$('bfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say('');
  try{let j;try{j=JSON.parse(await f.text())}catch{throw Error('Nie mogę odczytać tego pliku. Wybierz plik „moj-majatek-kopia” z końcówką .json.')}
    if(j?.app==='moj-majatek'&&j.format===2&&j.box){if(!globalThis.crypto?.subtle)throw Error('Ta przeglądarka nie otworzy zaszyfrowanej kopii.');return askPw(j)}
    offer(j,f.name)}catch(x){say(x.message,true)}};
function offer(j,name=''){B=parseBackup(j);
  const n=c=>Object.keys(B.o[c]).length,tx=o=>Object.values(o).reduce((t,p)=>t+(p.tx?.length||0),0),ph=Object.values(B.o.notes).flatMap(photosOf).length;
  $('bfrom').textContent=B.created?`Kopia z ${day(B.created)}`:name;
  $('bsum').innerHTML=[['Konta',n('accounts'),acc.length],['Stany kont',n('snapshots'),snaps.length],['Transakcje',tx(B.o.txs),tx(packs||[])],['Warunki promocji',n('notes'),Object.keys(notes||{}).length]].map(([t,a,b])=>`<li style="grid-template-columns:minmax(0,1fr) auto"><span class="n">${t}<small>teraz w aplikacji: ${b}</small></span><span class="v">${a}</span></li>`).join('');
  $('bwarn').textContent=(acc.length||snaps.length?'Dane z kopii zastąpią wszystko, co jest teraz w aplikacji. Nie da się tego cofnąć, więc jeśli masz wątpliwości, najpierw wyeksportuj obecne dane.':'Aplikacja jest pusta, więc nic nie stracisz.')+(B.bad?` Pomijam uszkodzone wpisy: ${B.bad}.`:'')+(ph&&!blobs?' Zdjęć nie da się tu przywrócić.':'');
  $('berr').hidden=true;$('bd').showModal()}
const tries=async f=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>3||!/rate|unavailable/.test(e?.code||''))throw e;await new Promise(r=>setTimeout(r,1500*i))}};
$('bf').onsubmit=async ev=>{ev.preventDefault();const b=$('bgo');b.disabled=$('bno').disabled=true;$('berr').hidden=true;b.textContent='Przywracam…';
  try{const now=await readAll(),o=plain(B.o),have=new Set(Object.values(now.notes).flatMap(photosOf)),used=new Set();let lost=0;
    for(const n of Object.values(o.notes)){const l=[];for(const i of n.photos){
      if(have.has(i)){l.push(i);continue}if(B.done?.[i]){l.push(B.done[i]);continue}
      const m=/^data:(image\/(?:jpeg|png|webp|gif));base64,([\w+/=]+)$/.exec(B.photos[i]||'');if(!m||!blobs){lost++;continue}
      const r=await tries(()=>blobs.upload(new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:m[1]})));(B.done??={})[i]=r.id;l.push(r.id)}
      n.photos=l;l.forEach(i=>used.add(i))}
    const W=COL.flatMap(c=>Object.entries(o[c]).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(now[c][k])).map(([k,v])=>[c+'/'+k,v]));let i=0;
    for(const[p,v]of W){b.textContent=`Przywracam ${++i} z ${W.length}…`;await tries(()=>db.doc(p).set(v))}
    for(const c of COL)for(const k of Object.keys(now[c]))if(!o[c][k])await tries(()=>db.doc(c+'/'+k).delete()); // usuwanie na końcu: przerwany import niczego nie gubi
    for(const x of have)if(!used.has(x))blobs?.delete(x).catch(()=>{});
    if(B.look)await setLook({skin:B.look.skin,mode:B.look.mode});
    B=null;$('bd').close();say(lost?`Dane przywrócone, ale bez zdjęć: ${lost}.`:'Dane przywrócone z kopii.',lost)
  }catch(e){fail($('berr'),'Import się nie dokończył. Sprawdź połączenie i kliknij „Zastąp dane” jeszcze raz.'+(e?.message?` (${e.message})`:''))}finally{b.disabled=$('bno').disabled=false;b.textContent='Zastąp dane'}};
$('bno').onclick=()=>{B=null;$('bd').close()};$('bd').addEventListener('cancel',e=>{if($('bgo').disabled)e.preventDefault()});

/* dane */
const bad=t=>{if(acc&&snaps&&lock!==undefined)return;$('waitbig').textContent='Nie mogę wczytać danych';$('waittxt').textContent=t};
let pend=null;route();
const ready=()=>{render();if(pend&&acc&&snaps&&lock!==undefined&&!locked){if(pend.k==='n'&&!notes)return;const p=pend;pend=null;if(p.k==='n'){view(p.id);openNote(p.id,p)}else if(p.k==='s')openSnap(p.id,p);else openAcc(p.id,p)}};
const hot=null;
hot?.snapshot(()=>$('nd').open&&N?{k:'n',id:N.id,text:$('ntext').value}:$('sd').open?{k:'s',id:S.id,mode:S.mode,date:$('sdate').value,net:$('snet').value,vals:Object.fromEntries([...$('srows').querySelectorAll('input')].map(i=>[i.dataset.v,i.value]))}:$('ad').open?{k:'a',id:A.id,name:$('aname').value,inst:$('ainst').value,cat:$('acat').value,logo:A.logo}:{});
const start=d=>{if(d?.k){pend=d;if(acc&&snaps)ready()}};hot?.ready?hot.ready(start):start(hot?.data);
(async()=>{
  const slow=setTimeout(()=>bad('To trwa dłużej niż zwykle. Zamknij aplikację i otwórz ją ponownie.'),10000);
  db=await window.sklad?.use('db').catch(()=>null)||null;
  if(!db){clearTimeout(slow);return bad('Przeglądarka nie pozwala zapisywać danych. Wyłącz tryb prywatny i otwórz stronę ponownie.')}
  const err=()=>{clearTimeout(slow);bad('Nie udało się odczytać danych z telefonu. Zamknij aplikację i otwórz ją ponownie.')};
  const docs=q=>q.docs.map(d=>({...d.data(),id:d.id}));
  db.collection('accounts').onSnapshot(q=>{acc=docs(q).sort((a,b)=>(a.order??99)-(b.order??99));if(snaps&&lock!==undefined)clearTimeout(slow);ready()},err);
  db.collection('live').onSnapshot(q=>{live=Object.fromEntries(docs(q).map(({id,...x})=>[id,x]));ready()},err);
  db.collection('flows').onSnapshot(q=>{flows=Object.fromEntries(docs(q).map(x=>[x.id,{list:Array.isArray(x.list)?x.list:[]}]));ready()},err);
  db.collection('snapshots').onSnapshot(q=>{snaps=docs(q).filter(s=>/^\d{4}-\d\d-\d\d$/.test(s.date)).sort((a,b)=>a.date<b.date?-1:1);if(acc&&lock!==undefined)clearTimeout(slow);ready()},err);
  db.doc('settings/lock').onSnapshot(s=>{if(!s.exists&&s.metadata?.fromCache)return;const first=lock===undefined,d=s.exists?s.data():null;lock=d?.hash&&d?.salt?{hash:d.hash,salt:d.salt,...(d.face?{face:d.face}:{})}:null;if(acc&&snaps)clearTimeout(slow);if(first&&lock)lockNow();if(!lock&&locked)unlock();else ready()},err);
  db.doc('settings/ui').onSnapshot(s=>{if(s.exists){look(s.data());render()}},()=>{});
  sklad.use('downloads').then(d=>{dl=d;render()}).catch(()=>{});
  const serr=()=>{if(!packs){$('spwait').textContent='Nie udało się wczytać wydatków. Otwórz stronę ponownie.'}};
  db.doc('spend/rules').onSnapshot(s=>{rules=s.exists?{...s.data().map}:{};if(packs){derive();render()}},()=>{});
  db.collection('notes').onSnapshot(q=>{if(!q.docs.length&&q.metadata?.fromCache)return;notes=Object.fromEntries(docs(q).map(n=>[n.id,n]));ready()},()=>{});
  sklad.use('assets').then(a=>{blobs=a;if(N)$('naddw').hidden=!a}).catch(()=>{});
  db.collection('txs').onSnapshot(q=>{if(!q.docs.length&&q.metadata?.fromCache)return;packs=docs(q);derive();render()},serr);
})();
}
