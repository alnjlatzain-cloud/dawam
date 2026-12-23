/* One-time, owner-reviewed Cafe Racines import. No source mutation. */
(function(g){
const OWNER='xnl83YeP9HS5wmDvIJmbOfgjOr92',RID='Rx5XYBTcYcRVv6v5a1sE';
const cls=['catalog','stock','prep','history'],norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').replace(/ـ/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const names=x=>new Set([x.name,...Object.values(x.names||{})].map(norm).filter(Boolean));
const overlap=(a,b)=>[...names(a)].some(x=>names(b).has(x));
const stable=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const eq=(a,b)=>stable(a)===stable(b);
const index=rows=>Object.fromEntries(rows.map(x=>[x.id,x.data]));
const validId=s=>typeof s==='string'&&s.length>0&&s.length<=120&&!s.includes('/');
const sec=s=>['kitchen','bar'].includes(s);
const validCat=x=>x&&sec(x.section)&&['daily','monthly'].includes(x.freq)&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=80&&typeof x.unit==='string'&&x.unit.length<=20;
const validStock=x=>x&&typeof x.qty==='number'&&Number.isFinite(x.qty)&&x.qty>0&&x.qty<=100000&&['requested','ordered'].includes(x.status)&&typeof x.by==='string'&&typeof x.at==='number'&&Number.isFinite(x.at);
const stockBody=x=>({qty:x.qty,status:x.status,by:x.by,at:x.at});
const catBody=(x,supplier)=>{const a={section:x.section,freq:x.freq,name:x.name,unit:x.unit};if(typeof x.cat==='string')a.cat=x.cat;if(x.names&&typeof x.names==='object')a.names=x.names;if(typeof x.price==='number'&&x.price>=0&&x.price<=100000)a.price=x.price;if(supplier)a.supplier=supplier;return a};
const anahid=new Set(['طحينة','طحينه','دبس رمان','دبس الرمان','خبز تورتيلا','خبز سوري','عدس مجروش','رز محمود','مخلل لفت','كربونة','سماق'].map(norm));
function storeOf(x){if(['metro','anahid'].includes(x.store))return x.store;if(x.freq!=='monthly')return '';return anahid.has(norm(x.name))||anahid.has(norm(x.names?.ar))||(x.cat==='spices'&&norm(x.name)!==norm('ملح'))?'anahid':'metro'}
const sameCat=(a,b)=>overlap(a,b)&&norm(a.unit)===norm(b.unit)&&a.freq===b.freq&&a.section===b.section;
const receiptId=(kind,id)=>kind+'__'+id;
function plan(src,dst){
 const result=[],issues=[],maps={},supplierPlans={},suppliers={...index(dst.suppliers||[])},destCats={...index(dst.catalog)},catalogSource=index(src.catalog),stockSource=index(src.stock),destStock=index(dst.stock),receipts=index(dst.legacyImports||[]);
 const add=(kind,id,target,action,body,extra={})=>result.push({kind,id,target,action,body,...extra});
 function supplierFor(id,x){
  const legacy=storeOf(x);
  if(x.supplier&&suppliers[x.supplier])return x.supplier;
  const label=legacy==='metro'?'Metro':legacy==='anahid'?'Anahid':null;
  if(!label){if(x.supplier)issues.push({kind:'supplier',id,name:x.name,reason:'unknown supplier: '+x.supplier});return ''}
  const matches=Object.entries(suppliers).filter(([,v])=>[label,legacy,legacy==='anahid'?'أناهيد':'مترو'].map(norm).includes(norm(v.name)));
  if(matches.length>1){issues.push({kind:'supplier',id,name:x.name,reason:'multiple supplier matches'});return ''}
  if(matches.length)return matches[0][0];
  const target='legacy-'+legacy;if(suppliers[target]){issues.push({kind:'supplier',id,name:x.name,reason:'supplier ID conflict'});return ''}
  const body={name:label,phone:'',email:'',lang:'fr'};
  suppliers[target]=body;supplierPlans[target]={kind:'suppliers',id:target,target,action:'create',body,legacyStore:legacy,sourceCatalog:id,source:x};
  return target;
 }
 for(const [id,x] of Object.entries(catalogSource).sort(([a],[b])=>a.localeCompare(b))){
  if(!validId(id)||!validCat(x)){issues.push({kind:'catalog',id,name:x?.name||id,reason:'invalid source catalog'});continue}
  const exact=Object.entries(destCats).filter(([,v])=>sameCat(x,v));
  const rough=Object.entries(destCats).filter(([,v])=>overlap(x,v)&&!sameCat(x,v));
  // Existing ID different product is unsafe, and ambiguous exact matches are never guessed.
  if((destCats[id]&&!sameCat(x,destCats[id]))||exact.length>1){issues.push({kind:'catalog',id,name:x.name,reason:'ambiguous catalog match'});continue}
  if(exact.length===1){const [target,v]=exact[0];maps[id]=target;
   if(!v.supplier&&(x.supplier||storeOf(x))){const supplier=supplierFor(id,x);if(supplier&&!receipts[receiptId('catalog',id)]){add('catalog',id,target,'link',{supplier},{name:x.name,source:x,dest:v});destCats[target]={...v,supplier};continue}}
   add('catalog',id,target,'match',null,{name:x.name,source:x,dest:v});
   if(v.supplier&&(x.supplier||x.store)){const legacy=storeOf(x);const current=suppliers[v.supplier];if(legacy&&norm(current?.name)!==norm(legacy))issues.push({kind:'supplier',id,name:x.name,reason:'existing catalog supplier mapping left unchanged'});}
   continue}
  if(rough.length){issues.push({kind:'catalog',id,name:x.name,reason:'same name, differing unit/section/frequency'});continue}
  const supplier=supplierFor(id,x),body=catBody(x,supplier);
  destCats[id]=body;maps[id]=id;add('catalog',id,id,'create',body,{name:x.name,source:x});
 }
 const duplicateTargets={};for(const [id,x] of Object.entries(stockSource))if(x?.qty>0&&maps[id])duplicateTargets[maps[id]]=(duplicateTargets[maps[id]]||0)+1;
 for(const [id,x] of Object.entries(stockSource).sort(([a],[b])=>a.localeCompare(b))){
  if(!x||!(x.qty>0))continue;
  const target=maps[id],cat=catalogSource[id],name=cat?.name||id,receipt=receipts[receiptId('stock',id)];
  if(receipt){add('stock',id,receipt.target,'previously_imported',null,{name,source:x,dest:destStock[receipt.target]||null});if(!eq(receipt.source,x))issues.push({kind:'stock',id,name,reason:'source changed after previous migration; review manually'});continue}
  if(!validStock(x)||!target||duplicateTargets[target]>1){issues.push({kind:'stock',id,name,reason:'missing/ambiguous catalog or invalid/duplicate request'});continue}
  const old=destStock[target]||null;const action=old?(old.qty===x.qty&&old.status===x.status?'match':'conflict'):'create';
  add('stock',id,target,action,stockBody(x),{name,source:x,dest:old,sourceCatalog:cat,frequency:cat.freq,unit:cat.unit,section:cat.section});
 }
 for(const [id,x] of Object.entries(index(src.prep||[]))){
  if(!validId(id)||!x||typeof x.text!=='string'||!x.text.trim()||x.text.length>200||!sec(x.section)||typeof x.done!=='boolean'||typeof x.at!=='number'||typeof x.by!=='string'){issues.push({kind:'prep',id,name:x?.text||id,reason:'invalid source prep'});continue}
  const receipt=receipts[receiptId('prep',id)];if(receipt){add('prep',id,receipt.target,'previously_imported',null,{name:x.text});continue}
  const body={text:x.text,section:x.section,done:x.done,at:x.at,by:x.by};if(x.texts&&typeof x.texts==='object')body.texts=x.texts;if(typeof x.doneAt==='number')body.doneAt=x.doneAt;if(typeof x.doneBy==='string')body.doneBy=x.doneBy;
  const existing=index(dst.prep||[]),old=existing[id];const exact=Object.entries(existing).filter(([,y])=>norm(y.text)===norm(x.text)&&y.section===x.section&&y.at===x.at&&y.done===x.done);
  if(exact.length>1||old&&!eq(body,old)&&!exact.length){issues.push({kind:'prep',id,name:x.text,reason:'prep conflict'});continue}
  add('prep',id,exact[0]?.[0]||id,exact.length?'match':'create',body,{name:x.text,source:x,dest:exact[0]?.[1]||null});
 }
 const dHist=index(dst.history||[]);
 const hKey=h=>stable([norm(h.name),h.unit,h.section,h.freq,h.qty,h.date,h.at]);
 const seen=new Set(Object.values(dHist).map(hKey));
 for(const [id,x] of Object.entries(index(src.history||[]))){
  if(!validId(id)||!x||typeof x.name!=='string'||!x.name.trim()||typeof x.qty!=='number'||x.qty<=0||x.qty>100000||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||x.month!==x.date.slice(0,7)||typeof x.at!=='number'){issues.push({kind:'history',id,name:x?.name||id,reason:'invalid source history'});continue}
  const receipt=receipts[receiptId('history',id)];if(receipt){add('history',id,receipt.target,'previously_imported',null,{name:x.name});continue}
  const target='legacy-'+id;
  if(seen.has(hKey(x))){add('history',id,target,'match',null,{name:x.name});continue}
  if(dHist[target]){issues.push({kind:'history',id,name:x.name,reason:'history ID conflict'});continue}
  const body={...x,itemId:maps[x.itemId]||x.itemId||'',legacyImported:true,legacySourceId:id};delete body.eventLogged;delete body.actorUid;delete body.actorName;
  add('history',id,target,'create',body,{name:x.name,source:x});seen.add(hKey(x));
 }
 return {rows:[...Object.values(supplierPlans),...result],issues};
}
function allowed(c){return c.uid===OWNER&&c.rid===RID&&c.rest?.ownerUid===OWNER}
async function scan(c){
 if(!allowed(c))throw Error('owner only');const root=c.db.collection('restaurants').doc(RID),auth=await root.get({source:'server'});if(!auth.exists||auth.data().ownerUid!==OWNER)throw Error('owner only');
 const read=async r=>{const s=await r.get({source:'server'});return s.docs.map(d=>({id:d.id,data:d.data()})).sort((a,b)=>a.id.localeCompare(b.id))};
 const src={},dst={};await Promise.all([...cls.map(async k=>{src[k]=await read(c.db.collection(k))}),...[...cls,'suppliers','legacyImports'].map(async k=>{dst[k]=await read(root.collection(k))})]);
 return {src,dst,plan:plan(src,dst)};
}
async function apply(c,preview,onProgress=()=>{}){
 if(!allowed(c))throw Error('owner only');const now=await scan(c);
 if(!eq(now.plan,preview.plan))throw Error('STALE_PREVIEW');
 const root=c.db.collection('restaurants').doc(RID);const output={created:0,matched:0,conflicts:0,issues:now.plan.issues.length};
 for(const row of now.plan.rows){
  if(row.action==='previously_imported'||row.kind==='catalog'&&row.action==='match'||row.kind==='history'&&row.action==='match')continue;
  if(row.action==='conflict'){output.conflicts++;continue}
  if(!allowed(c)||g.firebase.auth().currentUser?.uid!==OWNER)throw Error('session changed');
  const dest=root.collection(row.kind).doc(row.target);
  const source=row.kind==='suppliers'?c.db.collection('catalog').doc(row.sourceCatalog):c.db.collection(row.kind).doc(row.id);
  const marker=root.collection('legacyImports').doc(receiptId(row.kind,row.id));
  await c.db.runTransaction(async tx=>{
   const [r,src,dst,rec]=await Promise.all([tx.get(root),tx.get(source),tx.get(dest),tx.get(marker)]);
   if(!r.exists||r.data().ownerUid!==OWNER||rec.exists)throw Error('STALE_PREVIEW');
   if(!src.exists||!eq(src.data(),row.source))throw Error('STALE_PREVIEW');
   if(row.action==='create'&&dst.exists)throw Error('STALE_PREVIEW');
   if(['match','link'].includes(row.action)&&(!dst.exists||!eq(dst.data(),row.dest)))throw Error('STALE_PREVIEW');
   if(row.kind==='stock'){const cs=await tx.get(c.db.collection('catalog').doc(row.id)),cd=await tx.get(root.collection('catalog').doc(row.target));if(!cs.exists||!cd.exists||!eq(cs.data(),row.sourceCatalog)||!sameCat(cs.data(),cd.data()))throw Error('STALE_PREVIEW')}
   if(row.action==='create')tx.set(dest,row.body);else if(row.action==='link'){if(dst.data().supplier)throw Error('STALE_PREVIEW');tx.update(dest,row.body)}
   tx.set(marker,{kind:row.kind,sourceId:row.id,target:row.target,source:src.data(),prior:dst.exists?dst.data():null,action:row.action,actorUid:OWNER,migratedAt:g.firebase.firestore.FieldValue.serverTimestamp()});
  });
  if(row.action==='match')output.matched++;else output.created++;
  onProgress({...output});
 }
 return output;
}
g.LegacyMigration={OWNER,RID,norm,plan,scan,apply,allowed,stable,sameCat,storeOf};
})(typeof window==='undefined'?globalThis:window);
