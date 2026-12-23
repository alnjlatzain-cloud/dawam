'use strict';
// Shared owner-only invitation flow. Must be used only with reviewed owner-grant rules.
const INVITATIONS_READY=true;
const OWNER='xnl83YeP9HS5wmDvIJmbOfgjOr92';
const BASE='https://alnjlatzain-cloud.github.io/dawam/';
function validateInvitation(v){
  const name=String(v.name||'').trim(),email=String(v.email||'').trim().toLowerCase();
  if(!name||name.length>40||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2)throw Error('invalid-person');
  if(!['kitchen','bar'].includes(v.section)||!['head_chef','sous_chef','bar_chef','employee'].includes(v.jobRole))throw Error('invalid-job');
  if(!['staff','admin'].includes(v.attendanceRole)||!['none','staff','manager'].includes(v.stockRole))throw Error('invalid-role');
  if(v.stockRole!=='none'&&(!v.restaurantId||!/^[a-zA-Z0-9_-]{1,128}$/.test(v.restaurantId)))throw Error('invalid-restaurant');
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(v.staffId||''))throw Error('invalid-staff');
  return {...v,name,email,continueUrl:v.stockRole==='manager'?BASE+'pro-admin/':v.stockRole==='staff'?BASE+'pro-staff/':v.attendanceRole==='admin'?BASE+'admin/':BASE};
}
function secureTemporaryPassword(crypto){const x=new Uint8Array(32);crypto.getRandomValues(x);return 'A!9'+Array.from(x,n=>n.toString(16).padStart(2,'0')).join('')}
async function inviteEmployee(v,deps){
  const p=validateInvitation(v);
  if(deps.ownerAuth.currentUser?.uid!==OWNER)throw Error('owner-only');
  const profile=await deps.readProfile(p.staffId);
  if(profile?.accountUid)throw Error('already-linked');
  if(p.stockRole!=='none'&&!await deps.ownsRestaurant(p.restaurantId,OWNER))throw Error('restaurant-not-owned');
  let other,accountUid;
  try{
    other=await deps.newIsolatedAuth();
    const result=await other.auth.createUserWithEmailAndPassword(p.email,secureTemporaryPassword(deps.crypto));accountUid=result.user.uid;
    if(accountUid===OWNER)throw Error('owner-account');
  }finally{if(other){try{await other.auth.signOut()}finally{await other.dispose()}}}
  if(deps.ownerAuth.currentUser?.uid!==OWNER)throw Error('owner-session-changed');
  // The actual owner, never the newly created user, commits the scope grants in one batch.
  await deps.commit(p,accountUid);
  try{await deps.ownerAuth.sendPasswordResetEmail(p.email,{url:p.continueUrl,handleCodeInApp:false});return {accountUid,emailSent:true}}
  catch(e){return {accountUid,emailSent:false,reason:e.code||'email-failed'}}
}


