const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const wait=()=>new Promise(r=>setImmediate(r));
function mount(type,uid,storage,configured,device='fr'){
 const source=fs.readFileSync('pro-'+type+'/index.html','utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1];
 const elmap=new Map(),events={};const el=id=>{if(!elmap.has(id))elmap.set(id,{innerHTML:'',textContent:'',style:{},value:'',classList:{add(){},remove(){},toggle(){},contains(){return false}},addEventListener(k,f){events[id+':'+k]=f},querySelector(){return null},querySelectorAll(){return[]},appendChild(){}});return elmap.get(id)};
 const user={uid,isAnonymous:false};const role={enabled:true,role:'manager',section:'bar'};
 const snap=(id,data)=>({id,exists:!!data,data:()=>data});
 const result=docs=>({docs,empty:!docs.length,docChanges:()=>[]});
 const ref=(path)=>({collection:p=>ref(path+'/'+p),doc:p=>ref(path+'/'+p),where:()=>ref(path),async get(){return path==='dawam_access/'+uid?snap(uid,{staffId:'own'}):path==='dawam_staff/own'?snap('own',configured?{preferredLanguage:'hi',welcomeGreeting:true}:{}):path.endsWith('/restaurants')?result([snap('rest',role)]):result([])},onSnapshot(fn,err){const isRest=path==='restaurants/rest';queueMicrotask(()=>fn(isRest?snap('rest',{name:'Resto Test',ownerUid:'owner'}):result(path.endsWith('/catalog')?[snap('tom',{name:'Tomates',names:{fr:'Tomates'},section:'bar',freq:'daily',unit:'kg',cat:'veg'})]:[])));return()=>{} }});
 const db={collection:p=>ref(p),enablePersistence:async()=>{}};
 const auth={currentUser:user,onAuthStateChanged(f){queueMicrotask(()=>f(user));return()=>{}}};
 const c={console,Date,Math,URL,URLSearchParams,JSON,Promise,queueMicrotask,setTimeout:()=>0,clearTimeout(){},setInterval(){},navigator:{language:device,languages:[device],onLine:true},document:{getElementById:el,documentElement:{},body:{classList:{toggle(){}}},addEventListener(){}},location:{href:'https://example.test/pro-'+type+'/',origin:'https://example.test',search:''},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},firebase:{initializeApp(){},auth:()=>auth,firestore:()=>db},FIREBASE_CONFIG:{apiKey:'mock'},MES_PUSH_VAPID_KEY:'',window:null};
 c.window=c;c.addEventListener=()=>{};
 vm.createContext(c);vm.runInContext(source.replace(/\n}\s*$/, '\nwindow.__test={T,TX,LANGS,UI_LANGS,nm,un,CATN,langSel,getLang:()=>lang,saveLanguageChoice,greetingHTML};\n}'),c);
 return {c,el,events};
}
(async()=>{
 for(const type of ['admin','staff']){
  const store=new Map([['inv-lang',JSON.stringify('ar')]]);
  let q=mount(type,'imad',store,true);await wait();await wait();assert.equal(q.c.document.documentElement.lang,'hi');
  assert(q.el('app').innerHTML.includes('नमस्ते! 😜'));assert(q.el('app').innerHTML.includes('हिन्दी'));assert(q.c.__test.langSel().includes('value="hi" selected'));
  assert.equal(q.c.__test.nm({name:'Tomates',names:{fr:'Tomates'}}),'Tomates');assert.equal(q.c.__test.un({unit:'kg'}),'किलो');assert.equal(q.c.__test.CATN('veg'),'फल और सब्ज़ियाँ');
  assert(Object.keys(q.c.__test.TX.en).every(k=>k in q.c.__test.TX.hi));
  await q.events['app:click']({target:{closest:()=>({id:'dismissHindiGreeting',dataset:{},hasAttribute:()=>false})}});assert(!q.el('app').innerHTML.includes('😜'));
  q.events['app:change']({target:{id:'langSel',value:'fr',dataset:{},hasAttribute:()=>false}});assert.equal(q.c.document.documentElement.lang,'fr');
  assert.equal(store.get('restaurant-ui-language:imad'),'fr');assert.equal(store.get('inv-lang'),JSON.stringify('ar'));
  q=mount(type,'other',store,false,'en');await wait();await wait();assert.equal(q.c.document.documentElement.lang,'ar');assert(!q.el('app').innerHTML.includes('😜'));
  q=mount(type,'imad',store,true,'en');await wait();await wait();assert.equal(q.c.document.documentElement.lang,'fr');assert(!q.el('app').innerHTML.includes('😜'));
  console.log('PASS '+type+': full entrypoint, assigned Hindi, greeting once, manual override, isolated UID, unchanged product name');
 }
})().catch(err=>{console.error(err);process.exit(1)});
