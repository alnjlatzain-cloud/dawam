const assert=require('node:assert/strict');
global.firebase={firestore:{FieldValue:{serverTimestamp:()=>Symbol.for('server-time')}}};
require('./stock-events');
const E=global.StockEvents;let rec;const tx={set(ref,value){rec=value}};
let query=[];
const chain={doc(){return chain},collection(){return chain},where(...a){query.push(a);return chain},orderBy(){return chain},get(){return Promise.resolve({docs:[]})}};
const ctx={db:chain,rid:'restaurant',uid:'mohammed',members:{mohammed:{name:'محمد'}},rest:{ownerUid:'owner'}};
const it={id:'i',name:'خيار',section:'kitchen',unit:'kg'};
for(const action of ['requested','qty_changed','ordered','received','unavailable','prep_created','prep_completed','prep_cancelled','prep_reopened']){
 E.queue(tx,ctx,E.row(it,action,2,1));assert.equal(rec.actorName,'محمد');assert.equal(rec.actorUid,'mohammed');assert.equal(rec.occurredAt,Symbol.for('server-time'));assert.equal(rec.action,action);
}
assert.throws(()=>E.queue(tx,ctx,E.row(it,'fake',1)));
assert.throws(()=>E.queue(tx,ctx,E.row(it,'requested',-1)));
assert.equal(E.legacyRows([{eventLogged:true},{name:'old',at:10,qty:1,section:'bar'}]).length,1);
assert.equal(E.legacyRows([{name:'old',at:10,qty:1,section:'bar'}])[0].actorName,'—');
for(const lang of ['ar','fr','en','hi'])for(const action of E.actions)assert.notEqual(E.label(lang,action),action);
(async()=>{
 await E.load(chain,'r','2026-03','month');assert.equal(query[0][2].toISOString(),'2026-02-28T23:00:00.000Z');assert.equal(query[1][2].toISOString(),'2026-03-31T22:00:00.000Z');
 query=[];await E.load(chain,'r','2026-10-25','day');assert.equal(query[0][2].toISOString(),'2026-10-24T22:00:00.000Z');assert.equal(query[1][2].toISOString(),'2026-10-25T23:00:00.000Z');
 console.log('PASS: actor binding payload, server timestamp sentinel, 9 statuses, reject bad quantities, legacy actor unknown, four languages, DST Paris boundaries');
})().catch(e=>{console.error(e);process.exit(1)});