{
/* ---------- languages ---------- */
const MODE=window.APP_MODE||'staff',COL=k=>'dawam_'+k;
const L={
ar:{dir:'rtl',app:'دوام المطعم',adm:' · الإدارة',here:n=>'موجودين هلق: '+n,admLink:'الإدارة',staffLink:'واجهة الموظفين',
days:['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],wd:['الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت','الأحد'],
months:['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'],
loading:'عم نحمّل…',noStaffT:'ما في موظفين لسا',noStaffP:'المدير بيضيف الموظفين وأكوادهم من واجهة الإدارة.',enter:'دخّل كودك',codeHint:'كل موظف إلو كود من 4 أرقام',wrong:'الكود غلط',clr:'مسح',del1:'امسح',
hello:n=>'أهلين '+n,lock:'قفل',schedToday:'برنامجك اليوم: ',noSchedToday:'اليوم مش مسجّل عليك دوام بالبرنامج',outSt:'برّا الدوام',
inSince:t=>'داخل من الساعة '+t,countedFrom:t=>' (محسوب من '+t+')',late:m=>'متأخر '+m+' دقيقة',mustLeave:t=>'لازم تطلع الساعة '+t,
btnOut:'سجّل خروج ووقّع',btnIn:'سجّل دخول ووقّع',sWeek:'اشتغلت هالأسبوع',sNeed:'المطلوب بالأسبوع',sLeft:'ناقص هالأسبوع',sOt:'زايد هالأسبوع',sMonth:'مجموع هالشهر',
weekT:'برنامجك ودوامك هالأسبوع',thDay:'اليوم',thSched:'البرنامج',thInOut:'دخول – خروج',thCounted:'محسوب',thExtra:'إضافي',off:'عطلة',now:'هلق',
rules:(m,e)=>(e?'إذا وصلت قبل وقتك، بينحسبلك الوقت الزايد من لحظة ما سجّلت.':'إذا وصلت قبل وقتك، بينحسب من وقت البرنامج.')+` إذا تأخرت أو طلعت بكير بينخصم. إذا ضلّيت بعد وقتك ${m} دقيقة أو أكتر، بينحسبلك إضافي.`,
signOut:t=>'تسجيل خروج الساعة '+t,signIn:t=>'تسجيل دخول الساعة '+t,signHint:'وقّع بإصبعك جوّا المربع',
tOut:(r,o,e)=>'يعطيك العافية، انحسبلك '+r+(o?' + '+o+' إضافي':'')+(e?' · طلعت بكير '+e+' دقيقة':''),tIn:(n,t,l)=>'أهلين '+n+'، سجّلت دخول '+t+(l?' · متأخر '+l+' دقيقة':''),
signOk:'وقّعت، أكّد',cancel:'إلغاء',mustSign:'لازم توقّع أول',sigIn:'دخول',sigOut:'خروج',sigAlt:'توقيع',
sure:'متأكد؟',yes:'إي',no:'لا',ePerm:'ما في صلاحية للحفظ من هالحساب',eSave:'ما انحفظ، جرّب كمان مرة',eDel:'ما انحذف، جرّب كمان مرة',
firstT:'أول مرة؟ حدّد كود الإدارة',firstP:'4 أرقام، بتحتاجها كل ما تفتح واجهة الإدارة',eg:'مثلاً 4821',save:'احفظ',admCode:'كود الإدارة',need4:'لازم 4 أرقام',pinSaved:'انحفظ كود الإدارة',
admUi:'واجهة الإدارة',lockAdm:'قفل الإدارة',tToday:'الإحصائيات',tStaff:'الموظفين والبرنامج',tMonth:'تقرير الشهر',tSet:'الإعدادات',
todayT:'دوام اليوم',startT:'ابدأ بإضافة الموظفين',addStaff:'ضيف موظف',thStaff:'الموظف',thStatus:'الحالة',stIn:'داخل',stDone:'خلّص',stAbsent:'ما وصل',stNot:'لسا',
lateS:m=>'تأخير '+m+'د',earlyS:m=>'خروج بكير '+m+'د',otS:d=>'إضافي '+d,
staffT:n=>'الموظفين ('+n+')',newStaff:'+ موظف جديد',thName:'الاسم',thCode:'الكود',thWeekH:'ساعات/أسبوع',edit:'تعديل',del:'احذف',noSched:'ما في برنامج',nobody:'لسا ما في حدا',
nsT:'موظف جديد',esT:'تعديل موظف',code4:'الكود (4 أرقام)',newCode:'كود جديد',schedL:'البرنامج الأسبوعي (شيل الصح عن أيام العطلة)',sh1:'الشفت 1',sh2:'الشفت 2',sh2Hint:'الشفت التاني اختياري، اتركه فاضي إذا في شفت واحد بس.',copyDays:'انسخ أوقات أول يوم شغّال لكل الأيام',from:'من',to:'لـ',work:'دوام',
markOne:'علّم يوم واحد على الأقل',needName:'حطّ الاسم',code4e:'الكود لازم يكون 4 أرقام',codeUsed:'هالكود مستعمل، اختار غيره',fillDay:d=>'كمّل أوقات '+d,added:(n,c)=>'انضاف '+n+' – الكود '+c,saved:'انحفظ',
delStaff:n=>`بدك تحذف ${n}؟ دواماته القديمة بتضل بالتقارير.`,
mPrev:'→ الشهر الماضي',mNext:'الشهر الجاي ←',thDays:'أيام',thReg:'ساعات عادية',thOt:'إضافي',thLate:'تأخير',thEarly:'خروج بكير',thTotal:'المجموع',total:'المجموع',noShifts:'ما في دوامات',
copyRep:'انسخ التقرير',copied:'انتسخ التقرير',copyHere:'انسخ من هون',closeB:'سكّر',details:'تفاصيل الدوامات',all:'كل الموظفين',manualB:'+ دوام يدوي',
forgot:'إذا حدا نسي يسجّل خروج، كبّس «تعديل» وحطّ الوقت الصح.',thNotes:'ملاحظات',thSig:'التوقيع',stillIn:'لسا جوّا',earlyN:m=>'بكير '+m+'د',outside:'خارج البرنامج',edited:'معدّل',nothing:'ما في شي',mU:'د',
repHead:(m,y)=>`تقرير دوام ${m} ${y}`,repLine:(n,r,o,t)=>`${n}: ${r} عادي + ${o} إضافي = ${t} ساعة`,
manT:'دوام يدوي',eshT:'تعديل دوام',date:'التاريخ',inL:'الدخول',outL:'الخروج (فاضي = لسا جوّا)',needDI:'حطّ التاريخ ووقت الدخول',delSh:'بدك تحذف هالدوام؟',firstStaff:'ضيف موظف أول',deleted:'موظف محذوف',
setT:'الإعدادات',newAdm:'كود الإدارة الجديد (4 أرقام)',noChange:'فاضي = بلا تغيير',otMinL:'أقل مدة لتنحسب ساعات إضافية (بالدقايق)',linksT:'الرابطين',
staffLinkP:'<b>واجهة الموظفين:</b> افتحها على تابلت أو موبايل بالمطعم. كل موظف بيدخّل كوده وبيوقّع.',admLinkP:'<b>واجهة الإدارة:</b> نفس الرابط مع #admin بآخره، وبتنقفل بكود الإدارة.',
bkT:'نسخة احتياطية',bkP:'كل البيانات محفوظة على هالجهاز بس. نزّل نسخة احتياطية كل أسبوع وخبّيها (إيميل أو Drive)، لحتى إذا ضاع الجهاز أو انمسح المتصفح ترجّعها.',bkDl:'نزّل نسخة احتياطية',bkUp:'رجّع من نسخة',bkSure:'رح تنمسح البيانات الحالية وتنحط محلها النسخة. أكيد؟',bkOk:'انرجعت البيانات',bkBad:'هالملف مش نسخة احتياطية صالحة',bkDone:'انحفظت النسخة الاحتياطية',csvB:'نزّل تقرير الشهر (Excel)',instT:'تركيبه على الجهاز',instP:'افتح التطبيق بالمتصفح وكبّس «إضافة إلى الشاشة الرئيسية». بعدها بيفتح متل أي تطبيق، وبيشتغل بلا إنترنت كمان. واجهة الإدارة: كبّس «الإدارة» تحت الصفحة.',earlyL:'يحسب الوصول بكير',earlyH:'إذا مفعّل: لما يسجّل قبل وقته، بينحسبله الوقت الزايد من لحظة التسجيل. إذا مطفي: بينحسب من وقت البرنامج.',thEarlyIn:'وصول بكير',of:'من أصل',mWork:'اشتغلت هالشهر',mMiss:'ناقص هالشهر',mOt:'زايد هالشهر',stHere:'موجودين هلق',stSched:'عليهم دوام اليوم',stLate:'تأخروا اليوم',stAbsent:'ما وصلوا',stMonthH:'ساعات الشهر',stMonthOt:'زايد الشهر',admApp:'إدارة الدوام',noServer:'التطبيق مش موصول بالسيرفر لسا، فالبيانات عم تنحفظ على هالجهاز بس.',fbErr:'ما قدرنا نتصل بالسيرفر. تأكد من الإنترنت وافتح التطبيق من جديد.',offline:'بلا إنترنت · التسجيلات بتنحفظ هون',offPend:'بلا إنترنت · في تسجيلات بانتظار الرفع',syncing:'عم يرفع التسجيلات…',firstOnline:'أول مرة لازم تفتح التطبيق مع إنترنت.',totMonth:'مجموع ساعات الشهر',totWeek:'هالأسبوع',totToday:'اليوم',hrs:'ساعة',totT:'مجموع ساعات كل موظف',codesNote:'الأكواد قفل بسيط للاستعمال اليومي، مش حماية قوية.',langNote:'لغة التطبيق بتمشي حسب لغة الجهاز (عربي، إنجليزي، فرنسي). فيك تغيّرها من أسفل الصفحة.',
codeIsStaff:'هالكود لموظف، اختار غيره',setSaved:'انحفظت الإعدادات',adm4:'كود الإدارة لازم يكون 4 أرقام',
dbSlow:'لسا ما قدرنا نوصل للبيانات… تأكد من الإنترنت.',dbErr:'في مشكلة بالاتصال بالبيانات. سكّر الصفحة وافتحها من جديد.',local:'البيانات محفوظة على هالجهاز بس. افتح الصفحة وإنت مسجّل دخول بحساب Claude لتنحفظ وتبين على كل الأجهزة.'},

en:{dir:'ltr',app:'Restaurant Timesheet',adm:' · Admin',here:n=>'In now: '+n,admLink:'Admin',staffLink:'Staff screen',
days:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],wd:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
months:['January','February','March','April','May','June','July','August','September','October','November','December'],
loading:'Loading…',noStaffT:'No staff yet',noStaffP:'The manager adds staff and their codes from the admin screen.',enter:'Enter your code',codeHint:'Each staff member has a 4-digit code',wrong:'Wrong code',clr:'Clear',del1:'Delete',
hello:n=>'Hi '+n,lock:'Lock',schedToday:'Your schedule today: ',noSchedToday:'You are not scheduled today',outSt:'Not clocked in',
inSince:t=>'Clocked in at '+t,countedFrom:t=>' (counted from '+t+')',late:m=>m+' min late',mustLeave:t=>'Shift ends at '+t,
btnOut:'Clock out and sign',btnIn:'Clock in and sign',sWeek:'Worked this week',sNeed:'Scheduled per week',sLeft:'Missing this week',sOt:'Overtime this week',sMonth:'Total this month',
weekT:'Your schedule and hours this week',thDay:'Day',thSched:'Schedule',thInOut:'In – Out',thCounted:'Counted',thExtra:'Overtime',off:'Day off',now:'now',
rules:(m,e)=>(e?'Arriving early counts as extra from the moment you clock in.':'Arriving early counts from your scheduled start.')+` Arriving late or leaving early is deducted. Staying ${m} min or more past your end time counts as overtime.`,
signOut:t=>'Clock out at '+t,signIn:t=>'Clock in at '+t,signHint:'Sign with your finger inside the box',
tOut:(r,o,e)=>'Thanks! Counted '+r+(o?' + '+o+' overtime':'')+(e?' · left '+e+' min early':''),tIn:(n,t,l)=>'Hi '+n+', clocked in at '+t+(l?' · '+l+' min late':''),
signOk:'Signed, confirm',cancel:'Cancel',mustSign:'Please sign first',sigIn:'In',sigOut:'Out',sigAlt:'Signature',
sure:'Are you sure?',yes:'Yes',no:'No',ePerm:'This account can’t save here',eSave:'Not saved, try again',eDel:'Not deleted, try again',
firstT:'First time? Set the admin code',firstP:'4 digits, needed every time you open the admin screen',eg:'e.g. 4821',save:'Save',admCode:'Admin code',need4:'Must be 4 digits',pinSaved:'Admin code saved',
admUi:'Admin screen',lockAdm:'Lock admin',tToday:'Overview',tStaff:'Staff & schedules',tMonth:'Monthly report',tSet:'Settings',
todayT:'Today’s attendance',startT:'Start by adding staff',addStaff:'Add staff',thStaff:'Staff',thStatus:'Status',stIn:'In',stDone:'Done',stAbsent:'Not arrived',stNot:'Not yet',
lateS:m=>'late '+m+'m',earlyS:m=>'left early '+m+'m',otS:d=>'overtime '+d,
staffT:n=>'Staff ('+n+')',newStaff:'+ New staff',thName:'Name',thCode:'Code',thWeekH:'Hours/week',edit:'Edit',del:'Delete',noSched:'No schedule',nobody:'Nobody yet',
nsT:'New staff member',esT:'Edit staff member',code4:'Code (4 digits)',newCode:'New code',schedL:'Weekly schedule (untick days off)',sh1:'Shift 1',sh2:'Shift 2',sh2Hint:'Shift 2 is optional; leave it empty for a single shift.',copyDays:'Copy first working day’s times to all days',from:'from',to:'to',work:'Works',
markOne:'Tick at least one day',needName:'Enter a name',code4e:'The code must be 4 digits',codeUsed:'That code is taken, pick another',fillDay:d=>'Fill in the times for '+d,added:(n,c)=>n+' added – code '+c,saved:'Saved',
delStaff:n=>`Delete ${n}? Their past shifts stay in the reports.`,
mPrev:'← Previous month',mNext:'Next month →',thDays:'Days',thReg:'Regular',thOt:'Overtime',thLate:'Late',thEarly:'Left early',thTotal:'Total',total:'Total',noShifts:'No shifts',
copyRep:'Copy report',copied:'Report copied',copyHere:'Copy from here',closeB:'Close',details:'Shift details',all:'All staff',manualB:'+ Manual shift',
forgot:'If someone forgot to clock out, tap “Edit” and enter the right time.',thNotes:'Notes',thSig:'Signature',stillIn:'still in',earlyN:m=>'early '+m+'m',outside:'Unscheduled',edited:'edited',nothing:'Nothing yet',mU:'m',
repHead:(m,y)=>`Timesheet report ${m} ${y}`,repLine:(n,r,o,t)=>`${n}: ${r} regular + ${o} overtime = ${t} hours`,
manT:'Manual shift',eshT:'Edit shift',date:'Date',inL:'In',outL:'Out (empty = still in)',needDI:'Enter the date and clock-in time',delSh:'Delete this shift?',firstStaff:'Add a staff member first',deleted:'Deleted staff',
setT:'Settings',newAdm:'New admin code (4 digits)',noChange:'empty = no change',otMinL:'Minimum minutes before overtime counts',linksT:'The two links',
staffLinkP:'<b>Staff screen:</b> open it on a tablet or phone at the restaurant. Each person enters their code and signs.',admLinkP:'<b>Admin screen:</b> the same link with #admin at the end, locked with the admin code.',
bkT:'Backup',bkP:'All data is stored on this device only. Download a backup every week and keep it safe (email or Drive) so you can restore it if the device is lost or the browser is cleared.',bkDl:'Download backup',bkUp:'Restore from backup',bkSure:'Current data will be replaced by the backup. Continue?',bkOk:'Data restored',bkBad:'That file is not a valid backup',bkDone:'Backup saved',csvB:'Download month report (Excel)',instT:'Install on the device',instP:'Open the app in the browser and tap “Add to Home Screen”. It then opens like any app, and works offline too. Admin screen: tap “Admin” at the bottom of the page.',earlyL:'Count early arrival',earlyH:'On: clocking in before the shift counts the extra time from the moment they clock in. Off: counted from the scheduled start.',thEarlyIn:'Early arrival',of:'of',mWork:'Worked this month',mMiss:'Missing this month',mOt:'Extra this month',stHere:'In now',stSched:'Scheduled today',stLate:'Late today',stAbsent:'Not arrived',stMonthH:'Hours this month',stMonthOt:'Extra this month',admApp:'Timesheet Admin',noServer:'Not connected to the server yet, so data is only saved on this device.',fbErr:'Could not reach the server. Check the internet and reopen the app.',offline:'Offline · records are kept here',offPend:'Offline · records waiting to upload',syncing:'Uploading records…',firstOnline:'The first time, open the app with internet.',totMonth:'Total hours this month',totWeek:'This week',totToday:'Today',hrs:'hours',totT:'Total hours per employee',codesNote:'Codes are a simple everyday lock, not strong security.',langNote:'The app follows the device language (Arabic, English, French). You can change it at the bottom of the page.',
codeIsStaff:'That code belongs to a staff member, pick another',setSaved:'Settings saved',adm4:'The admin code must be 4 digits',
dbSlow:'Can’t reach the data yet… check the internet connection.',dbErr:'There’s a problem reaching the data. Close the page and open it again.',local:'Data is only saved on this device. Open the page signed in to Claude to save it and see it on every device.'},

fr:{dir:'ltr',app:'Pointage du restaurant',adm:' · Gestion',here:n=>'Présents : '+n,admLink:'Gestion',staffLink:'Écran employés',
days:['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],wd:['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'],
months:['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
loading:'Chargement…',noStaffT:'Aucun employé pour l’instant',noStaffP:'Le responsable ajoute les employés et leurs codes depuis l’écran de gestion.',enter:'Entrez votre code',codeHint:'Chaque employé a un code à 4 chiffres',wrong:'Code incorrect',clr:'Effacer',del1:'Supprimer',
hello:n=>'Bonjour '+n,lock:'Verrouiller',schedToday:'Votre horaire aujourd’hui : ',noSchedToday:'Vous n’êtes pas planifié aujourd’hui',outSt:'Pas pointé',
inSince:t=>'Arrivé à '+t,countedFrom:t=>' (compté à partir de '+t+')',late:m=>m+' min de retard',mustLeave:t=>'Fin de service à '+t,
btnOut:'Pointer la sortie et signer',btnIn:'Pointer l’arrivée et signer',sWeek:'Travaillé cette semaine',sNeed:'Prévu par semaine',sLeft:'Reste cette semaine',sOt:'Heures sup. cette semaine',sMonth:'Total du mois',
weekT:'Votre planning et vos heures cette semaine',thDay:'Jour',thSched:'Planning',thInOut:'Arrivée – Sortie',thCounted:'Compté',thExtra:'Heures sup.',off:'Repos',now:'en cours',
rules:(m,e)=>(e?'Une arrivée en avance compte en plus dès le pointage.':'Une arrivée en avance compte à partir de l’heure prévue.')+` Un retard ou un départ anticipé est déduit. Rester ${m} min ou plus après l’heure de fin compte en heures sup.`,
signOut:t=>'Sortie à '+t,signIn:t=>'Arrivée à '+t,signHint:'Signez avec le doigt dans le cadre',
tOut:(r,o,e)=>'Merci ! Compté '+r+(o?' + '+o+' h sup.':'')+(e?' · parti '+e+' min en avance':''),tIn:(n,t,l)=>'Bonjour '+n+', arrivée pointée à '+t+(l?' · '+l+' min de retard':''),
signOk:'Signé, confirmer',cancel:'Annuler',mustSign:'Veuillez signer d’abord',sigIn:'Arrivée',sigOut:'Sortie',sigAlt:'Signature',
sure:'Vous êtes sûr ?',yes:'Oui',no:'Non',ePerm:'Ce compte ne peut pas enregistrer ici',eSave:'Non enregistré, réessayez',eDel:'Non supprimé, réessayez',
firstT:'Première fois ? Choisissez le code de gestion',firstP:'4 chiffres, demandés à chaque ouverture de l’écran de gestion',eg:'ex. 4821',save:'Enregistrer',admCode:'Code de gestion',need4:'4 chiffres requis',pinSaved:'Code de gestion enregistré',
admUi:'Écran de gestion',lockAdm:'Verrouiller',tToday:'Statistiques',tStaff:'Employés et plannings',tMonth:'Rapport mensuel',tSet:'Réglages',
todayT:'Présence du jour',startT:'Commencez par ajouter des employés',addStaff:'Ajouter un employé',thStaff:'Employé',thStatus:'Statut',stIn:'Présent',stDone:'Terminé',stAbsent:'Pas arrivé',stNot:'Pas encore',
lateS:m=>'retard '+m+' min',earlyS:m=>'départ anticipé '+m+' min',otS:d=>'h sup. '+d,
staffT:n=>'Employés ('+n+')',newStaff:'+ Nouvel employé',thName:'Nom',thCode:'Code',thWeekH:'Heures/sem.',edit:'Modifier',del:'Supprimer',noSched:'Pas de planning',nobody:'Personne pour l’instant',
nsT:'Nouvel employé',esT:'Modifier l’employé',code4:'Code (4 chiffres)',newCode:'Nouveau code',schedL:'Planning hebdomadaire (décochez les jours de repos)',sh1:'Service 1',sh2:'Service 2',sh2Hint:'Le service 2 est facultatif ; laissez-le vide pour un seul service.',copyDays:'Copier les horaires du premier jour travaillé sur tous les jours',from:'de',to:'à',work:'Travaille',
markOne:'Cochez au moins un jour',needName:'Entrez un nom',code4e:'Le code doit avoir 4 chiffres',codeUsed:'Ce code est déjà pris, choisissez-en un autre',fillDay:d=>'Complétez les horaires du '+d,added:(n,c)=>n+' ajouté – code '+c,saved:'Enregistré',
delStaff:n=>`Supprimer ${n} ? Ses anciens pointages restent dans les rapports.`,
mPrev:'← Mois précédent',mNext:'Mois suivant →',thDays:'Jours',thReg:'Normales',thOt:'Heures sup.',thLate:'Retard',thEarly:'Départ anticipé',thTotal:'Total',total:'Total',noShifts:'Aucun pointage',
copyRep:'Copier le rapport',copied:'Rapport copié',copyHere:'Copiez ici',closeB:'Fermer',details:'Détail des pointages',all:'Tous les employés',manualB:'+ Pointage manuel',
forgot:'Si quelqu’un a oublié de pointer sa sortie, touchez « Modifier » et entrez la bonne heure.',thNotes:'Remarques',thSig:'Signature',stillIn:'encore présent',earlyN:m=>'avance '+m+' min',outside:'Hors planning',edited:'modifié',nothing:'Rien pour l’instant',mU:' min',
repHead:(m,y)=>`Rapport de pointage ${m} ${y}`,repLine:(n,r,o,t)=>`${n} : ${r} normales + ${o} sup. = ${t} heures`,
manT:'Pointage manuel',eshT:'Modifier le pointage',date:'Date',inL:'Arrivée',outL:'Sortie (vide = encore présent)',needDI:'Entrez la date et l’heure d’arrivée',delSh:'Supprimer ce pointage ?',firstStaff:'Ajoutez d’abord un employé',deleted:'Employé supprimé',
setT:'Réglages',newAdm:'Nouveau code de gestion (4 chiffres)',noChange:'vide = inchangé',otMinL:'Minutes minimum avant de compter des heures sup.',linksT:'Les deux liens',
staffLinkP:'<b>Écran employés :</b> ouvrez-le sur une tablette ou un téléphone au restaurant. Chacun entre son code et signe.',admLinkP:'<b>Écran de gestion :</b> le même lien avec #admin à la fin, protégé par le code de gestion.',
bkT:'Sauvegarde',bkP:'Toutes les données sont sur cet appareil uniquement. Téléchargez une sauvegarde chaque semaine et gardez-la (e-mail ou Drive) pour la restaurer si l’appareil est perdu ou le navigateur effacé.',bkDl:'Télécharger une sauvegarde',bkUp:'Restaurer une sauvegarde',bkSure:'Les données actuelles seront remplacées par la sauvegarde. Continuer ?',bkOk:'Données restaurées',bkBad:'Ce fichier n’est pas une sauvegarde valide',bkDone:'Sauvegarde enregistrée',csvB:'Télécharger le rapport du mois (Excel)',instT:'Installer sur l’appareil',instP:'Ouvrez l’application dans le navigateur et touchez « Ajouter à l’écran d’accueil ». Elle s’ouvre alors comme une application, même hors connexion. Écran de gestion : touchez « Gestion » en bas de la page.',earlyL:'Compter l’arrivée en avance',earlyH:'Activé : en pointant avant le service, le temps en plus compte dès le pointage. Désactivé : compté à partir de l’heure prévue.',thEarlyIn:'Arrivée en avance',of:'sur',mWork:'Travaillé ce mois',mMiss:'Manquant ce mois',mOt:'En plus ce mois',stHere:'Présents',stSched:'Prévus aujourd’hui',stLate:'En retard aujourd’hui',stAbsent:'Pas arrivés',stMonthH:'Heures du mois',stMonthOt:'En plus ce mois',admApp:'Gestion du pointage',noServer:'Pas encore connecté au serveur : les données restent sur cet appareil.',fbErr:'Impossible de joindre le serveur. Vérifiez internet et rouvrez l’application.',offline:'Hors ligne · pointages gardés ici',offPend:'Hors ligne · pointages en attente d’envoi',syncing:'Envoi des pointages…',firstOnline:'La première fois, ouvrez l’application avec internet.',totMonth:'Total d’heures du mois',totWeek:'Cette semaine',totToday:'Aujourd’hui',hrs:'heures',totT:'Total d’heures par employé',codesNote:'Les codes sont un simple verrou du quotidien, pas une sécurité forte.',langNote:'L’application suit la langue de l’appareil (arabe, anglais, français). Vous pouvez la changer en bas de la page.',
codeIsStaff:'Ce code appartient à un employé, choisissez-en un autre',setSaved:'Réglages enregistrés',adm4:'Le code de gestion doit avoir 4 chiffres',
dbSlow:'Impossible de joindre les données pour l’instant… vérifiez la connexion.',dbErr:'Problème d’accès aux données. Fermez la page et rouvrez-la.',local:'Les données sont enregistrées sur cet appareil seulement. Ouvrez la page connecté à Claude pour les enregistrer et les voir sur tous les appareils.'}
};
let langPref='auto';try{langPref=localStorage.getItem('dawam-lang')||'auto'}catch(e){}
const detect=()=>{for(const l of (navigator.languages||[navigator.language||'en'])){const k=String(l).slice(0,2).toLowerCase();if(L[k])return k}return 'en'};
let lang,T;
function setLang(){lang=langPref!=='auto'&&L[langPref]?langPref:detect();T=L[lang];document.documentElement.lang=lang;document.documentElement.dir=T.dir;document.title=T.app}
setLang();

const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const hm=ms=>{const d=new Date(ms);return p2(d.getHours())+':'+p2(d.getMinutes())};
const dur=ms=>{const m=Math.max(0,Math.round(ms/60000)),h=Math.floor(m/60),n=p2(m%60);return lang==='ar'?h+' س '+n+' د':lang==='fr'?h+' h '+n:h+'h '+n+'m'};
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;const t=c.closest('table'),h=t&&t.tHead&&t.tHead.rows[0];c.dataset.l=h&&h.cells[i]?h.cells[i].textContent:''}}).observe(document.documentElement,{childList:true,subtree:true});
const mins=ms=>Math.round(Math.max(0,ms)/60000);
const dm=d=>{d=new Date(d);return d.getDate()+'/'+(d.getMonth()+1)};
const dateVal=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const at=(base,t)=>{const d=new Date(base);const [h,m]=t.split(':').map(Number);d.setHours(h,m,0,0);return d.getTime()};
const mk=(ds,ts)=>{const [y,m,d]=ds.split('-').map(Number),[h,mi]=ts.split(':').map(Number);return new Date(y,m-1,d,h,mi).getTime()};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const di=ms=>(new Date(ms).getDay()+6)%7;
const plusDays=(d,n)=>{d=new Date(d);d.setDate(d.getDate()+n);return d};
const weekStart=(off=0)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-di(d)+off*7);return d};
const monthStart=(off=0)=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()+off,1)};
const okImg=s=>typeof s==='string'&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);

