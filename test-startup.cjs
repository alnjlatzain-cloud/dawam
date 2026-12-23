const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mount(type,options={}){
 const source=fs.readFileSync('pro-'+type+'/index.html','utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1];
 const elmap=new Map(),events={},saved=new Map(options.saved?[['pro-rid',JSON.stringify('rest')]]:[]);
 const el=id=>{if(!elmap.has(id))elmap.set(id,{innerHTML:'',textContent:'',style:{},value:'',classList:{add(){},remove(){},toggle(){},contains(){return false}},addEventListener(k,f){events[id+':'+k]=f},querySelector(){return null},querySelectorAll(){return[]},appendChild(){}});return elmap.get(id)};
 const user=options.user??null,role={enabled:true,role:'manager',section:'bar'};
 let anon=0,signout=0;const reads=[];
 const snap=(id,data)=>({id,exists:!!data,data:()=>data});
 const result=docs=>({docs,empty:!docs.length,docChanges:()=>[]});
 const ref=path=>({collection:p=>ref(path+'/'+p),doc:p=>ref(path+'/'+p),where:()=>ref(path),async get(){
   reads.push(path);if(options.slowDb&&((path==='restaurants')||path.includes('mesAccess')||path.includes('/members/')))return new Promise(()=>{});
   if(path==='dawam_access/'+user?.uid)return snap(user.uid,{staffId:'own'});
   if(path==='dawam_staff/own')return snap('own',{});
   if(path.includes('/members/'))return snap('legacy',options.member?{}:null);
   if(path==='restaurants'&&options.owner)return result([snap('rest',{})]);
   if(path.endsWith('/restaurants')&&options.assigned)return result([snap('rest',role)]);
   return result([]);
 },onSnapshot(fn){queueMicrotask(()=>fn(path==='restaurants/rest'?snap('rest',{name:'Resto Test',ownerUid:'owner'}):result([])));return()=>{} }});
 const db={collection:p=>ref(p),enablePersistence:async()=>{}};
 const auth={currentUser:user,onAuthStateChanged(f){if(!options.slowAuth)queueMicrotask(()=>f(user));return()=>{}},async signInAnonymously(){anon++;throw Error('unexpected anonymous login')},async signOut(){signout++}};
 const c={console,Date,Math,URL,URLSearchParams,JSON,Promise,queueMicrotask,setTimeout:(fn,ms)=>setTimeout(fn,Math.max(1,Math.min(ms,20))),clearTimeout,setInterval(){},navigator:{language:'en',languages:['en'],onLine:true},document:{getElementById:el,documentElement:{},body:{classList:{toggle(){}}},addEventListener(){}},location:{href:'https://example.test/pro-'+type+'/',origin:'https://example.test',search:'',reload(){}},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,String(v))},firebase:{initializeApp(){},auth:()=>auth,firestore:()=>db},FIREBASE_CONFIG:options.noConfig?null:{apiKey:'mock'},MES_PUSH_VAPID_KEY:'',window:null};
 c.window=c;c.addEventListener=()=>{};
 vm.createContext(c);vm.runInContext(source.replace(/\n}\s*$/, '\nwindow.__state=()=>({stage:st.stage,rid,role:st.role});\n}'),c);
 return {c,el,saved,reads,getCounts:()=>({anon,signout})};
}
(async()=>{
 let q=mount('staff');await sleep(50);assert.equal(q.c.__state().stage,'personal');assert.match(q.el('app').innerHTML,/personalEmail/);assert.deepEqual(q.getCounts(),{anon:0,signout:0});
 q=mount('staff',{saved:true,user:{uid:'legacy',isAnonymous:true},member:true});await sleep(50);assert.equal(q.c.__state().rid,'rest');assert.equal(q.c.__state().role,'staff');assert.deepEqual(q.getCounts(),{anon:0,signout:0});
 q=mount('staff',{saved:true,user:{uid:'legacy',isAnonymous:true},member:false});await sleep(50);assert.equal(q.c.__state().stage,'personal');assert.equal(q.saved.get('pro-rid'),JSON.stringify('rest'));assert.deepEqual(q.getCounts(),{anon:0,signout:0});
 q=mount('staff',{saved:true,user:{uid:'person',isAnonymous:false},assigned:true});await sleep(50);assert.equal(q.c.__state().role,'staff');assert.deepEqual(q.getCounts(),{anon:0,signout:0});
 for(const type of ['admin','staff'])for(const opt of [{slowAuth:true},{user:{uid:'person',isAnonymous:false},slowDb:true},{noConfig:true}]){
   q=mount(type,opt);await sleep(60);assert.equal(q.c.__state().stage,'retry');assert.match(q.el('app').innerHTML,/data-act="startupRetry"/);assert.deepEqual(q.getCounts(),{anon:0,signout:0});
 }
 q=mount('admin',{user:{uid:'person',isAnonymous:false},assigned:true});await sleep(50);assert.equal(q.c.__state().role,'admin');
 console.log('PASS fresh personal login, saved personal/legacy preservation, unauthorized legacy fallback, auth timeout, DB timeout, missing SDK and retry across stock apps');
 const att=fs.readFileSync('app.js','utf8');assert.match(att,/startupWithin\(ref\.get\(\{source:'server'\}\)\)/);assert.match(att,/id="startupRetry"/);
 for(const name of ['sw.js','pro-admin/sw.js','pro-staff/sw.js'])assert.match(fs.readFileSync(name,'utf8'),/controller\.abort\(\)/);
 for(const name of ['index.html','admin/index.html','pro-admin/index.html','pro-staff/index.html']){const html=fs.readFileSync(name,'utf8');assert(html.indexOf('startup-sdk-watchdog')<html.indexOf('firebase-app-compat.js'));}
 console.log('PASS attendance retry/server-check hooks and all service worker/pre-SDK watchdog guards');
})().catch(e=>{console.error(e);process.exit(1)});
