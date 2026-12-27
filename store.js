/* Magazyn danych w telefonie (IndexedDB). Nic nie wychodzi poza urządzenie. */
{
const open=new Promise((ok,no)=>{const r=indexedDB.open('moj-majatek',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('files')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('baza zajęta'))});
const run=async(store,mode,f)=>{const d=await open;return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=f(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||Error('zapis przerwany'))})};
const pairs=async s=>{const d=await open;return new Promise((ok,no)=>{const o=[],q=d.transaction(s).objectStore(s).openCursor();q.onsuccess=()=>{const c=q.result;if(c){o.push([c.key,c.value]);c.continue()}else ok(o)};q.onerror=()=>no(q.error)})};
const docs=new Map(),urls=new Map(),subs=new Set(),copy=v=>JSON.parse(JSON.stringify(v));
const loaded=(async()=>{for(const[k,v]of await pairs('docs'))docs.set(k,v);for(const[k,v]of await pairs('files'))urls.set(k,URL.createObjectURL(new Blob([v.data],{type:v.type})))})();
const snap=p=>({id:p.slice(p.indexOf('/')+1),exists:docs.has(p),data:()=>docs.has(p)?copy(docs.get(p)):undefined,metadata:{fromCache:false}});
const list=c=>({docs:[...docs.keys()].filter(k=>k.startsWith(c+'/')).sort().map(snap),metadata:{fromCache:false}});
const watch=(hit,read)=>(f,err)=>{const s={hit,go:()=>f(read())};loaded.then(()=>{subs.add(s);s.go()},e=>err?.(e));return()=>subs.delete(s)};
const tell=p=>{for(const s of[...subs])if(s.hit(p))s.go()};
const put=async(p,v)=>{await loaded;v=copy(v);await run('docs','readwrite',s=>s.put(v,p));docs.set(p,v);tell(p)};
const db={
  collection:c=>({get:async()=>{await loaded;return list(c)},onSnapshot:watch(p=>p.startsWith(c+'/'),()=>list(c))}),
  doc:p=>({get:async()=>{await loaded;return snap(p)},onSnapshot:watch(q=>q===p,()=>snap(p)),set:v=>put(p,v),update:async v=>{await loaded;return put(p,{...docs.get(p),...v})},
    delete:async()=>{await loaded;await run('docs','readwrite',s=>s.delete(p));docs.delete(p);tell(p)}})};
const assets={
  async upload(b){const id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join(''),data=await b.arrayBuffer();await run('files','readwrite',s=>s.put({data,type:b.type},id));urls.set(id,URL.createObjectURL(b));return{id}},
  async delete(id){await run('files','readwrite',s=>s.delete(id));if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id)}return{deleted:true}}};
// na iPhonie okno udostępniania musi się otworzyć od świeżego dotknięcia, stąd osobny przycisk
const downloads={save:({filename,data})=>new Promise((ok,no)=>{
  const f=new File([data],filename,{type:'application/json'}),d=document.getElementById('gd'),go=document.getElementById('ggo'),no2=document.getElementById('gno'),can=matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]});
  let done=false;const end=(g,v)=>{if(done)return;done=true;d.close();g(v)};
  go.onclick=async()=>{try{if(can)await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}end(ok,{status:'saved'})}catch(e){if(e?.name!=='AbortError')end(no,{code:'unavailable'})}};
  no2.onclick=()=>end(no,{code:'declined'});d.oncancel=e=>{e.preventDefault();end(no,{code:'declined'})};d.showModal()})};
window.sklad={use:async n=>{await open;return{db,assets,downloads}[n]||null},url:id=>urls.get(id)||'',
  wipe:async()=>{await run('docs','readwrite',s=>s.clear());await run('files','readwrite',s=>s.clear());for(const k of Object.keys(localStorage))if(k.startsWith('mm-'))localStorage.removeItem(k);location.replace(location.pathname)}};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