let staff=[],shifts=[],settings={},store=null,ready=false,noteKey='';
let admin=false,adminOk=false,aTab=location.href.includes('?tab=staff')?'staff':'today',mOff=0,mFilter='';
let me=null,idle=null,staffTab='pointage';
let auditRows=[];
let inviteDB=null;
let auth=null, access=null, authReady=false, authBusy=false, authMessage='', stopping=null, generation=0, writes=0, filesReady=false;
const tr=(ar,fr,en)=>lang==='ar'?ar:lang==='fr'?fr:en;
const isAdmin=()=>access?.role==='admin';
const myStaff=()=>access?.staffId||'';
const ownWarning=()=>tr('راجع وقت الدوام الطويل مع الإدارة','Vérifiez ce service inhabituellement long avec la direction','Review this unusually long shift with management');
function longShift(sh){return (sh.out||Date.now())-sh.in>12*3600000}
function loginView(){
  if(!authReady)return '<div class="empty">'+T.loading+'</div>';
  if(access&&!filesReady)return '<div class="empty">'+(authMessage||T.loading)+'</div><button id="leaveAccount">'+tr('تسجيل الخروج','Déconnexion','Sign out')+'</button>';
  return `<div class="lock"><h2>${tr('دخول آمن','Connexion sécurisée','Secure sign-in')}</h2><p class="muted">${tr('استخدم حسابك الشخصي المخصص من الإدارة','Utilisez votre compte personnel attribué par la direction','Use your individual account assigned by management')}</p><form class="form" id="loginForm"><label>Email<input type="email" name="email" autocomplete="username" required></label><label>${tr('كلمة المرور','Mot de passe','Password')}<input type="password" name="password" autocomplete="current-password" required></label><button class="pri" ${authBusy?'disabled':''}>${tr('دخول','Connexion','Sign in')}</button></form><p role="status" class="lt">${esc(authMessage)}</p>${auth?.currentUser?'<button id="leaveAccount">'+tr('تسجيل الخروج','Déconnexion','Sign out')+'</button>':''}</div>`;
}
async function changeOwnPassword(user,current,next,confirm){
  if(!user||user!==auth?.currentUser||user.isAnonymous||!user.email)throw Error('account-unavailable');
  if(next!==confirm)throw Error('password-mismatch');
  if(next.length<8||next===current)throw Error('password-policy');
  await user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email,current));
  if(auth.currentUser?.uid!==user.uid)throw Error('account-unavailable');
  await user.updatePassword(next);
}
function passwordDialog(){
  const user=auth?.currentUser;if(!user||!access||!filesReady)return;
  modal(`<h3>${tr('تغيير كلمة السر','Modifier le mot de passe','Change password')}</h3>
    <p class="muted">${tr('أدخل كلمة السر الحالية ثم الجديدة. 8 أحرف على الأقل. قد تحتاج لتسجيل الدخول مجدداً على أجهزتك الأخرى.','Saisissez le mot de passe actuel puis le nouveau (8 caractères minimum). Une reconnexion peut être nécessaire sur vos autres appareils.','Enter your current and new password (at least 8 characters). Other devices may require signing in again.')}</p>
    <form class="form" id="passwordForm"><label>${tr('كلمة السر الحالية','Mot de passe actuel','Current password')}<input type="password" name="current" autocomplete="current-password" required></label>
    <label>${tr('كلمة السر الجديدة','Nouveau mot de passe','New password')}<input type="password" name="next" autocomplete="new-password" minlength="8" required></label>
    <label>${tr('تأكيد كلمة السر الجديدة','Confirmer le mot de passe','Confirm new password')}<input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>
    <p id="pwStatus" class="lt" role="status"></p><div class="row"><button id="pwSave" class="pri" type="submit">${T.save}</button><button type="button" id="pwCancel">${T.closeB}</button></div></form>`,b=>{
      const form=b.querySelector('form'),status=b.querySelector('#pwStatus'),button=b.querySelector('#pwSave');
      b.querySelector('#pwCancel').onclick=close;
      form.onsubmit=async e=>{e.preventDefault();if(button.disabled)return;button.disabled=true;status.textContent='';
        const fd=new FormData(form);
        try{await changeOwnPassword(user,String(fd.get('current')),String(fd.get('next')),String(fd.get('confirm')));form.reset();if(b.contains(form))close();toast(tr('تم تغيير كلمة السر','Mot de passe modifié','Password changed'))}
        catch(e){status.textContent=e.message==='password-mismatch'?tr('كلمتا السر غير متطابقتين','Les mots de passe ne correspondent pas','Passwords do not match'):e.message==='password-policy'||e.code==='auth/weak-password'||e.code==='auth/password-does-not-meet-requirements'?tr('اختر كلمة سر جديدة وقوية من 8 أحرف على الأقل','Choisissez un nouveau mot de passe fort, 8 caractères minimum','Choose a different strong password of at least 8 characters'):e.code==='auth/wrong-password'||e.code==='auth/invalid-credential'||e.code==='auth/invalid-login-credentials'?tr('كلمة السر الحالية غير صحيحة','Mot de passe actuel incorrect','Current password is incorrect'):tr('تعذر تغيير كلمة السر. تحقق من اتصالك وحسابك وحاول مجدداً.','Modification impossible. Vérifiez votre connexion et votre compte puis réessayez.','Password change failed. Check your connection and account, then retry.')}
        finally{button.disabled=false}
      };
    });
}
async function signOutAccount(){if(writes)return toast(tr('انتظر تأكيد الحفظ','Attendez la confirmation','Wait for the save confirmation'));await auth?.signOut();}
const st=id=>staff.find(s=>s.id===id);
const nameOf=id=>(st(id)||{}).name||T.deleted;
const openOf=id=>shifts.find(s=>s.staffId===id&&!s.out);
const otMin=()=>settings.otMin!==undefined&&settings.otMin!==''&&+settings.otMin>=0?+settings.otMin:15;

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3000)}
function note(k){noteKey=k;$('#note').textContent=k?T[k]:''}

