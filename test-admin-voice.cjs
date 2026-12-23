const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/pro-admin/index.html','utf8');
const code=html.slice(html.indexOf('// ---- Restaurant operations assistant:'),html.indexOf('async function sendSupport(idx)'));
const context={console,ymd:()=> '2026-12-23',lang:'en',UNITS:{pc:{en:'piece'},kg:{en:'kg'}},CATS:['veg','food'],window:{},VA:null,catOf:i=>i.cat||'food'};
vm.createContext(context);
vm.runInContext(code,context);
const result=vm.runInContext(`
const items=[{id:'one',name:'Cucumber',section:'kitchen',freq:'daily',cat:'veg',unit:'pc',supplier:'s1'},{id:'two',name:'Apple',section:'bar',freq:'daily',cat:'food',unit:'pc'}];
const refs={p0:'one',p1:'two'};
const pending={one:{qty:2,status:'requested',at:10,by:'staff'}};
const ordered={one:{qty:2,status:'ordered',at:10,by:'staff'}};
const tests=[];
function test(name,pass){tests.push([name,!!pass])}
test('valid add',voiceBuildPlan([{type:'add_item',name:'Pears',unit:'kg',cat:'food',section:'bar',freq:'daily'}],items,{},refs)?.length===1);
test('duplicate rejected',voiceBuildPlan([{type:'add_item',name:'cucumber',unit:'pc',cat:'veg',section:'kitchen',freq:'daily'}],items,{},refs)===null);
test('quantity exact',voiceBuildPlan([{type:'set_qty',ref:'p0',qty:3}],items,pending,refs)[0].qty===3);
test('no overwrite ordered',voiceBuildPlan([{type:'set_qty',ref:'p0',qty:3}],items,ordered,refs)===null);
test('numeric type required',voiceBuildPlan([{type:'set_qty',ref:'p0',qty:'3'}],items,pending,refs)===null);
test('order transition',voiceBuildPlan([{type:'mark_ordered',ref:'p0'}],items,pending,refs)?.length===1);
test('duplicate order blocked',voiceBuildPlan([{type:'mark_ordered',ref:'p0'}],items,ordered,refs)===null);
test('arrival transition',voiceBuildPlan([{type:'mark_arrived',ref:'p0'}],items,ordered,refs)?.length===1);
test('arrival without ordering blocked',voiceBuildPlan([{type:'mark_arrived',ref:'p0'}],items,pending,refs)===null);
test('delete active blocked',voiceBuildPlan([{type:'delete_item',ref:'p0'}],items,pending,refs)===null);
test('delete inactive',voiceBuildPlan([{type:'delete_item',ref:'p0'}],items,{},refs)?.length===1);
test('delete with another action blocked',voiceBuildPlan([{type:'delete_item',ref:'p0'},{type:'mark_ordered',ref:'p1'}],items,{},refs)===null);
test('edits active blocked',voiceBuildPlan([{type:'edit_item',ref:'p0',unit:'kg'}],items,pending,refs)===null);
test('valid edit preserves original fields',voiceBuildPlan([{type:'edit_item',ref:'p0',unit:'kg',section:'bar'}],items,{},refs)?.[0].before.supplier==='s1');
test('unknown action rejected',voiceBuildPlan([{type:'send_mail',ref:'p0'}],items,pending,refs)===null);
test('privilege field rejected',voiceBuildPlan([{type:'edit_item',ref:'p0',name:'a',role:'owner'}],items,{},refs)===null);
test('duplicate same target rejected',voiceBuildPlan([{type:'set_qty',ref:'p0',qty:3},{type:'mark_ordered',ref:'p0'}],items,pending,refs)===null);
test('unavailable pending',voiceBuildPlan([{type:'mark_unavailable',ref:'p0',reason:'out of stock'}],items,pending,refs)?.[0].type==='mark_unavailable');
test('unavailable ordered',voiceBuildPlan([{type:'mark_unavailable',ref:'p0'}],items,ordered,refs)?.[0].type==='mark_unavailable');
test('unavailable no stock blocked',voiceBuildPlan([{type:'mark_unavailable',ref:'p0'}],items,{},refs)===null);
test('unavailable private reason blocked',voiceBuildPlan([{type:'mark_unavailable',ref:'p0',reason:'user@example.org'}],items,pending,refs)===null);
test('report read current month',voiceBuildPlan([{type:'open_report'}],items,pending,refs)?.[0].month==='2026-12');
test('report future rejected',voiceBuildPlan([{type:'open_report',month:'2027-01'}],items,pending,refs)===null);
test('report plus mutation rejected',voiceBuildPlan([{type:'open_report',month:'2026-12'},{type:'mark_ordered',ref:'p0'}],items,pending,refs)===null);
test('email private',voicePrivate('secret@example.org'));
test('secret private',voicePrivate('api key: abc'));
test('stale comparison',!voiceSame(pending.one,ordered.one));
tests.slice()
`,context);
for (const [name,pass] of result){assert.equal(pass,true,name);console.log('PASS',name)}
