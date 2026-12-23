const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const script=fs.readFileSync('app.js','utf8');
const wait=()=>new Promise(r=>setImmediate(r));
function create(mode,role,locale='en',pref='en',profile={},shared=new Map([['dawam-lang',pref]]),testUid='test-user'){
 const elements=new Map(),queries=[],events={};
 const el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',style:{},value:'',classList:{add(){},remove(){},contains(){return false}},addEventListener(k,f){events[id+':'+k]=f},querySelector(){return el('dummy')},querySelectorAll(){return[]},appendChild(){}});return elements.get(id)};
 let listener; const calls=[]; const user={uid:testUid,email:'test@example.test',isAnonymous:false,async reauthenticateWithCredential(credential){calls.push(['reauth',credential]);if(credential.password!=='correct-test')throw Object.assign(Error('wrong'),{code:'auth/wrong-password'})},async updatePassword(p){calls.push(['update',p])}};
 const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(f){listener=f;f(user)},async signOut(){auth.currentUser=null;await listener(null)}};
 const authfn=()=>auth;authfn.Auth={Persistence:{LOCAL:'local'}};authfn.EmailAuthProvider={credential:(email,password)=>({email,password})};
 const own={name:'Employee Test',code:'1234',earlyCount:true,sched:{},...profile},other={name:'Other Test'};
 const doc=(id,data)=>({id,exists:!!data,data:()=>data,metadata:{fromCache:false,hasPendingWrites:false}});
 const db={doc(path){const [c,id]=path.split('/');return db.collection(c).doc(id)},collection(path){let filter=null;return {
 where(k,op,v){queries.push([path,k,op,v]);filter=v;return this},
 doc(id){return {async get(){return doc(id,role)},onSnapshot(o,f){queries.push([path,'doc',id]);queueMicrotask(()=>f(doc(id,path==='dawam_staff'?own:{otMin:15})));return()=>{} }}},
 onSnapshot(o,f){queries.push([path,'list',filter]);queueMicrotask(()=>f({metadata:{fromCache:false,hasPendingWrites:false},docs:path==='dawam_staff'?[doc('own',own),doc('other',other)]:[doc('shift',{staffId:'own',in:Date.now()-13*3600000,out:null})]}));return()=>{}}
 }}};
 const c={console,Date,Math,URL,JSON,Promise,queueMicrotask,setTimeout:()=>0,clearTimeout(){},setInterval(){},navigator:{onLine:true,language:locale},document:{querySelector:el,getElementById:el,documentElement:{},createElement:()=>el('new'),addEventListener(){}},location:{href:'https://example.test/',protocol:'https:'},localStorage:{getItem(k){return shared.get(k)??null},removeItem(k){shared.delete(k)},setItem(k,v){shared.set(k,String(v))}},MutationObserver:class{observe(){}},firebase:{initializeApp(){return this},auth:authfn,firestore:()=>db},window:null};
 c.window=c;c.APP_MODE=mode;c.FIREBASE_CONFIG={apiKey:'mock'};c.addEventListener=()=>{};
 vm.createContext(c);vm.runInContext(script.replace(/\n}\s*$/, '\nwindow.__test={changeOwnPassword, setView, getAuth:()=>auth,plannedSlots,plannedDuration,staffMeta,scheduledOnly,weekNeed};\n}'),c);return{el,queries,auth,events,c,calls}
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
  const plan={name:'Mohammad',jobRole:'head_chef',section:'kitchen',attendanceMode:'scheduled',sched:{0:{s:'11:00',e:'17:30',section:'bar'},1:{s:'10:00',e:'14:00',s2:'14:00',e2:'17:30',section2:'bar'},2:{s:'11:00',e:'17:30',section:'bar'},3:{s:'10:00',e:'14:00',s2:'14:00',e2:'17:30',section2:'bar'},4:{s:'11:00',e:'17:30',section:'bar'},5:{s:'10:00',e:'14:00',s2:'14:00',e2:'17:30',section2:'bar'}}};
 const sch=create('staff',{role:'staff',staffId:'own'},'en','en',plan);await wait();await wait();
 const sv=sch.el('#view').innerHTML;assert(sv.includes('Your planned shift'));assert(!sv.includes('id="punch"'));assert(sv.includes('not proof of actual attendance'));
 assert.equal(sch.c.__test.weekNeed(plan)/3600000,42);
 const planned=create('admin',{role:'admin',staffId:'own'},'en','en',plan);await wait();await wait();
 assert(planned.el('#view').innerHTML.includes('Planned shifts'));assert(planned.el('#view').innerHTML.includes('Actual clocked hours'));
 console.log('PASS employee planned mode, 42 hours per week, no clock-in signature or fabricated attendance');
 const cache=new Map([['dawam-lang','ar']]);
 const hindi={name:'Imad Test',preferredLanguage:'hi',welcomeGreeting:true,attendanceMode:'scheduled',sched:{}};
 const h=create('staff',{role:'staff',staffId:'own'},'fr','ar',hindi,cache,'imad');await wait();await wait();
 assert.equal(h.c.document.documentElement.lang,'hi');assert(h.el('#view').innerHTML.includes('नमस्ते! 😜'));assert(h.el('#view').innerHTML.includes('Imad Test'));assert(h.el('#view').innerHTML.includes('निर्धारित शिफ़्ट'));
 h.events['#view:click']({target:{closest:()=>({id:'dismissHindiGreeting',dataset:{}})}});assert(!h.el('#view').innerHTML.includes('नमस्ते! 😜'));
 h.el('#lang').onchange({target:{value:'fr'}});assert.equal(h.c.document.documentElement.lang,'fr');
 assert.equal(cache.get('restaurant-ui-language:imad'),'fr');assert.equal(cache.get('dawam-lang'),'ar');
 await h.auth.signOut();
 const other=create('staff',{role:'staff',staffId:'own'},'en','ar',{},cache,'other');await wait();await wait();assert.equal(other.c.document.documentElement.lang,'ar');assert(!other.el('#view').innerHTML.includes('😜'));
 const h2=create('staff',{role:'staff',staffId:'own'},'en','ar',hindi,cache,'imad');await wait();await wait();assert.equal(h2.c.document.documentElement.lang,'fr');assert(!h2.el('#view').innerHTML.includes('😜'));
 const adhi=create('admin',{role:'admin',staffId:'own'},'en','auto',hindi,new Map(),'imad-admin');await wait();await wait();assert.equal(adhi.c.document.documentElement.lang,'hi');assert(adhi.el('#view').innerHTML.includes('अवलोकन'));
 console.log('PASS Hindi default, greeting once, manual override survives reload, unrelated user unchanged, Hindi admin screen');
 console.log('PASS password mismatch, incorrect current, secure reauthentication, update, auto language and clean admin settings');
})().catch(e=>{console.error(e);process.exit(1)});