/* ---------- rules ---------- */
const pairs=x=>x?[[x.s,x.e],[x.s2,x.e2]].filter(([a,b])=>a&&b):[];
const scheduledOnly=s=>s?.attendanceMode==='scheduled';
const jobTitle=s=>({head_chef:tr('شيف رئيسي','Chef de cuisine','Head chef'),sous_chef:tr('شيف ثانوي','Sous-chef de cuisine','Sous chef'),bar_chef:tr('شيف بار','Chef de bar','Bar chef')})[s?.jobRole]||'';
const sectionLabel=s=>s==='bar'?tr('البار','Bar','Bar'):s==='kitchen'?tr('المطبخ','Cuisine','Kitchen'):'';
function automaticState(s,now=Date.now()){const today=plannedSlots(s,now),prev=plannedSlots(s,plusDays(now,-1).getTime());const active=[...prev,...today].find(w=>w.S<=now&&now<w.E);return {active,done:today.some(w=>w.E<=now),today}}
const autoLabel=(s,now=Date.now())=>{const a=automaticState(s,now);return a.active?tr('وصل تلقائياً حسب الجدول','En service automatiquement (planning)','Automatically on shift (scheduled)'):a.done?tr('انتهت الوردية حسب الجدول','Service terminé selon planning','Scheduled shift ended'):tr('لم تبدأ الوردية','Service pas encore commencé','Shift not started')};
const statusLabel=s=>scheduledOnly(s)?tr('دوام مبرمج · بدون توقيع','Service planifié · sans signature','Scheduled shift · no signature'):tr('حضور فعلي','Pointage réel','Actual attendance');
function staffMeta(s){return [jobTitle(s),sectionLabel(s.section),statusLabel(s),s.accountStatus==='pending'?tr('الحساب ينتظر الإيميل','Compte en attente d’e-mail','Account awaiting email'):''].filter(Boolean).join(' · ')}
function plannedSlots(s,ms){const x=s?.sched?.[di(ms)]||{};return [[x.s,x.e,x.section||s.section],[x.s2,x.e2,x.section2||s.section]].filter(v=>v[0]&&v[1]).map(([a,b,sec])=>({a,b,sec,S:at(ms,a),E:at(ms,b)<=at(ms,a)?plusDays(at(ms,b),1).getTime():at(ms,b)}))}
function plannedDuration(s,a,b){let total=0;for(let d=new Date(a);d.getTime()<b;d=plusDays(d,1))for(const w of plannedSlots(s,d.getTime()))total+=Math.max(0,Math.min(w.E,b)-Math.max(w.S,a));return total}
function plannedText(s,ms){return plannedSlots(s,ms).map(w=>esc(w.a)+'–'+esc(w.b)+(w.sec?' ('+esc(sectionLabel(w.sec))+')':'')).join('<br>')}
function scheduledDashboard(s){
 const now=Date.now(),d0=new Date(new Date().setHours(0,0,0,0)),w=weekStart(),month=monthStart(),today=plannedSlots(s,now),active=automaticState(s,now).active;
 return `<section class="sec account-card"><h2>${tr('دوامك المبرمج','Votre service planifié','Your planned shift')}</h2><p class="muted">${esc(staffMeta(s))}</p><p class="warning">${tr('الجدول تلقائي، لا يحتاج توقيعاً، ولا يعتبر إثبات حضور فعلي.','Planning automatique, sans signature ; il ne constitue pas un pointage réel.','Automatic schedule, no signature; not proof of actual attendance.')}</p><h3>${tr('اليوم','Aujourd’hui','Today')}</h3><div class="num">${plannedText(s,now)||T.off}</div><p class="${active?'ot':'muted'}">${autoLabel(s,now)}${active?' · '+esc(sectionLabel(active.sec)):' '}</p><div class="stats"><div class="stat"><small>${tr('اليوم (مخطط)','Aujourd’hui (prévu)','Today (planned)')}</small><b>${dur(plannedDuration(s,d0.getTime(),plusDays(d0,1).getTime()))}</b></div><div class="stat"><small>${tr('الأسبوع (مخطط)','Semaine (prévu)','Week (planned)')}</small><b>${dur(plannedDuration(s,w.getTime(),plusDays(w,7).getTime()))}</b></div><div class="stat"><small>${tr('الشهر (مخطط)','Mois (prévu)','Month (planned)')}</small><b>${dur(plannedDuration(s,month.getTime(),monthStart(1).getTime()))}</b></div></div></section>`
}
function wins(s,ms){const x=s&&s.sched&&s.sched[di(ms)];return pairs(x).map(([a,b])=>{const S=at(ms,a);let E=at(ms,b);if(E<=S)E=plusDays(E,1).getTime();return{S,E}}).sort((p,q)=>p.S-q.S)}
const schedTxt=x=>pairs(x).map(([a,b])=>esc(a)+'–'+esc(b)).join(' + ');
const winTxt=W=>W.map(z=>hm(z.S)+'–'+hm(z.E)).join(' + ');
function calc(sh){
  const s=st(sh.staffId),end=sh.out||Date.now(),W=wins(s,sh.in),all=Math.max(0,end-sh.in);
  let reg=0,ot=0,late=0,early=0;
  W.forEach((w,i)=>{reg+=Math.max(0,Math.min(end,w.E)-Math.max(sh.in,w.S));
    if(sh.in>w.S&&sh.in<w.E)late+=sh.in-w.S;
    if(sh.out&&sh.out>w.S&&sh.out<w.E)early+=w.E-sh.out;
    if(sh.in<w.E&&end>w.E){const nx=W[i+1];ot+=Math.min(end,nx&&nx.S>w.E?nx.S:end)-w.E}});
  const first=W.find(w=>w.E>sh.in);let earlyIn=0;
  if(s&&s.earlyCount&&first&&sh.in<first.S){earlyIn=Math.max(0,Math.min(end,first.S)-sh.in);ot+=earlyIn}
  if(!W.length||(sh.out&&!reg&&!ot))ot=all;
  if(ot<otMin()*60000)ot=0;
  return{reg,ot,late,early,earlyIn,sc:W.length?W:null,cur:first||null};
}
function needBetween(s,a,b){let t=0;const now=b.getTime();for(let d=new Date(a);d<=b;d=plusDays(d,1))wins(s,d.getTime()).forEach(w=>{t+=Math.max(0,Math.min(w.E,now)-w.S)});return t}
function weekNeed(s){let t=0;for(let i=0;i<7;i++)pairs(s.sched&&s.sched[i]).forEach(([a,b])=>{let x=at(0,a),y=at(0,b);if(y<=x)y+=864e5;t+=y-x});return t}
function sum(list){return list.reduce((a,sh)=>{const c=calc(sh);a.reg+=c.reg;a.ot+=c.ot;a.late+=c.late;a.early+=c.early;return a},{reg:0,ot:0,late:0,early:0})}
const range=(id,a,b)=>shifts.filter(s=>(!id||s.staffId===id)&&s.in>=a&&s.in<b).sort((x,y)=>x.in-y.in);

/* ---------- storage ---------- */
const pend={shifts:false,staff:false};
function syncUI(){let e=document.getElementById('sync');if(!e){e=document.createElement('div');e.id='sync';e.className='chip';e.setAttribute('role','status');document.querySelector('.top .wrap').appendChild(e)}
  e.textContent=writes?T.syncing:!navigator.onLine?tr('غير متصل — الحفظ متوقف','Hors ligne — enregistrement indisponible','Offline — saving unavailable'):'';e.style.display=e.textContent?'':'none'}
window.addEventListener('online',syncUI);window.addEventListener('offline',syncUI);
function dbStore(db, role, staffId, actor, identityGeneration){
  let a=[],b=[],c={},cb;const seen=new Set(),subs=[];
  const valid=()=>generation===identityGeneration;
  const fire=k=>{if(!valid())return;seen.add(k);if(seen.size===3){filesReady=true;authMessage='';note('');cb(a,b,c)}};
  const err=()=>{if(!valid())return;filesReady=false;staff=[];shifts=[];settings={};authMessage=tr('تعذر فتح البيانات. تحقق من الصلاحيات والاتصال.','Accès aux données impossible. Vérifiez les droits et la connexion.','Could not load data. Check access and connection.');render()};
  const adminMode=role==='admin'&&MODE==='admin';
  return{
    start(f){cb=f;
      const staffRef=adminMode?db.collection(COL('staff')):db.collection(COL('staff')).doc(staffId);
      subs.push(staffRef.onSnapshot({includeMetadataChanges:true},q=>{if(q.metadata.fromCache)return;a=adminMode?q.docs.map(d=>({...d.data(),id:d.id})):(q.exists?[{...q.data(),id:q.id}]:[]);fire('staff')},err));
      const shiftsRef=adminMode?db.collection(COL('shifts')):db.collection(COL('shifts')).where('staffId','==',staffId);
      subs.push(shiftsRef.onSnapshot({includeMetadataChanges:true},q=>{if(q.metadata.fromCache)return;b=q.docs.map(d=>({...d.data(),id:d.id}));fire('shifts')},err));
      if(adminMode)subs.push(db.collection(COL('audit')).onSnapshot({includeMetadataChanges:true},q=>{if(!valid()||q.metadata.fromCache)return;auditRows=q.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.at?.toMillis?.()??0)-(a.at?.toMillis?.()??0));if(filesReady&&aTab==='audit'&&!modOn())render()},()=>{auditRows=[]}));
      subs.push(db.doc(COL('settings')+'/'+(adminMode?'main':'staff')).onSnapshot({includeMetadataChanges:true},d=>{if(d.metadata.fromCache)return;c=d.exists?d.data():{};fire('settings')},err));
      return ()=>subs.splice(0).forEach(un=>un());
    },
    async put(k,id,o){
      if(!valid()||!filesReady||!navigator.onLine)throw Error('offline');
      const r=db.collection(COL(k)).doc(id);
      writes++;syncUI();
      try{
        if(k==='settings'&&adminMode){const batch=db.batch();batch.set(r,o);batch.set(db.doc(COL('settings')+'/staff'),{otMin:o.otMin??15});await batch.commit()}
        else if(k==='shifts'&&adminMode){await db.runTransaction(async tx=>{const before=await tx.get(r);if(before.exists){const old=before.data();tx.set(db.collection(COL('audit')).doc(),{shiftId:id,action:'edit',actor,at:firebase.firestore.FieldValue.serverTimestamp(),before:{staffId:old.staffId,in:old.in,out:old.out??null},after:{staffId:o.staffId,in:o.in,out:o.out??null}})}else{tx.set(db.collection(COL('audit')).doc(),{shiftId:id,action:'create',actor,at:firebase.firestore.FieldValue.serverTimestamp(),after:{staffId:o.staffId,in:o.in,out:o.out??null}})}tx.set(r,o)})}
        else await r.set(o)
      }finally{writes--;syncUI()}
    },
    async del(k,id){
      if(!valid()||!filesReady||!navigator.onLine||!adminMode)throw Error('offline');
      writes++;syncUI();try{
      const r=db.collection(COL(k)).doc(id);
      if(k==='shifts')await db.runTransaction(async tx=>{const old=await tx.get(r);if(!old.exists)return;const d=old.data();tx.set(db.collection(COL('audit')).doc(),{shiftId:id,action:'delete',actor,at:firebase.firestore.FieldValue.serverTimestamp(),before:{staffId:d.staffId,in:d.in,out:d.out??null}});tx.delete(r)});
      else await r.delete()
      }finally{writes--;syncUI()}
    }
  };
}
async function save(c,id,o){try{const {id:_,...rest}=o;await store.put(c,id,rest);return true}catch(e){toast(e&&(e.code==='permission-denied'||e.code==='invalid_argument')?T.ePerm:T.eSave);return false}}
async function remove(c,id){try{await store.del(c,id);return true}catch(e){toast(T.eDel);return false}}

