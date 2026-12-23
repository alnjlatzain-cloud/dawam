/* Privacy-preserving, permission-bound technical incidents. No stack, transcript,
   user identifier, email, password, URL, product, or employee/time records. */
(function(root){
  'use strict';
  const OWNER='xnl83YeP9HS5wmDvIJmbOfgjOr92';
  const APPS=['dawam_admin','dawam_staff','stock_admin','stock_staff'];
  const AUTO=['runtime_error','unhandled_rejection','write_failed','sync_failed'];
  const MANUAL=['app_error','sync_problem','feature_problem','support_request'];
  const HOUR=3600000;
  function incidentSpec(app,scope,kind,code,now=Date.now()){
    if(!APPS.includes(app)||!(kind==='automatic'?AUTO:kind==='manual'?MANUAL:[]).includes(code))return null;
    if(app.startsWith('dawam_')?scope!=='attendance':typeof scope!=='string'||scope==='attendance'||!/^[A-Za-z0-9_-]{1,128}$/.test(scope))return null;
    if(!Number.isFinite(now)||now<0)return null;
    const bucket=Math.floor(now/HOUR);
    return {id:[scope,app,kind,code,bucket].join('~'),data:{scope,app,kind,code,bucket,status:'open'}};
  }
  // Errors are classified using code/name only; messages and stack are never read.
  function expected(error){
    const c=String(error?.code||'').replace(/^firestore\//,'');
    return ['permission-denied','unauthenticated','cancelled','aborted','unavailable','failed-precondition','not-found','already-exists','invalid-argument'].includes(c)||c.startsWith('auth/')||error?.name==='AbortError'||error?.name==='NotAllowedError';
  }
  function createWriter({now=Date.now,serverTimestamp,online=()=>true}){
    const seen=new Map();
    return async function submit(ctx,kind,code){
      if(!ctx?.db||!online())return 'unavailable';
      const spec=incidentSpec(ctx.app,ctx.scope,kind,code,now());
      if(!spec)return 'unavailable';
      for(const [id,entry] of seen)if(entry.bucket<spec.data.bucket)seen.delete(id);
      if(seen.has(spec.id))return seen.get(spec.id).sent?'duplicate-local':'unconfirmed';
      // Record attempted bucket before the write to avoid error storms.
      const entry={bucket:spec.data.bucket,sent:false};seen.set(spec.id,entry);
      try{await ctx.db.collection('projectIncidents').doc(spec.id).set({...spec.data,createdAt:serverTimestamp()});entry.sent=true;return 'sent'}
      catch(e){return 'unconfirmed'}
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={incidentSpec,expected,createWriter};return}
  if(!root?.document)return;
  const labels={
    ar:['🛟 الإبلاغ عن مشكلة / تواصل مع الدعم','الدعم الفني للمشروع','اختر نوع المشكلة. البلاغ يصل إلى زين، مالك المشروع فقط، وليس إدارة المطعم. لا نرسل بيانات موظف أو كلمات سر.','مشكلة في التطبيق','مشكلة في المزامنة','ميزة لا تعمل','طلب دعم فني','إرسال البلاغ','إلغاء','تم إرسال البلاغ للدعم الفني.','سبق إرسال هذا البلاغ.','تعذر تأكيد الإرسال. قد يكون البلاغ موجوداً بالفعل.','صندوق الدعم الفني','تم الحل','لا توجد بلاغات مفتوحة','تعذر تحميل البلاغات.','بلاغ تلقائي','بلاغ يدوي','حل البلاغ؟','التطبيق','التصنيف'],
    fr:['🛟 Signaler un problème / contacter le support','Support technique du projet','Choisissez le problème. Le signalement est destiné uniquement à Zain, propriétaire du projet, et non à la direction du restaurant. Aucune donnée personnelle ni mot de passe n’est envoyé.','Erreur de l’application','Problème de synchronisation','Fonction indisponible','Demande de support','Envoyer','Annuler','Signalement envoyé au support.','Signalement déjà envoyé.','Envoi non confirmé ; le signalement existe peut-être déjà.','Boîte du support technique','Résolu','Aucun signalement ouvert','Impossible de charger les signalements.','Automatique','Manuel','Résoudre ce signalement ?','Application','Catégorie'],
    en:['🛟 Report a problem / Contact support','Project technical support','Choose a problem. This goes only to Zain, the project owner, not restaurant management. No personal data or passwords are sent.','App problem','Sync problem','Feature problem','Support request','Send report','Cancel','Report sent to technical support.','This report was already sent.','Submission unconfirmed; a report may already exist.','Technical support inbox','Resolve','No open reports','Could not load reports.','Automatic','Manual','Resolve this report?','App','Category'],
    hi:['🛟 समस्या रिपोर्ट करें / सहायता से संपर्क करें','परियोजना तकनीकी सहायता','समस्या चुनें। रिपोर्ट केवल परियोजना के मालिक ज़ैन को जाती है, रेस्तरां प्रबंधन को नहीं। निजी डेटा या पासवर्ड नहीं भेजे जाते।','ऐप समस्या','सिंक समस्या','फ़ीचर समस्या','सहायता अनुरोध','रिपोर्ट भेजें','रद्द करें','तकनीकी सहायता को रिपोर्ट भेजी गई।','यह रिपोर्ट पहले भेजी गई है।','भेजने की पुष्टि नहीं हुई; रिपोर्ट पहले से मौजूद हो सकती है।','तकनीकी सहायता इनबॉक्स','हल हुआ','कोई खुली रिपोर्ट नहीं है','रिपोर्ट लोड नहीं हुईं।','स्वचालित','मैनुअल','रिपोर्ट हल करें?','ऐप','श्रेणी']
  };
  let context=null,host=null,reportButton=null,inboxButton=null,panel=null,status=null,stopInbox=null,inboxKey='',rows=[],inboxError=false,showInbox=false;
  const language=()=>labels[root.document.documentElement.lang]||labels.en;
  const get=()=>{try{return context?.()||null}catch(_){return null}};
  const writer=createWriter({online:()=>root.navigator.onLine!==false,serverTimestamp:()=>root.firebase.firestore.FieldValue.serverTimestamp()});
  const send=(kind,code)=>writer(get(),kind,code);
  function auto(code,error){try{if(!expected(error))send('automatic',code).catch(()=>{})}catch(_){}}
  function node(tag,text){const el=root.document.createElement(tag);if(text)el.textContent=text;return el}
  function button(text,fn){const b=node('button',text);b.type='button';b.style.cssText='min-height:44px;padding:8px 14px;border:1px solid #91b8b6;border-radius:12px;background:#075e61;color:white;font:inherit;cursor:pointer';b.addEventListener('click',fn);return b}
  function clearPanel(){if(panel){panel.remove();panel=null;status=null}showInbox=false}
  function makePanel(title){clearPanel();panel=node('section');panel.style.cssText='border:1px solid #91b8b6;border-radius:14px;padding:12px;display:grid;gap:12px;background:var(--card,#fff);color:var(--ink,#172527)';panel.append(node('h3',title));host.append(panel);return panel}
  function manual(preselect,onSent){
    const initial=get();if(!initial||!host)return false;const l=language(),p=makePanel(l[1]);p.append(node('p',l[2]));
    const select=node('select');MANUAL.forEach((code,i)=>{const o=node('option',l[i+3]);o.value=code;select.append(o)});if(MANUAL.includes(preselect))select.value=preselect;p.append(select);
    status=node('p','');status.setAttribute('role','status');
    const go=button(l[7],async()=>{if(go.disabled)return;go.disabled=true;const localStatus=status;
      const active=get();const result=active&&active.app===initial.app&&active.scope===initial.scope?await writer(active,'manual',select.value):'unconfirmed';if(localStatus!==status)return;localStatus.textContent=result==='sent'?l[9]:result==='duplicate-local'?l[10]:l[11];go.disabled=false;if(result==='sent'&&typeof onSent==='function'){try{await onSent()}catch(_){/* The report is still confirmed; the old ticket is unchanged. */}}});
    p.append(go,button(l[8],clearPanel),status);try{p.scrollIntoView({block:'start',behavior:'smooth'});select.focus({preventScroll:true})}catch(_){}return true;
  }
  function isOwner(ctx){return !!ctx&&ctx.app==='dawam_admin'&&ctx.owner===true}
  function renderInbox(){
    if(!showInbox||!panel)return;
    const l=language(),p=panel;while(p.firstChild)p.firstChild.remove();
    p.append(node('h3',l[12]),button(l[8],clearPanel));
    if(inboxError){p.append(node('p',l[15]));return}if(!rows.length){p.append(node('p',l[14]));return}
    rows.slice().sort((a,b)=>b.data.bucket-a.data.bucket).forEach(item=>{
      const r=item.data,card=node('section'),when=new Date(r.bucket*HOUR).toLocaleString(root.document.documentElement.lang||'en');
      card.style.cssText='border:1px solid #b8cecd;border-radius:10px;padding:8px';
      card.append(node('strong',r.app+' · '+r.code),node('p',when+' · '+(r.kind==='automatic'?l[16]:l[17])+' · '+r.scope));
      const resolve=button(l[13],async()=>{const ctx=get();if(!isOwner(ctx)||!root.confirm(l[18]))return;
        resolve.disabled=true;try{await ctx.db.collection('projectIncidents').doc(item.id).update({status:'resolved',resolvedAt:root.firebase.firestore.FieldValue.serverTimestamp()})}catch(_){resolve.disabled=false;resolve.textContent=l[11]}});
      card.append(resolve);p.append(card)
    })
  }
  function activateInbox(ctx){
    if(!isOwner(ctx)){if(stopInbox)stopInbox();stopInbox=null;inboxKey='';rows=[];inboxError=false;return}
    if(inboxKey===ctx.db)return;
    if(stopInbox)stopInbox();inboxKey=ctx.db;rows=[];inboxError=false;
    try{stopInbox=ctx.db.collection('projectIncidents').where('status','==','open').limit(50).onSnapshot(s=>{
      if(!isOwner(get()))return;rows=s.docs.map(d=>({id:d.id,data:d.data()}));inboxError=false;inboxButton.textContent=language()[12]+' ('+rows.length+(rows.length===50?'+':'')+')';renderInbox()
    },()=>{inboxError=true;renderInbox()})}catch(_){inboxError=true}
  }
  function sync(){
    const ctx=get();if(!host)return;host.hidden=!ctx;if(!ctx){clearPanel();activateInbox(null);return}
    const l=language();reportButton.textContent=l[0];inboxButton.hidden=!isOwner(ctx);
    inboxButton.textContent=l[12]+' ('+rows.length+(rows.length===50?'+':'')+')';activateInbox(ctx)
  }
  function configure(fn){
    context=fn;
    if(host){sync();return}
    host=node('section');host.id='technical-support';host.hidden=true;host.style.cssText='padding:8px 12px;display:grid;gap:8px;max-width:760px;margin:0 auto';host.setAttribute('aria-label','Technical support');
    reportButton=button(language()[0],manual);inboxButton=button(language()[12],()=>{if(!isOwner(get()))return;makePanel(language()[12]);showInbox=true;renderInbox()});
    // Hidden attribute on the host needs to override display:grid.
    const style=node('style','#technical-support[hidden],#technical-support button[hidden]{display:none!important}@media print{#technical-support{display:none!important}}');root.document.head.append(style);
    host.append(reportButton,inboxButton);
    const stock=root.document.getElementById('app'),main=root.document.querySelector('main');
    if(stock)stock.parentNode.insertBefore(host,stock);else if(main)main.parentNode.insertBefore(host,main);else root.document.body.append(host);
    root.setInterval(()=>{try{sync()}catch(_){}},1500);sync();
    root.addEventListener('error',e=>{if(e.error)auto('runtime_error',e.error)});
    root.addEventListener('unhandledrejection',e=>auto('unhandled_rejection',e.reason));
  }
  root.ProjectSupport={configure:fn=>{try{configure(fn)}catch(_){/* Diagnostics must never block the application. */}},auto,open:(category,onSent)=>{try{return manual(category,onSent)}catch(_){return false}},refresh:()=>{try{sync()}catch(_){}}};
})(typeof window==='undefined'?null:window);
