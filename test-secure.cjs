const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const script=fs.readFileSync('app.js','utf8');
const wait=()=>new Promise(r=>setImmediate(r));
function create(mode,role,locale='en',pref='en'){
 const elements=new Map(),queries=[],events={};
 const el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',style:{},value:'',classList:{add(){},remove(){},contains(){return false}},addEventListener(k,f){events[id+':'+k]=f},querySelector(){return el('dummy')},querySelectorAll(){return[]},appendChild(){}});return elements.get(id)};
 let listener; const calls=[]; const user={uid:'test-user',email:'test@example.test',isAnonymous:false,async reauthenticateWithCredential(credential){calls.push(['reauth',credential]);if(credential.password!=='correct-test')throw Object.assign(Error('wrong'),{code:'auth/wrong-password'})},async updatePassword(p){calls.push(['update',p])}};
 const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(f){listener=f;f(user)},async signOut(){auth.currentUser=null;await listener(null)}};
 const authfn=()=>auth;authfn.Auth={Persistence:{LOCAL:'local'}};authfn.EmailAuthProvider={credential:(email,password)=>({email,password})};
 const own={name:'Employee Test',code:'1234',earlyCount:true,sched:{}},other={name:'Other Test'};
 const doc=(id,data)=>({id,exists:!!data,data:()=>data,metadata:{fromCache:false,hasPendingWrites:false}});
 const db={doc(path){const [c,id]=path.split('/');return db.collection(c).doc(id)},collection(path){let filter=null;return {
 where(k,op,v){queries.push([path,k,op,v]);filter=v;return this},
 doc(id){return {async get(){return doc(id,role)},onSnapshot(o,f){queries.push([path,'doc',id]);queueMicrotask(()=>f(doc(id,path==='dawam_staff'?own:{otMin:15})));return()=>{} }}},
 onSnapshot(o,f){queries.push([path,'list',filter]);queueMicrotask(()=>f({metadata:{fromCache:false,hasPendingWrites:false},docs:path==='dawam_staff'?[doc('own',own),doc('other',other)]:[doc('shift',{staffId:'own',in:Date.now()-13*3600000,out:null})]}));return()=>{}}
 }}};
 const c={console,Date,Math,URL,JSON,Promise,queueMicrotask,setTimeout:()=>0,clearTimeout(){},setInterval(){},navigator:{onLine:true,language:locale},document:{querySelector:el,getElementById:el,documentElement:{},createElement:()=>el('new'),addEventListener(){}},location:{href:'https://example.test/',protocol:'https:'},localStorage:{getItem(){return pref},removeItem(){},setItem(){}},MutationObserver:class{observe(){}},firebase:{initializeApp(){return this},auth:authfn,firestore:()=>db},window:null};
 c.window=c;c.APP_MODE=mode;c.FIREBASE_CONFIG={apiKey:'mock'};c.addEventListener=()=>{};
 vm.createContext(c);vm.runInContext(script.replace(/\n}\s*$/, '\nwindow.__test={changeOwnPassword, setView, getAuth:()=>auth};\n}'),c);return{el,queries,auth,events,c,calls}
}
(async()=>{
 for(const [mode,role] of [['staff',{role:'staff',staffId:'own'}],['admin',{role:'staff',staffId:'own'}],['admin',{role:'admin',staffId:'own'}],['staff',undefined]]){
 const q=create(mode,role);await wait();await wait();const out=q.el('#view').innerHTML;
 if(mode==='staff'&&role){assert(out.includes('Employee Test'));assert(out.includes('unusually long shift'));assert(out.includes('id="elapsed"'));assert(out.includes('id="punch"'));assert(out.includes('data-stab="history"'));assert(!out.includes('Other Test'));q.events['#view:click']({target:{closest:()=>({dataset:{stab:'history'}})}});assert(q.el('#view').innerHTML.includes('Current month history'));q.events['#view:click']({target:{closest:()=>({dataset:{stab:'account'}})}});assert(q.el('#view').innerHTML.includes('Sign out of account'));assert(q.queries.some(x=>x[0]==='dawam_shifts'&&x[3]==='own'));await q.auth.signOut();assert(q.el('#view').innerHTML.includes('loginForm'));assert(!q.el('#view').innerHTML.includes('Employee Test'))}
 else if(mode==='admin'&&role.role==='admin'){assert(out.includes('Other Test'));assert(out.includes('role="tab"'))}
 else{assert(out.includes('Account not assigned'));assert.equal(q.queries.length,0)}
 console.log('PASS',mode,role?.role||'unassigned');
 }
 const q=create('staff',{role:'staff',staffId:'own'},'fr-FR','auto');await wait();await wait();
 assert.equal(q.c.document.documentElement.lang,'fr');
 assert.equal(vm.runInContext('typeof __test.changeOwnPassword',q.c),'function');
 await assert.rejects(vm.runInContext('__test.changeOwnPassword(__test.getAuth().currentUser,"correct-test","new-test-password","wrong")',q.c),/password-mismatch/);
 await assert.rejects(vm.runInContext('__test.changeOwnPassword(__test.getAuth().currentUser,"incorrect","new-test-password","new-test-password")',q.c),/wrong/);
 assert.equal(q.calls.length,1);
 await vm.runInContext('__test.changeOwnPassword(__test.getAuth().currentUser,"correct-test","new-test-password","new-test-password")',q.c);
 assert.deepEqual(q.calls.at(-1),['update','new-test-password']);
 assert.equal(q.calls.at(-2)[0],'reauth');
 const adm=create('admin',{role:'admin',staffId:'own'},'ar','auto');await wait();await wait();
 assert.equal(adm.c.document.documentElement.lang,'ar');
 const settings=vm.runInContext('__test.setView()',adm.c);assert(!settings.includes('Firebase'));assert(settings.includes('bkDl'));
 console.log('PASS password mismatch, incorrect current, secure reauthentication, update, auto language and clean admin settings');
})().catch(e=>{console.error(e);process.exit(1)});