/* ---------- modals ---------- */
const modOn=()=>$('#mod').classList.contains('on');
function modal(html,bind){$('#box').innerHTML=html;$('#mod').classList.add('on');bind&&bind($('#box'))}
function close(){$('#mod').classList.remove('on');$('#box').innerHTML='';render()}
$('#mod').addEventListener('click',e=>{if(e.target.id==='mod')close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modOn())close()});
function confirmBox(text,yes){modal(`<h3>${T.sure}</h3><p></p><div class="row"><button class="pri" id="y">${T.yes}</button><button id="n">${T.no}</button></div>`,b=>{b.querySelector('p').textContent=text;b.querySelector('#y').onclick=()=>{close();yes()};b.querySelector('#n').onclick=close})}
function padHTML(){return `<div class="dots">${'<i></i>'.repeat(4)}</div><div class="err" id="er"></div><div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-k="${n}">${n}</button>`).join('')}<button data-k="x" aria-label="${T.del1}">⌫</button><button data-k="0">0</button><button data-k="c">${T.clr}</button></div>`}
function bindPad(root,check){
  let v='';const dots=[...root.querySelectorAll('.dots i')],er=root.querySelector('#er');
  const draw=()=>dots.forEach((d,i)=>d.classList.toggle('f',i<v.length));
  root.querySelector('.pad').onclick=e=>{const k=e.target.dataset.k;if(!k)return;
    if(k==='c')v='';else if(k==='x')v=v.slice(0,-1);else if(v.length<4)v+=k;
    er.textContent='';draw();
    if(v.length===4){if(!check(v)){v='';draw();er.textContent=T.wrong}}};
}
function signPad(title,sub,done){
  modal(`<h3></h3><p class="muted"></p><canvas class="pad2" id="sg"></canvas><div class="row"><button class="pri" id="ok">${T.signOk}</button><button id="cl">${T.clr}</button><button id="cn">${T.cancel}</button></div>`,b=>{
    b.querySelector('h3').textContent=title;b.querySelector('p').textContent=sub+' · '+T.signHint;
    const c=b.querySelector('#sg'),r=devicePixelRatio||1;c.width=c.clientWidth*r;c.height=c.clientHeight*r;
    const x=c.getContext('2d');x.lineWidth=2.6*r;x.lineCap=x.lineJoin='round';x.strokeStyle='#111';
    let on=false,pts=0;const P=e=>{const q=c.getBoundingClientRect();return[(e.clientX-q.left)*r,(e.clientY-q.top)*r]};
    c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...P(e))};
    c.onpointermove=e=>{if(!on)return;x.lineTo(...P(e));x.stroke();pts++};
    c.onpointerup=c.onpointercancel=()=>on=false;
    b.querySelector('#cl').onclick=()=>{x.clearRect(0,0,c.width,c.height);pts=0};
    b.querySelector('#cn').onclick=close;
    b.querySelector('#ok').onclick=()=>{if(pts<8)return toast(T.mustSign);
      const o=document.createElement('canvas');o.width=320;o.height=Math.round(320*c.height/c.width);
      const y=o.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,o.width,o.height);y.drawImage(c,0,0,o.width,o.height);
      const btn=b.querySelector('#ok');btn.disabled=true;Promise.resolve(done(o.toDataURL('image/jpeg',.7))).finally(()=>{btn.disabled=false})};
  });
}
function showSig(src,cap){if(!okImg(src))return;modal(`<h3></h3><img alt="${T.sigAlt}" style="width:100%;background:#fff;border-radius:10px;border:1px solid var(--line)"><div class="row" style="margin-top:10px"><button id="n">${T.closeB}</button></div>`,b=>{b.querySelector('h3').textContent=cap;b.querySelector('img').src=src;b.querySelector('#n').onclick=close})}

/* ---------- clock ---------- */
function elapsed(ms){const n=Math.max(0,Math.floor(ms/1000));return p2(Math.floor(n/3600))+':'+p2(Math.floor(n/60)%60)+':'+p2(n%60)}
function shortDur(ms){const n=Math.max(0,Math.round(ms/60000));return p2(Math.floor(n/60))+':'+p2(n%60)}
function tick(){const d=new Date();$('#clock').textContent=hm(d);$('#today').textContent=T.days[d.getDay()]+' '+d.getDate()+' '+T.months[d.getMonth()]+' '+d.getFullYear();const t=$('#elapsed');if(t)t.textContent=t.dataset?.since?elapsed(Date.now()-Number(t.dataset.since)):hm(d)}
function navIcon(kind){const paths={pointage:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',history:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',account:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'};return '<svg class="line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>'}
function staffNav(){return '<nav class="staff-nav" aria-label="'+tr('التنقل','Navigation','Navigation')+'">'+[['pointage',tr('الدوام','Pointage','Attendance')],['history',tr('السجل','Historique','History')],['account',tr('حسابي','Compte','Account')]].map(([k,label])=>'<button type="button" data-stab="'+k+'" aria-current="'+(staffTab===k?'page':'false')+'">'+navIcon(k)+'<span>'+label+'</span></button>').join('')+'</nav>'}
tick();setInterval(tick,1000);
setInterval(()=>{if(!modOn()&&ready&&!writes)render()},30000);

/* ---------- staff (kiosk) ---------- */
function bump(){clearTimeout(idle)}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,bump));
function lockView(){
  if(!ready)return `<div class="empty">${T.loading}</div>`;
  if(!staff.length)return `<div class="empty"><h2>${T.noStaffT}</h2><p>${T.noStaffP}</p></div>`;
  return `<div class="lock"><h2>${T.enter}</h2><p class="muted">${T.codeHint}</p>${padHTML()}</div>`;
}
function meView(){
  const s=st(me);if(!s)return '<p>'+tr('ملف الموظف غير موجود','Profil salarié introuvable','Employee profile not found')+'</p><button id="leaveAccount">'+tr('خروج','Déconnexion','Sign out')+'</button>'
  const now=Date.now(),op=openOf(s.id),W=wins(s,now);
  const ws=weekStart(),we=plusDays(ws,7),wk=sum(range(s.id,ws.getTime(),we.getTime()));
  const need=weekNeed(s),mo=sum(range(s.id,monthStart().getTime(),monthStart(1).getTime())),mNeed=needBetween(s,monthStart(),new Date()),d0=new Date(new Date().setHours(0,0,0,0)),td=sum(range(s.id,d0.getTime(),plusDays(d0,1).getTime()));
  const N=t=>`<span class="num">${t}</span>`;
  const line=W.length?T.schedToday+N(winTxt(W)):T.noSchedToday;
  let stat=T.outSt;
  if(op){const c=calc(op);stat=T.inSince(N(hm(op.in)))+(c.cur&&op.in<c.cur.S&&!s.earlyCount?T.countedFrom(N(hm(c.cur.S))):'')+(c.late?` · <span class="lt">${T.late(mins(c.late))}</span>`:'')+(c.cur?'<br>'+T.mustLeave(N(hm(c.cur.E))):'')}
  const days=[...Array(7)].map((_,i)=>{const d=plusDays(ws,i),x=s.sched&&s.sched[i],list=range(s.id,d.getTime(),plusDays(d,1).getTime());
    const c=sum(list);return `<tr><td>${T.wd[i]} <span class="muted num">${dm(d)}</span></td><td class="num">${schedTxt(x)||`<span class="muted">${T.off}</span>`}</td><td class="num">${list.map(sh=>hm(sh.in)+' – '+(sh.out?hm(sh.out):T.now)).join('<br>')||'–'}</td><td class="n num">${list.length?dur(c.reg):'–'}</td><td class="n num ${c.ot?'ot':''}">${c.ot?'+'+dur(c.ot):'–'}</td></tr>`}).join('');
  const current=op?calc(op).cur:null;
  const auto=scheduledOnly(s)&&automaticState(s,now).active;const date=new Date(now),dateText=T.days[date.getDay()]+'، '+date.getDate()+' '+T.months[date.getMonth()];
  const highlights=`<div class="staff-metrics">${[[tr('اليوم','Aujourd’hui','Today'),td.reg+td.ot,'pointage'],[tr('الأسبوع','Semaine','Week'),wk.reg+wk.ot,'calendar'],[tr('الشهر','Mois','Month'),mo.reg+mo.ot,'calendar']].map(([label,value,icon])=>`<div class="metric-card"><span>${navIcon(icon)}${label}</span><b class="num" dir="ltr">${shortDur(value)}</b></div>`).join('')}</div>`;
  const history=`<div class="sec staff-history"><h2>${T.weekT}</h2><table class="stack"><thead><tr><th>${T.thDay}</th><th>${T.thSched}</th><th>${T.thInOut}</th><th class="n">${T.thCounted}</th><th class="n">${T.thExtra}</th></tr></thead><tbody>${days}</tbody></table><div class="stats"><div class="stat"><small>${T.sLeft}</small><b class="num lt">${dur(Math.max(0,need-wk.reg))}</b></div><div class="stat"><small>${T.sOt}</small><b class="num ot">${dur(wk.ot)}</b></div></div><p class="muted">${T.rules(otMin(),s.earlyCount)}</p>
  <h2>${tr('سجل الشهر الحالي','Historique du mois','Current month history')}</h2><div class="month-history">${range(s.id,monthStart().getTime(),monthStart(1).getTime()).slice().reverse().map(sh=>`<article><div><b>${esc(dateVal(sh.in))}</b><small class="muted" dir="ltr">${hm(sh.in)} – ${sh.out?hm(sh.out):T.stillIn}</small></div><b class="num">${dur(calc(sh).reg+calc(sh).ot)}</b></article>`).join('')||'<p class="muted">'+T.noShifts+'</p>'}</div></div>`;
  const account=`<section class="sec account-card"><h2>${tr('حسابي','Mon compte','My account')}</h2><p><b>${esc(s.name)}</b></p><p class="muted">${esc(staffMeta(s))}</p><p class="muted" dir="ltr">${esc(auth?.currentUser?.email||'')}</p><p>${tr('يبقى الحساب مفتوحاً على هذا الجهاز حتى تسجّل الخروج.','Votre compte reste connecté sur cet appareil jusqu’à la déconnexion.','Your account stays signed in on this device until you sign out.')}</p><div class="row"><button class="pri" id="changePassword">${tr('تغيير كلمة السر','Modifier le mot de passe','Change password')}</button><button id="out">${tr('تسجيل الخروج من الحساب','Déconnexion du compte','Sign out of account')}</button></div></section>`;
  return `<div class="staff-home"><div class="greeting"><div><h2>${esc(T.hello(s.name))}</h2><p>${esc(dateText)}</p></div><span class="presence ${op||auto?'active':''}"><i></i>${scheduledOnly(s)?autoLabel(s,now):op?tr('على رأس العمل','En service','On shift'):tr('خارج الدوام','Hors service','Off shift')}</span></div>
    ${staffTab==='account'?account:scheduledOnly(s)?scheduledDashboard(s)+(staffTab==='history'?history:''):staffTab==='history'?highlights+history:`<section class="elapsed-card" aria-label="${tr('الدوام الحالي','Service actuel','Current shift')}"><small>${op?tr('مدة الدوام الحالي','Durée du service actuel','Current shift duration'):tr('الوقت الآن','Heure actuelle','Current time')}</small><b class="elapsed num" dir="ltr" id="elapsed" ${op?'data-since="'+op.in+'"':''}>${op?elapsed(now-op.in):hm(now)}</b><span>${op?tr('دخول','Entrée','Clock in')+' '+hm(op.in):tr('جاهز لتسجيل الدخول','Prêt à pointer','Ready to clock in')}</span></section>
    <button class="punch-action pri go ${op?'checkout':'checkin'}" id="punch" ${writes?'disabled':''}>${op?T.btnOut:T.btnIn}${navIcon('arrow')}</button>
    ${op&&longShift(op)?'<p class="warning" role="alert">'+ownWarning()+'</p>':op&&cEndWarning(op)?'<p class="warning" role="status">'+cEndWarning(op)+'</p>':''}
    <div class="schedule-card">${navIcon('calendar')}<span>${current?tr('نهاية الدوام','Fin du service','Shift ends')+' '+hm(current.E):line}</span></div>
    <div class="shift-note muted">${stat}</div>
    ${highlights}
    <button class="history-link" data-stab="history">${tr('عرض سجل الساعات','Voir l’historique des heures','View hours history')}${navIcon('arrow')}</button>`}
    ${staffNav()}</div>`;

}
function cEndWarning(sh){const c=calc(sh),now=Date.now();if(!c.cur)return '';if(now>=c.cur.E)return tr('انتهى الوقت المقرر، لا تنس تسجيل الخروج','Fin prévue dépassée : pensez à pointer la sortie','Scheduled end passed — remember to clock out');if(c.cur.E-now<=15*60000)return tr('باقي أقل من 15 دقيقة على نهاية الدوام','Fin du service dans moins de 15 minutes','Shift ends in less than 15 minutes');return ''}
function punch(){
  const s=st(me);if(!s||writes||!filesReady||scheduledOnly(s))return;const op=openOf(s.id);
  if(op&&longShift(op)&&!window.confirm(ownWarning()+' · '+dur(Date.now()-op.in)))return;
  signPad(s.name,op?T.signOut(hm(Date.now())):T.signIn(hm(Date.now())),async sig=>{
    const now=Date.now();let ok;
    if(op){ok=await save('shifts',op.id,{...op,out:now,sigOut:sig});if(ok){const c=calc({...op,out:now});toast(T.tOut(dur(c.reg),c.ot?dur(c.ot):'',c.early?mins(c.early):0))}}
    else{ok=await save('shifts',uid(),{staffId:s.id,in:now,out:null,sigIn:sig,sigOut:''});if(ok){const c=calc({staffId:s.id,in:now,out:null});toast(T.tIn(s.name,hm(now),c.late?mins(c.late):0))}}
    if(ok)close();
  });
}

/* ---------- admin ---------- */
function adminGate(){
  if(!ready)return `<div class="empty">${T.loading}</div>`;
  if(!settings.adminPin)return `<div class="lock"><h2>${T.firstT}</h2><p class="muted">${T.firstP}</p><form id="setpin" class="form"><input id="np" inputmode="numeric" maxlength="4" pattern="\\d{4}" required placeholder="${T.eg}"><button class="pri">${T.save}</button></form></div>`;
  return `<div class="lock"><h2>${T.admCode}</h2>${padHTML()}</div>`;
}
function adminView(){
  const tabs=[['today',T.tToday],['staff',T.tStaff],['month',T.tMonth],['audit',tr('سجل التعديلات','Historique','Audit log')],['set',T.tSet]];
  return `<div class="row sp" style="margin-bottom:12px"><span class="muted">${T.admUi}</span><button class="small" id="alock">${T.lockAdm}</button></div>
  <div class="tabs" role="tablist">${tabs.map(([k,v])=>`<button role="tab" data-at="${k}" aria-selected="${aTab===k}">${v}</button>`).join('')}</div>`+
  (aTab==='today'?todayView():aTab==='staff'?staffView():aTab==='month'?monthView():aTab==='audit'?auditView():setView());
}
function auditView(){
  const span=x=>x?esc(nameOf(x.staffId))+' · '+esc(dateVal(x.in))+' · '+esc(hm(x.in))+' – '+(x.out?esc(hm(x.out)):T.stillIn):'—';
  return '<h2>'+tr('سجل التعديلات اليدوية','Historique des modifications','Manual changes')+'</h2><p class="muted">'+tr('سجل غير قابل للتعديل من وقت تفعيل النسخة الجديدة.','Historique non modifiable depuis l’activation de cette version.','Immutable log from activation of this version.')+'</p><div class="scroll"><table><thead><tr><th>'+T.date+'</th><th>'+tr('الإجراء','Action','Action')+'</th><th>'+tr('قبل','Avant','Before')+'</th><th>'+tr('بعد','Après','After')+'</th></tr></thead><tbody>'+auditRows.map(r=>'<tr><td>'+esc(r.at?.toDate?.().toLocaleString(lang)||'—')+'</td><td>'+esc(({create:tr('إضافة','Création','Created'),edit:tr('تعديل','Modification','Edited'),delete:tr('حذف','Suppression','Deleted')})[r.action]||r.action)+'</td><td>'+span(r.before)+'</td><td>'+span(r.after)+'</td></tr>').join('')+'</tbody></table></div>'
}
function flags(sh){const k=calc(sh);return (longShift(sh)?'<span class="lt">'+ownWarning()+'</span> ':'')+(k.late?`<span class="lt">${T.lateS(mins(k.late))}</span> `:'')+(k.early?`<span class="lt">${T.earlyS(mins(k.early))}</span> `:'')+(k.ot?`<span class="ot">${T.otS(dur(k.ot))}</span>`:'')}
function todayView(){
  const d0=new Date();d0.setHours(0,0,0,0);const a=d0.getTime(),b=plusDays(d0,1).getTime();
  if(!staff.length)return `<div class="empty"><h2>${T.startT}</h2><button class="pri" data-at="staff">${T.addStaff}</button></div>`;
  const nowT=Date.now(),here=staff.filter(s=>openOf(s.id)||(scheduledOnly(s)&&automaticState(s,nowT).active)).length,sch=staff.filter(s=>wins(s,nowT).length);
  const todayL=range('',a,b),lateN=new Set(todayL.filter(sh=>calc(sh).late>0).map(sh=>sh.staffId)).size;
  const absN=sch.filter(s=>!scheduledOnly(s)&&!todayL.some(sh=>sh.staffId===s.id)&&wins(s,nowT)[0].S<nowT).length;
  const ms=sum(range('',monthStart().getTime(),monthStart(1).getTime()));
  const box=(l,v,c)=>`<div class="stat"><small>${l}</small><b class="num ${c||''}">${v}</b></div>`;
  return `<div class="stats" style="margin-top:0;margin-bottom:24px">${box(T.stHere,here,'ot')}${box(T.stSched,sch.length)}${box(T.stLate,lateN,lateN?'lt':'')}${box(T.stAbsent,absN,absN?'lt':'')}</div>
  <h2>${tr('الساعات الفعلية','Heures pointées','Actual clocked hours')}</h2><table class="stack" style="margin-bottom:28px"><thead><tr><th>${T.thStaff}</th><th class="n">${T.totToday}</th><th class="n">${T.totWeek}</th><th class="n">${T.totMonth}</th></tr></thead><tbody>
  ${[...staff].sort((x,y)=>x.name.localeCompare(y.name,lang)).map(s=>{const t=(p,q)=>{const c=sum(range(s.id,p,q));return dur(c.reg+c.ot)};const w=weekStart();return `<tr><td><b>${esc(s.name)}</b></td><td class="n num">${t(a,b)}</td><td class="n num">${t(w.getTime(),plusDays(w,7).getTime())}</td><td class="n num"><b>${t(monthStart().getTime(),monthStart(1).getTime())}</b></td></tr>`}).join('')}
  <tr><td><b>${T.total}</b></td><td></td><td></td><td class="n num"><b>${dur(ms.reg+ms.ot)}</b></td></tr></tbody></table>
  <h2>${tr('الدوامات المبرمجة','Services planifiés','Planned shifts')}</h2>${staff.filter(scheduledOnly).map(s=>scheduledDashboard(s)).join('')}<h2>${T.todayT}</h2><table class="stack"><thead><tr><th>${T.thStaff}</th><th>${T.thSched}</th><th>${T.thStatus}</th><th>${T.thInOut}</th><th class="n">${T.thCounted}</th></tr></thead><tbody>
  ${[...staff].sort((x,y)=>x.name.localeCompare(y.name,lang)).map(s=>{const W=wins(s,Date.now()),list=range(s.id,a,b),op=openOf(s.id),c=sum(list);
    const state=scheduledOnly(s)?`<span class="${automaticState(s,nowT).active?'ot':'muted'}">${autoLabel(s,nowT)}</span>`:op?`<span class="ot">${T.stIn}</span>`:list.length?T.stDone:(W.length&&Date.now()>W[0].S?`<span class="lt">${T.stAbsent}</span>`:`<span class="muted">${T.stNot}</span>`);
    return `<tr><td><b>${esc(s.name)}</b><small class="muted" style="display:block">${esc(staffMeta(s))}</small></td><td class="num">${W.length?plannedText(s,nowT):`<span class="muted">${T.off}</span>`}</td><td>${state} ${list.map(flags).join(' ')}</td><td class="num">${scheduledOnly(s)?plannedSlots(s,nowT).filter(w=>w.S<=nowT).map(w=>hm(w.S)+' – '+(w.E<=nowT?hm(w.E):T.now)+' ('+tr('تلقائي','auto','auto')+')').join('<br>')||'–':list.map(sh=>hm(sh.in)+' – '+(sh.out?hm(sh.out):T.now)).join('<br>')||'–'}</td><td class="n num">${list.length?dur(c.reg+c.ot):'–'}</td></tr>`}).join('')}
  </tbody></table>`;
}
function staffView(){
  return `<div class="row sp"><h2 style="margin:0">${T.staffT(staff.length)}</h2><button class="pri" id="addS">${T.newStaff}</button></div>
  <table class="stack" style="margin-top:12px"><thead><tr><th>${T.thName}</th><th>${T.thSched}</th><th class="n">${T.thWeekH}</th><th>${T.thEarlyIn}</th><th></th></tr></thead><tbody>
  ${staff.map(s=>`<tr><td><b>${esc(s.name)}</b><small class="muted" style="display:block">${esc(staffMeta(s))}</small></td><td>${[0,1,2,3,4,5,6].filter(i=>pairs(s.sched&&s.sched[i]).length).map(i=>T.wd[i]+' <span class="num">'+schedTxt(s.sched[i])+'</span>'+(s.sched[i].section||s.sched[i].section2?' <small>'+esc([sectionLabel(s.sched[i].section||s.section),sectionLabel(s.sched[i].section2)].filter(Boolean).join(' / '))+'</small>':'')).join(lang==='ar'?'، ':', ')||`<span class="muted">${T.noSched}</span>`}</td><td class="n num">${dur(weekNeed(s))}</td><td>${s.earlyCount?T.yes:T.no}</td><td><div class="row"><button class="small" data-se="${esc(s.id)}">${T.edit}</button><button class="small danger" data-sd="${esc(s.id)}">${T.del}</button></div></td></tr>`).join('')||`<tr><td class="muted">${T.nobody}</td></tr>`}
  </tbody></table>`;
}
function newCode(){let c;do{c=String(Math.floor(1000+Math.random()*9000))}while(staff.some(s=>s.code===c)||c===settings.adminPin);return c}
function editStaff(s){
  const n=!s;s=s||{name:'',sched:{}};const ownerCanInvite=auth?.currentUser?.uid===OWNER&&s.id!==myStaff();
  modal(`<h3>${n?T.nsT:T.esT}</h3><div style="display:grid;gap:10px;margin-top:10px">
    <label>${T.thName}<input id="xn" maxlength="40"></label>
    ${ownerCanInvite?`<label>${tr('البريد الإلكتروني','Adresse e-mail','Email address')}<input id="xiemail" type="email" autocomplete="off" ${s.accountUid?'readonly':''}></label>
    <label>${tr('الوظيفة','Poste','Job')}<select id="xjob"><option value="employee">${tr('موظف','Employé','Employee')}</option><option value="head_chef">${tr('شيف رئيسي','Chef de cuisine','Head chef')}</option><option value="sous_chef">${tr('شيف ثانوي','Second de cuisine','Sous chef')}</option><option value="bar_chef">${tr('شيف بار','Chef de bar','Bar chef')}</option></select></label>
    <label>${tr('القسم','Section','Section')}<select id="xsection"><option value="kitchen">${tr('مطبخ','Cuisine','Kitchen')}</option><option value="bar">${tr('بار','Bar','Bar')}</option></select></label>
    <label>${tr('صلاحية الدوام','Droits pointage','Attendance access')}<select id="xattrole"><option value="staff">${tr('موظف','Employé','Employee')}</option><option value="admin">${tr('إدارة الدوام','Direction du pointage','Attendance manager')}</option></select></label>
    <label>${tr('صلاحية المخزون','Droits stock','Stock access')}<select id="xstockrole"><option value="none">${tr('بدون','Aucun','None')}</option><option value="staff">${tr('موظف','Employé','Employee')}</option><option value="manager">${tr('إدارة المطعم والموظفين','Gestion du restaurant et employé','Restaurant management and employee')}</option></select></label>
    <label>${tr('المطعم','Restaurant','Restaurant')}<select id="xrest"><option value="">${tr('اختر المطعم','Choisir le restaurant','Choose restaurant')}</option></select></label>
    <p class="muted">${tr('الصلاحيات داخل التطبيق فقط، ولا تمنح وصولاً إلى البرمجة. الدعوة تطلب تعيين كلمة المرور.','Droits applicatifs uniquement, aucun accès au code. L’invitation permet de définir un mot de passe.','Application access only, never source-code access. The invitation lets the employee set their own password.')}</p>`:''}


    <label class="dh" style="font-size:15px;font-weight:600"><input type="checkbox" id="xe" ${s.earlyCount?'checked':''}> ${T.earlyL}</label>
    <p class="muted" style="margin:0">${T.earlyH}</p>
    <label>${T.schedL}</label>
    <div style="display:grid;gap:8px">${T.wd.map((w,i)=>{const x=(s.sched||{})[i]||{};return `<div class="day"><label class="dh"><input type="checkbox" data-on="${i}" ${x.s?'checked':''}> ${w}</label>
      <div class="sh"><span>${T.sh1}</span><input type="time" data-s="${i}" value="${esc(x.s||'10:00')}" aria-label="${w} ${T.sh1} ${T.from}"><input type="time" data-e="${i}" value="${esc(x.e||'14:00')}" aria-label="${w} ${T.sh1} ${T.to}"></div>
      <div class="sh"><span>${T.sh2}</span><input type="time" data-s2="${i}" value="${esc(x.s2||'')}" aria-label="${w} ${T.sh2} ${T.from}"><input type="time" data-e2="${i}" value="${esc(x.e2||'')}" aria-label="${w} ${T.sh2} ${T.to}"></div></div>`}).join('')}</div>
    <p class="muted" style="margin:0">${T.sh2Hint}</p>
    <button class="small" id="cp" type="button">${T.copyDays}</button>
    <div class="row"><button class="pri" id="ok">${T.save}</button>${ownerCanInvite?`<button id="inviteSend" ${!INVITATIONS_READY?'disabled':''}>${tr('إرسال الدعوة','Envoyer l’invitation','Send invitation')}</button>`:''}<button id="cn">${T.cancel}</button></div>${ownerCanInvite&&!INVITATIONS_READY?`<p class="muted">${tr('الدعوات غير مفعّلة بعد','Invitations pas encore activées','Invitations not yet enabled')}</p>`:''}</div>`,b=>{
    const q=k=>b.querySelector(k);
    q('#xn').value=s.name;
    if(ownerCanInvite){q('#xiemail').value=s.email||'';q('#xjob').value=s.jobRole||'employee';q('#xsection').value=s.section||'kitchen';q('#xattrole').value=s.inviteAttendanceRole||'staff';q('#xstockrole').value=s.inviteStockRole||'none';
      if(inviteDB)inviteDB.collection('restaurants').where('ownerUid','==',OWNER).get({source:'server'}).then(x=>{const sel=q('#xrest');if(!sel)return;for(const doc of x.docs){const o=document.createElement('option');o.value=doc.id;o.textContent=doc.data().name||doc.id;sel.appendChild(o)}if(x.docs.length===1)sel.value=x.docs[0].id;if(s.inviteRestaurantId)sel.value=s.inviteRestaurantId}).catch(()=>{});
    }
    q('#cn').onclick=close;
    q('#cp').onclick=()=>{const f=[0,1,2,3,4,5,6].find(i=>q(`[data-on="${i}"]`).checked);if(f===undefined)return toast(T.markOne);
      const K=['s','e','s2','e2'],V=K.map(k=>q(`[data-${k}="${f}"]`).value);
      for(let i=0;i<7;i++){if(q(`[data-on="${i}"]`).checked)K.forEach((k,j)=>q(`[data-${k}="${i}"]`).value=V[j])}};
    const saveProfile=async(send=false)=>{const nm=q('#xn').value.trim();
      if(!nm)return toast(T.needName);
      const sched={};for(let i=0;i<7;i++){if(q(`[data-on="${i}"]`).checked){const S=q(`[data-s="${i}"]`).value,E=q(`[data-e="${i}"]`).value,S2=q(`[data-s2="${i}"]`).value,E2=q(`[data-e2="${i}"]`).value;if(!S||!E||(!!S2!==!!E2))return toast(T.fillDay(T.wd[i]));const prev=s.sched?.[i]||{};sched[i]={s:S,e:E};if(prev.section)sched[i].section=prev.section;if(S2){Object.assign(sched[i],{s2:S2,e2:E2});if(prev.section2)sched[i].section2=prev.section2}}}
      const staffId=n?uid():s.id;const next={...s,name:nm,sched,earlyCount:q('#xe').checked};
      if(ownerCanInvite){next.jobRole=q('#xjob').value;next.section=q('#xsection').value;}
      if(!send){if(await save('staff',staffId,next)){toast(T.saved);close()}return}
      if(!INVITATIONS_READY||!ownerCanInvite||!inviteDB||auth?.currentUser?.uid!==OWNER)return;
      const p={name:nm,email:q('#xiemail').value,staffId,jobRole:next.jobRole,section:next.section,attendanceRole:q('#xattrole').value,stockRole:q('#xstockrole').value,restaurantId:q('#xrest').value,profile:next};
      try{validateInvitation(p)}catch(e){return toast(tr('راجع الاسم والبريد والوظيفة والمطعم','Vérifiez les champs et le restaurant','Check the fields and restaurant'))}
      if(!window.confirm(tr('إرسال دعوة لهذا البريد بالصلاحيات المختارة؟','Envoyer l’invitation à cette adresse avec les droits choisis ?','Send the invitation to this address with the selected permissions?')+'\n'+p.email+'\n'+p.attendanceRole+' / '+p.stockRole))return;
      q('#inviteSend').disabled=true;q('#ok').disabled=true;
      try{
        const result=await inviteEmployee(p,{ownerAuth:auth,crypto:window.crypto,readProfile:async id=>{const d=await inviteDB.collection('dawam_staff').doc(id).get({source:'server'});return d.data()},ownsRestaurant:async(id,owner)=>(await inviteDB.collection('restaurants').doc(id).get({source:'server'})).data()?.ownerUid===owner,
          newIsolatedAuth:async()=>{const app=firebase.initializeApp(window.FIREBASE_CONFIG,'dawam-invite-'+Date.now());const a=app.auth();await a.setPersistence(firebase.auth.Auth.Persistence.NONE);return{auth:a,dispose:()=>app.delete()}},
          commit:async(v,u)=>{const b=inviteDB.batch();const {id,...safe}=v.profile;b.set(inviteDB.collection('dawam_staff').doc(v.staffId),{...safe,email:v.email,accountUid:u,accountStatus:'invited',inviteAttendanceRole:v.attendanceRole,inviteStockRole:v.stockRole,inviteRestaurantId:v.restaurantId});b.set(inviteDB.collection('dawam_access').doc(u),{role:v.attendanceRole,staffId:v.staffId});if(v.stockRole!=='none'){b.set(inviteDB.doc('mesAccess/'+u+'/restaurants/'+v.restaurantId),{role:v.stockRole,enabled:true,section:v.section});b.set(inviteDB.doc('restaurants/'+v.restaurantId+'/members/'+u),{name:v.name.slice(0,30),role:'staff',at:Date.now()});}await b.commit()}});
        toast(result.emailSent?tr('تم إرسال الدعوة','Invitation envoyée','Invitation sent'):tr('الحساب جاهز، لكن إرسال الدعوة لم يتأكد.','Compte créé, envoi non confirmé.','Account created, email delivery not confirmed.'));close();
      }catch(e){toast(tr('تعذر إنشاء الدعوة. راجع الحساب والصلاحيات.','Invitation impossible. Vérifiez le compte et les droits.','Invitation failed. Review account and access.'))}finally{if(q('#inviteSend'))q('#inviteSend').disabled=false;if(q('#ok'))q('#ok').disabled=false}
    };q('#ok').onclick=()=>saveProfile(false);if(ownerCanInvite)q('#inviteSend').onclick=()=>saveProfile(true);
  });
}
function monthView(){
  const a=monthStart(mOff),b=monthStart(mOff+1),list=range('',a.getTime(),b.getTime());
  const ids=[...new Set([...staff.map(s=>s.id),...list.map(s=>s.staffId)])];
  const rows=ids.map(id=>{const l=list.filter(s=>s.staffId===id);return{id,name:nameOf(id),days:new Set(l.map(s=>dateVal(s.in))).size,...sum(l)}}).filter(r=>r.days||st(r.id));
  const Tt=sum(list),shown=mFilter?list.filter(s=>s.staffId===mFilter):list;
  return `<div class="row sp" style="margin-bottom:12px"><button id="mp" >${T.mPrev}</button><h2 style="margin:0">${T.months[a.getMonth()]} ${a.getFullYear()}</h2><button id="mn" ${mOff>=0?'disabled':''}>${T.mNext}</button></div>
  <div class="scroll"><table><thead><tr><th>${T.thStaff}</th><th class="n">${T.thDays}</th><th class="n">${T.thReg}</th><th class="n">${T.thOt}</th><th class="n">${T.thLate}</th><th class="n">${T.thEarly}</th><th class="n">${T.thTotal}</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td>${esc(r.name)}</td><td class="n num">${r.days}</td><td class="n num">${dur(r.reg)}</td><td class="n num ot">${r.ot?dur(r.ot):'–'}</td><td class="n num ${r.late?'lt':''}">${r.late?mins(r.late)+T.mU:'–'}</td><td class="n num ${r.early?'lt':''}">${r.early?mins(r.early)+T.mU:'–'}</td><td class="n num"><b>${dur(r.reg+r.ot)}</b></td></tr>`).join('')||`<tr><td colspan="7" class="muted">${T.noShifts}</td></tr>`}
  </tbody><tfoot><tr><td>${T.total}</td><td></td><td class="n num">${dur(Tt.reg)}</td><td class="n num">${dur(Tt.ot)}</td><td></td><td></td><td class="n num">${dur(Tt.reg+Tt.ot)}</td></tr></tfoot></table></div>
  <div class="row" style="margin-top:12px"><button id="copy">${T.copyRep}</button><button id="printRep">${tr('طباعة / PDF','Imprimer / PDF','Print / PDF')}</button><button id="csv">${T.csvB}</button></div>
  <div class="sec"><div class="row sp"><h2 style="margin:0">${T.details}</h2><div class="row"><select id="mf" style="width:auto"><option value="">${T.all}</option>${staff.map(s=>`<option value="${esc(s.id)}" ${mFilter===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select><button class="pri" id="addSh">${T.manualB}</button></div></div>
  <p class="muted">${T.forgot}</p>
  <table class="stack"><thead><tr><th>${T.thStaff}</th><th>${T.thDay}</th><th>${T.thInOut}</th><th class="n">${T.thCounted}</th><th>${T.thNotes}</th><th>${T.thSig}</th><th></th></tr></thead><tbody>
  ${shown.slice().reverse().map(sh=>{const c=calc(sh);return `<tr><td>${esc(nameOf(sh.staffId))}</td><td class="num">${T.days[new Date(sh.in).getDay()]} ${dm(sh.in)}</td><td class="num">${hm(sh.in)} – ${sh.out?hm(sh.out):T.stillIn}</td><td class="n num">${dur(c.reg)}${c.ot?` <span class="ot">+${dur(c.ot)}</span>`:''}</td><td>${c.late?`<span class="lt">${T.lateS(mins(c.late))}</span> `:''}${c.early?`<span class="lt">${T.earlyN(mins(c.early))}</span> `:''}${!c.sc?`<span class="muted">${T.outside}</span> `:''} ${longShift(sh)?'<span class="lt">'+ownWarning()+'</span> ':''}${sh.edited?`<span class="muted">${T.edited}</span>`:''}</td><td><div class="row" style="gap:4px">${okImg(sh.sigIn)?`<img class="sig" alt="${T.sigIn}" data-sig="${esc(sh.id)}" data-w="in">`:''}${okImg(sh.sigOut)?`<img class="sig" alt="${T.sigOut}" data-sig="${esc(sh.id)}" data-w="out">`:''}</div></td><td><button class="small" data-e="${esc(sh.id)}">${T.edit}</button></td></tr>`}).join('')||`<tr><td class="muted">${T.nothing}</td></tr>`}
  </tbody></table></div>`;
}
function monthText(){
  const a=monthStart(mOff),b=monthStart(mOff+1),list=range('',a.getTime(),b.getTime());
  return T.repHead(T.months[a.getMonth()],a.getFullYear())+'\n'+[...new Set([...staff.map(s=>s.id),...list.map(s=>s.staffId)])].map(id=>{const c=sum(list.filter(s=>s.staffId===id));return T.repLine(nameOf(id),dur(c.reg),dur(c.ot),dur(c.reg+c.ot))}).join('\n');
}
function editShift(sh){
  const n=!sh;sh=sh||{staffId:(staff[0]||{}).id,in:at(Date.now(),'10:00'),out:at(Date.now(),'14:00')};
  modal(`<h3>${n?T.manT:T.eshT}</h3><div style="display:grid;gap:10px;margin-top:10px">
    <label>${T.thStaff}<select id="es">${staff.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>
    <label>${T.date}<input type="date" id="ed" value="${dateVal(sh.in)}"></label>
    <label>${T.inL}<input type="time" id="ei" value="${hm(sh.in)}"></label>
    <label>${T.outL}<input type="time" id="eo" value="${sh.out?hm(sh.out):''}"></label>
    <div class="row"><button class="pri" id="ok">${T.save}</button>${n?'':`<button class="danger" id="dl">${T.del}</button>`}<button id="cn">${T.cancel}</button></div></div>`,b=>{
    const q=k=>b.querySelector(k);
    q('#es').value=sh.staffId;q('#cn').onclick=close;
    const dl=q('#dl');if(dl)dl.onclick=()=>confirmBox(T.delSh,()=>remove('shifts',sh.id));
    q('#ok').onclick=async()=>{const d=q('#ed').value,i=q('#ei').value,o=q('#eo').value;
      if(!d||!i)return toast(T.needDI);
      const tin=mk(d,i);let tout=o?mk(d,o):null;if(tout!==null&&tout<=tin)tout=plusDays(tout,1).getTime();
      const sid=q('#es').value;
      if(shifts.some(x=>x.staffId===sid&&x.id!==sh.id&&x.in<(tout??Infinity)&&(x.out??Infinity)>tin))return toast(tr('يتداخل مع دوام آخر','Chevauche un autre service','Overlaps another shift'));
      const persist=async()=>{if(await save('shifts',n?uid():sh.id,{staffId:sid,in:tin,out:tout,sigIn:sh.sigIn||'',sigOut:sh.sigOut||'',edited:true}))close()};
      if(tout!==null&&tout-tin>12*3600000){if(!window.confirm(ownWarning()+' · '+dur(tout-tin)))return}
      q('#ok').disabled=true;try{await persist()}finally{q('#ok').disabled=false}};
  });
}
function setView(){
  const base=location.href.split('#')[0];
  return `<h2>${T.setT}</h2><form class="form" id="sf">
    <label>${T.otMinL}<input id="so" type="number" min="0" max="120" value="${otMin()}"></label>
    <button class="pri">${T.save}</button></form>
    <div class="sec"><h2>${T.bkT}</h2>
    <div class="row"><button class="pri" id="bkDl" type="button">${T.bkDl}</button><label class="small" style="display:inline-flex;align-items:center;background:var(--soft);border-radius:12px;padding:0 14px;min-height:44px;cursor:pointer;color:var(--ink)">${T.bkUp}<input type="file" id="bkUp" accept=".json,application/json" style="display:none"></label><button id="csv" type="button">${T.csvB}</button></div></div>
    <div class="sec"><h2>${T.instT}</h2><p>${tr('أضف التطبيق إلى الشاشة الرئيسية من المتصفح. يلزم الاتصال لتأكيد الحفظ.','Ajoutez l’application à l’écran d’accueil. Connexion requise pour confirmer l’enregistrement.','Add the app to your home screen. A connection is required to confirm saves.')}</p><p><b>${T.staffLink}:</b></p><p class="muted num ltr">${esc(new URL(MODE==='admin'?'../':'./',location.href).href)}</p><p><b>${T.admUi}:</b></p><p class="muted num ltr">${esc(new URL(MODE==='admin'?'./':'admin/',location.href).href)}</p>
    <p class="muted">${T.langNote}</p></div>`;
}

/* ---------- render & events ---------- */
function render(){
  admin=MODE==='admin';
  $('#mode').textContent=tr('دوام','Dawam','Dawam')+(admin?T.adm:'');document.title=admin?T.admApp:T.app;
  $('#chip').textContent=T.here(staff.filter(s=>openOf(s.id)||(scheduledOnly(s)&&automaticState(s).active)).length);
  const v=$('#view');
  if(!access||!filesReady){v.innerHTML=loginView();return}
  v.innerHTML=admin?adminView():meView();
}
$('#lang').value=langPref;
$('#lang').onchange=e=>{langPref=e.target.value;try{localStorage.setItem('dawam-lang',langPref)}catch(x){}setLang();tick();note(noteKey);if(modOn())close();else render()};
window.addEventListener('languagechange',()=>{if(langPref==='auto'){setLang();tick();note(noteKey);render()}});
$('#view').addEventListener('click',e=>{
  const t=e.target.closest('button,img');if(!t)return;const d=t.dataset;
  if(t.id==='out'||t.id==='leaveAccount')signOutAccount()
  if(t.id==='changePassword')passwordDialog();
  if(t.id==='punch')punch();
  if(t.id==='alock')signOutAccount()
  if(d.at){aTab=d.at;render()}
  if(d.stab&&['pointage','history','account'].includes(d.stab)){staffTab=d.stab;render()}
  if(t.id==='addS')editStaff(null);
  if(d.se)editStaff(st(d.se));
  if(d.sd){const s=st(d.sd);confirmBox(T.delStaff(s.name),()=>remove('staff',s.id))}
  if(t.id==='mp'){mOff--;render()}
  if(t.id==='mn'){mOff++;render()}
  if(t.id==='addSh'){if(!staff.length)return toast(T.firstStaff);editShift(null)}
  if(d.e)editShift(shifts.find(s=>s.id===d.e));
  if(d.sig){const sh=shifts.find(s=>s.id===d.sig);if(sh)showSig(d.w==='in'?sh.sigIn:sh.sigOut,`${nameOf(sh.staffId)} · ${d.w==='in'?T.sigIn:T.sigOut} ${dm(sh.in)}`)}
  if(t.id==='bkDl'){dl('dawam-backup-'+dateVal(Date.now())+'.json',JSON.stringify({staff:Object.fromEntries(staff.map(s=>[s.id,s])),shifts:Object.fromEntries(shifts.map(s=>[s.id,s])),settings}),'application/json');toast(T.bkDone)}
  if(t.id==='printRep')window.print();
  if(t.id==='csv'){const a=monthStart(mOff);dl('dawam-'+a.getFullYear()+'-'+p2(a.getMonth()+1)+'.csv',csvMonth(),'text/csv')}
  if(t.id==='copy'){const txt=monthText();navigator.clipboard.writeText(txt).then(()=>toast(T.copied),()=>modal(`<h3>${T.copyHere}</h3><textarea style="width:100%;height:200px;font:inherit"></textarea><button id="n">${T.closeB}</button>`,b=>{b.querySelector('textarea').value=txt;b.querySelector('#n').onclick=close}))}
});
$('#view').addEventListener('change',e=>{if(e.target.id==='mf'){mFilter=e.target.value;render()}
  if(e.target.id==='bkUp'&&e.target.files[0]){const f=e.target.files[0];confirmBox(T.bkSure,()=>{f.text().then(async t=>{let o;try{o=JSON.parse(t);if(!o||!o.staff||!o.shifts)throw 0}catch(x){return toast(T.bkBad)}for(const v of Object.values(o.staff))if(!await save('staff',v.id,v))return;for(const v of Object.values(o.shifts))if(!await save('shifts',v.id,v))return;if(o.settings&&!await save('settings','main',o.settings))return;toast(T.bkOk)})})}});
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function csvMonth(){const a=monthStart(mOff),b=monthStart(mOff+1),q=v=>'"'+String(v).replace(/"/g,'""')+'"';
  const rows=[[T.thStaff,T.date,T.inL,T.sigOut,T.thReg,T.thOt,T.thLate,T.thEarly].map(q).join(',')];
  range('',a.getTime(),b.getTime()).forEach(sh=>{const c=calc(sh);rows.push([nameOf(sh.staffId),dateVal(sh.in),hm(sh.in),sh.out?hm(sh.out):'',dur(c.reg),dur(c.ot),mins(c.late),mins(c.early)].map(q).join(','))});
  return '\ufeff'+rows.join('\n')}
$('#view').addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.id==='loginForm'){
    if(authBusy||!auth)return;
    const fd=new FormData(e.target);authBusy=true;authMessage='';render();
    try{await auth.signInWithEmailAndPassword(String(fd.get('email')).trim(),String(fd.get('password')))}
    catch(e){authMessage=tr('تعذر تسجيل الدخول؛ تأكد من البريد وكلمة المرور','Connexion impossible : vérifiez vos identifiants','Sign-in failed: check your email and password')}
    finally{authBusy=false;render()}return
  }
  if(e.target.id==='sf'&&isAdmin()&&MODE==='admin'){
    if(await save('settings','main',{...settings,otMin:Math.min(120,Math.max(0,+$('#so').value||0))})){toast(T.setSaved);render()}
  }
});

/* ---------- start ---------- */
render();
(async()=>{
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register(window.SW_PATH||'sw.js',{scope:window.SW_SCOPE||'./'}).catch(()=>{});
  const cfg=window.FIREBASE_CONFIG;
  try{
    if(!cfg||!cfg.apiKey||!window.firebase)throw Error('Firebase unavailable');
    const attendanceApp=firebase.initializeApp(cfg,'dawam-attendance');const fs=attendanceApp.firestore();inviteDB=fs;
    auth=attendanceApp.auth();await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    // Retain any legacy unsynced local data for a separately reviewed migration. Never erase it.
    try{localStorage.removeItem('dawam-adm')}catch(e){}
    auth.onAuthStateChanged(async u=>{
      const g=++generation;if(stopping){stopping();stopping=null}
      access=null;filesReady=false;ready=false;staff=[];shifts=[];auditRows=[];settings={};me=null;staffTab='pointage';adminOk=false;store=null;authReady=true;authMessage='';
      if(modOn())close();else render();
      if(!u||u.isAnonymous)return;
      try{
        const ref=fs.collection(COL('access')).doc(u.uid);
        const snap=await ref.get({source:'server'});if(g!==generation)return;
        const role=snap.data();
        if(!role||!['admin','staff'].includes(role.role)||(MODE==='admin'&&role.role!=='admin')||(MODE==='staff'&&(typeof role.staffId!=='string'||!role.staffId)))throw Error('not assigned');
        access=role;me=MODE==='staff'?role.staffId:null;
        store=dbStore(fs,role.role,role.staffId,u.uid,g);
        stopping=store.start((a,b,c)=>{staff=a;shifts=b;settings=c||{};ready=true;adminOk=MODE==='admin';if(!modOn())render()});
        syncUI();render()
      }catch(e){if(g!==generation)return;authMessage=tr('الحساب غير مفعل لهذه الواجهة أو لا يوجد اتصال. راجع الإدارة.','Compte non autorisé pour cette interface ou hors ligne. Contactez la direction.','Account not assigned to this interface or offline. Contact management.');render()}
    });
  }catch(e){authReady=true;authMessage=T.fbErr;render()}
})();
}
