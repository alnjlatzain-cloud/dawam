const fs=require('node:fs'),assert=require('node:assert/strict');
// Use the existing tested Firebase/DOM fixture, altering only the startup behaviour.
let fixture=fs.readFileSync('test-secure.cjs','utf8').split('\n(async()=>{')[0]
 .replace("testUid='test-user'){","testUid='test-user',startup={}){")
 .replace('setPersistence:async()=>{}','setPersistence:async()=>{if(startup.slowPersistence)return new Promise(()=>{})}')
 .replace('listener=f;f(user)','listener=f;if(!startup.slowAuth)f(user)')
 .replace('async get(){return doc(id,role)}','async get(){if(startup.slowRole)return new Promise(()=>{});return doc(id,role)}')
 .replaceAll("queueMicrotask(()=>f(","if(!startup.slowSnapshots)queueMicrotask(()=>f(")
 .replace('setTimeout:()=>0,clearTimeout(){}','setTimeout:(fn,ms)=>setTimeout(fn,Math.max(1,Math.min(ms,20))),clearTimeout')
 .replace("c.FIREBASE_CONFIG={apiKey:'mock'}","c.FIREBASE_CONFIG=startup.noConfig?null:{apiKey:'mock'}");
const create=Function('require',fixture+'\nreturn create;')(require);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 for(const mode of ['admin','staff']){
  for(const startup of [{slowAuth:true},{slowRole:true},{slowSnapshots:true},{noConfig:true}]){
   const store=new Map([['dawam-lang','en'],['dawam-adm','untouched']]);
   const q=create(mode,{role:mode,staffId:'own'},'en','en',{},store,'person',startup);await sleep(70);
   const html=q.el('#view').innerHTML;
   assert(html.includes('startupRetry'),mode+JSON.stringify(startup));
   assert(html.includes('Connection unconfirmed')||html.includes('Connection'),html.slice(0,200));
   assert.equal(store.get('dawam-adm'),'untouched');
   if(!startup.noConfig)assert.equal(q.auth.currentUser.uid,'person');
   assert(!html.includes('Employee Test'),'No stale attendance display');
  }
  const q=create(mode,{role:mode,staffId:'own'},'en','en',{},new Map([['dawam-lang','en']]),'person',{slowPersistence:true});await sleep(70);
  assert(!q.el('#view').innerHTML.includes('startupRetry'),'Slow persistence must not block verified session');
 }
 console.log('PASS attendance admin/staff slow auth, permission lookup, snapshots, missing config, slow persistence, preserved auth and data');
})().catch(e=>{console.error(e);process.exit(1)});
