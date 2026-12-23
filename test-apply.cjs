const assert=require('node:assert/strict');require('./legacy-migration.js');const M=global.LegacyMigration;
global.firebase={auth:()=>({currentUser:{uid:M.OWNER}}),firestore:{FieldValue:{serverTimestamp:()=>777}}};
const root='restaurants/'+M.RID;
const cat=(name,unit='kg')=>({section:'kitchen',freq:'daily',name,unit});
const stock=(qty,at)=>({qty,status:'requested',by:'legacy',at});
const docs=new Map([[root,{name:'Cafe Racines',ownerUid:M.OWNER}],['catalog/a',cat('Cucumber')],['catalog/b',cat('Viande hachée')],['stock/a',stock(2,1)],['stock/b',stock(2,2)],[root+'/catalog/b',cat('Viande hachée')],[root+'/stock/b',stock(3.5,50)],[root+'/catalog/steak',cat('Steak de bœuf (pièces)','pc')],[root+'/stock/steak',stock(5,60)]]);
const initial=[...docs.entries()].filter(([k])=>!k.startsWith(root));
function ref(path,isCollection=false){return{path,collection(k){return ref(path+'/'+k,true)},doc(k){return ref(path+'/'+k)},async get(){if(isCollection){const ds=[...docs.entries()].filter(([k])=>k.startsWith(path+'/')&&k.split('/').length===path.split('/').length+1).map(([k,v])=>({id:k.split('/').pop(),data:()=>v}));return {docs:ds}}return{exists:docs.has(path),data:()=>docs.get(path)}}}}
const db={collection:k=>ref(k,true),async runTransaction(f){let writes=[];await f({get:r=>{assert.equal(writes.length,0);return r.get()},set:(r,v)=>writes.push([r.path,v]),update:(r,v)=>writes.push([r.path,{...docs.get(r.path),...v}])});for(const [k,v] of writes)docs.set(k,v)}};
const c={db,rid:M.RID,uid:M.OWNER,rest:{ownerUid:M.OWNER}};
(async()=>{let p=await M.scan(c);let o=await M.apply(c,p);assert.equal(docs.get(root+'/stock/a').qty,2);assert.equal(docs.get(root+'/stock/b').qty,3.5);assert.equal(docs.get(root+'/stock/steak').qty,5);assert.equal(o.conflicts,1);assert.deepEqual([...docs.entries()].filter(([k])=>!k.startsWith(root)),initial);
 docs.delete(root+'/stock/a');p=await M.scan(c);assert.equal(p.plan.rows.find(r=>r.kind==='stock'&&r.id==='a').action,'previously_imported');await M.apply(c,p);assert(!docs.has(root+'/stock/a'));p=await M.scan(c);docs.set('stock/b',stock(4,70));await assert.rejects(()=>M.apply(c,p),/STALE_PREVIEW/);console.log('PASS actual apply function: creates missing, preserves 3.5kg and 5pc, no source writes, no repeat import of fulfilled record, stale preview rejected')})().catch(e=>{console.error(e);process.exit(1)});
